import { prisma } from "@/lib/db";
import type { ExtractedCase, MatchCandidate, MatchDecision } from "./types";

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Similaridade Jaccard simples sobre tokens (0–1). */
function tokenJaccard(a: string, b: string): number {
  const ta = new Set(normalize(a).split(" ").filter((w) => w.length > 2));
  const tb = new Set(normalize(b).split(" ").filter((w) => w.length > 2));
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter += 1;
  const union = ta.size + tb.size - inter;
  return union === 0 ? 0 : inter / union;
}

function sameYear(dateA: string | null, yearB: number): boolean {
  if (!dateA) return false;
  const y = parseInt(dateA.slice(0, 4), 10);
  return Number.isFinite(y) && y === yearB;
}

/**
 * Matcher MVP: título fuzzy + ano + cidade.
 * Thresholds: >=0.55 likely_duplicate; >=0.35 possible_match.
 * Depois: embeddings + pgvector.
 */
export async function matchExtractedCase(extracted: ExtractedCase): Promise<MatchDecision> {
  const existing = await prisma.case.findMany({
    select: {
      id: true,
      slug: true,
      title: true,
      year: true,
      locationName: true,
      address: true,
    },
    take: 500,
  });

  if (existing.length === 0) return { kind: "new" };

  const candidates: MatchCandidate[] = [];

  for (const row of existing) {
    const titleScore = tokenJaccard(extracted.title, row.title);
    const city =
      extracted.city &&
      typeof row.address === "object" &&
      row.address !== null &&
      "city" in (row.address as object)
        ? String((row.address as { city?: string }).city ?? "")
        : "";
    const cityBonus =
      extracted.city && city && normalize(extracted.city) === normalize(city) ? 0.15 : 0;
    const yearBonus = sameYear(extracted.occurrenceDate, row.year) ? 0.15 : 0;
    const locBonus =
      extracted.locationName &&
      row.locationName &&
      tokenJaccard(extracted.locationName, row.locationName) > 0.4
        ? 0.1
        : 0;

    const score = Math.min(1, titleScore + cityBonus + yearBonus + locBonus);
    if (score < 0.35) continue;

    const reasons: string[] = [];
    if (titleScore >= 0.35) reasons.push(`título≈${titleScore.toFixed(2)}`);
    if (cityBonus) reasons.push("mesma cidade");
    if (yearBonus) reasons.push("mesmo ano");
    if (locBonus) reasons.push("local parecido");

    candidates.push({
      caseId: row.id,
      slug: row.slug,
      title: row.title,
      score,
      reason: reasons.join(", "),
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  const top = candidates.slice(0, 5);
  if (top.length === 0) return { kind: "new" };
  if (top[0]!.score >= 0.55) return { kind: "likely_duplicate", candidates: top };
  return { kind: "possible_match", candidates: top };
}
