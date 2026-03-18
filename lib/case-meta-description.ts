import type { CasePageData } from "@/types/case-page-data";

const MAX_LEN = 158;

function asTrimmedString(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v.trim();
  return String(v).trim();
}

function safeTags(caseData: CasePageData): string[] {
  const t = caseData.phenomenonTags;
  if (!Array.isArray(t)) return [];
  return t.filter((x): x is string => typeof x === "string" && x.length > 0).slice(0, 2);
}

/** Remove HTML/markdown básico e pega trecho legível. */
function excerptFromRelato(raw: unknown, maxChars: number): string {
  if (typeof raw !== "string" || !raw.trim()) return "";
  let t = raw
    .replace(/<[^>]+>/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (t.length <= maxChars) return t;
  const cut = t.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim() + "…";
}

function isWeakOrTitleLike(description: string, title: string): boolean {
  const d = description.trim();
  const t = title.trim();
  if (d.length < 55) return true;
  if (d.toLowerCase() === t.toLowerCase()) return true;
  const tp = t.toLowerCase().slice(0, Math.min(35, t.length));
  if (tp.length >= 12 && d.toLowerCase().startsWith(tp) && d.length < 95) return true;
  return false;
}

/**
 * Meta description para SEO: convidativa, única por caso.
 * Usa meta_description só se for substantiva; senão monta a partir de local, ano, fenômenos e relato.
 */
export function buildCaseMetaDescription(caseData: CasePageData): string {
  try {
    const title = asTrimmedString(caseData?.title) || "Caso";
    const existing = asTrimmedString(caseData.sections?.seo?.meta_description);
    if (existing && !isWeakOrTitleLike(existing, title)) {
      return existing.length > MAX_LEN ? existing.slice(0, MAX_LEN - 1).trim() + "…" : existing;
    }

    const city = asTrimmedString(caseData.address?.city);
    const state = asTrimmedString(caseData.address?.state);
    const y = caseData.year;
    const yearNum = typeof y === "number" && Number.isFinite(y) ? y : null;
    const loc =
      city && state ? `${city}, ${state}` : asTrimmedString(caseData.locationName) || "Brasil";
    const tags = safeTags(caseData);
    const tagPhrase = tags.length ? tags.join(" e ") : "";
    const hynekRaw = caseData.hynekScale;
    const hynek =
      hynekRaw != null && String(hynekRaw).trim()
        ? ` Escala Hynek: ${String(hynekRaw).trim()}.`
        : "";
    const relatoBit = excerptFromRelato(caseData.sections?.relato, 95);

    let s =
      yearNum != null
        ? `Caso ufológico em ${loc} (${yearNum}).`
        : `Caso ufológico em ${loc}.`;
    if (tagPhrase) s += ` ${tagPhrase.charAt(0).toUpperCase() + tagPhrase.slice(1)}.`;
    if (relatoBit) s += ` ${relatoBit}`;
    s += hynek;
    s += " Relato documentado, fontes e localização no mapa.";

    if (s.length > MAX_LEN) {
      s = s.slice(0, MAX_LEN - 1).trim();
      const sp = s.lastIndexOf(" ");
      if (sp > 80) s = s.slice(0, sp);
      s += "…";
    }
    return s;
  } catch {
    const t = asTrimmedString(caseData?.title) || "Caso ufológico";
    const short = t.length > 90 ? `${t.slice(0, 87)}…` : t;
    return `${short} — UAP Report: relato, fontes e mapa.`.slice(0, MAX_LEN);
  }
}
