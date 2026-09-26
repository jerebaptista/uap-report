/**
 * Fases do inventário Fenomenum via Wayback.
 *
 *   npx tsx scripts/fenomenum-wayback-phase.ts classify
 *   npx tsx scripts/fenomenum-wayback-phase.ts scrape --limit 20
 *   npx tsx scripts/fenomenum-wayback-phase.ts heuristic --limit 20
 *   npx tsx scripts/fenomenum-wayback-phase.ts status
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import {
  classifyFenomenumPage,
  isLeanCandidateKind,
} from "../lib/ingest/classify-fenomenum-page";
import { looksLikeBrazil } from "../lib/ingest/discover-fenomenum";
import { extractLeanHeuristics } from "../lib/ingest/lean-heuristics";
import { parseFenomenumArticle } from "../lib/ingest/scrape-fenomenum";
import type { FenomenumQueueFile, LeanCaseInventory, ScrapedPage } from "../lib/ingest/types";

const QUEUE_PATH = path.join(process.cwd(), "tmp", "ingest", "fenomenum-queue.json");
const SCRAPE_DIR = path.join(process.cwd(), "tmp", "ingest", "scrapes");
const BATCH_PATH = path.join(process.cwd(), "tmp", "ingest", "fenomenum-batch-current.json");

const FOREIGN_SLUG =
  /espanha|argentina|alemanha|chile|mexico|m[eé]xico|eua\b|usa\b|estados-unidos|inglaterra|fran[cç]a|italia|jap[aã]o|china|russia|allagash|betty-hill|barney|los-angeles|ontario|canada|canad[aá]|victoria-argentina|burgos|cash-landrum|abbiatte|guazzone|caso-butler\b/i;

function isChallengeHtml(html: string, title: string): boolean {
  return (
    /one moment,? please/i.test(title) ||
    /just a moment|cf-browser-verification|challenge-platform/i.test(html.slice(0, 5000))
  );
}

function loadQueue(): FenomenumQueueFile {
  return JSON.parse(fs.readFileSync(QUEUE_PATH, "utf8")) as FenomenumQueueFile;
}

function saveQueue(q: FenomenumQueueFile) {
  q.updatedAt = new Date().toISOString();
  fs.writeFileSync(QUEUE_PATH, JSON.stringify(q, null, 2), "utf8");
}

function slugFromUrl(url: string) {
  return url.replace(/\/$/, "").split("/").pop() || "caso";
}

function argNum(name: string, fallback: number) {
  const eq = process.argv.find((a) => a.startsWith(`${name}=`));
  if (eq) return Number(eq.split("=")[1]);
  const i = process.argv.indexOf(name);
  if (i >= 0 && process.argv[i + 1]) return Number(process.argv[i + 1]);
  return fallback;
}

function cmdClassify() {
  const q = loadQueue();
  const counts: Record<string, number> = {};
  for (const row of q.urls) {
    const r = classifyFenomenumPage({ url: row.url });
    row.pageKind = r.kind;
    row.pageKindConfidence = r.confidence;
    row.pageKindReasons = r.reasons;
    counts[r.kind] = (counts[r.kind] ?? 0) + 1;
  }
  saveQueue(q);
  console.log(JSON.stringify({ ok: true, total: q.urls.length, counts }, null, 2));
}

function pickOcorrenciaBatch(q: FenomenumQueueFile, limit: number) {
  const done = new Set(
    q.urls
      .filter(
        (u) =>
          u.status === "lean_extracted" ||
          u.status === "scraped" ||
          u.status === "skipped_not_br"
      )
      .map((u) => u.url)
  );
  for (const i of q.inventory) done.add(i.sourceUrl);

  const candidates = q.urls.filter((u) => {
    if (!u.waybackUrl) return false;
    if (done.has(u.url)) return false;
    if (FOREIGN_SLUG.test(u.url)) return false;
    const kind = u.pageKind ?? classifyFenomenumPage({ url: u.url }).kind;
    return isLeanCandidateKind(kind);
  });

  // Preferir slugs com sinal BR
  candidates.sort((a, b) => Number(looksLikeBrazil("", "", b.url)) - Number(looksLikeBrazil("", "", a.url)));
  return candidates.slice(0, limit);
}

async function fetchWayback(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "uap-report-inventory/1.0 (Wayback lean scrape)",
      Accept: "text/html",
    },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.text();
}

async function cmdScrape() {
  const limit = argNum("--limit", 20);
  const q = loadQueue();
  // garante classificação
  if (!q.urls.some((u) => u.pageKind)) cmdClassify();
  const q2 = loadQueue();
  const batch = pickOcorrenciaBatch(q2, limit);
  fs.mkdirSync(SCRAPE_DIR, { recursive: true });
  fs.writeFileSync(BATCH_PATH, JSON.stringify(batch, null, 2), "utf8");

  const results: Array<{ slug: string; ok: boolean; error?: string; kind?: string }> = [];

  for (const item of batch) {
    const slug = slugFromUrl(item.url);
    console.log(`→ ${slug} [${item.pageKind}]`);
    try {
      const html = await fetchWayback(item.waybackUrl!);
      const scraped: ScrapedPage & {
        waybackUrl: string;
        snapshotTimestamp?: string;
        pageKind?: string;
      } = {
        ...parseFenomenumArticle(html, item.url),
        waybackUrl: item.waybackUrl!,
        snapshotTimestamp: item.snapshotTimestamp,
        pageKind: item.pageKind,
      };

      if (isChallengeHtml(html, scraped.title)) {
        item.status = "error";
        item.lastError = "wayback-challenge";
        results.push({ slug, ok: false, error: "wayback-challenge" });
        continue;
      }

      // reclassifica com título/texto
      const refined = classifyFenomenumPage({
        url: item.url,
        title: scraped.title,
        text: scraped.text,
      });
      scraped.pageKind = refined.kind;
      item.pageKind = refined.kind;
      item.pageKindConfidence = refined.confidence;
      item.pageKindReasons = refined.reasons;

      fs.writeFileSync(
        path.join(SCRAPE_DIR, `${slug}.scrape.json`),
        JSON.stringify(scraped, null, 2),
        "utf8"
      );

      if (FOREIGN_SLUG.test(item.url) || !looksLikeBrazil(scraped.text, scraped.title, item.url)) {
        item.status = "skipped_not_br";
        results.push({ slug, ok: true, kind: refined.kind, error: "skipped_not_br" });
        continue;
      }

      if (!isLeanCandidateKind(refined.kind)) {
        item.status = "queued";
        results.push({ slug, ok: true, kind: refined.kind, error: "reclassificado-fora" });
      } else {
        item.status = "scraped";
        results.push({ slug, ok: true, kind: refined.kind });
      }
      await new Promise((r) => setTimeout(r, 700));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      item.status = "error";
      item.lastError = msg;
      results.push({ slug, ok: false, error: msg });
    }
  }

  saveQueue(q2);
  const kept = results.filter((r) => r.ok && r.kind === "ocorrencia");
  console.log(
    JSON.stringify(
      {
        ok: true,
        requested: limit,
        scrapedOk: results.filter((r) => r.ok).length,
        stillOcorrencia: kept.length,
        results,
        batchPath: BATCH_PATH,
      },
      null,
      2
    )
  );
}

function cmdHeuristic() {
  const limit = argNum("--limit", 20);
  const q = loadQueue();
  const batch = JSON.parse(fs.readFileSync(BATCH_PATH, "utf8")) as Array<{ url: string }>;
  const now = new Date().toISOString();
  const items: LeanCaseInventory[] = [];

  for (const item of batch.slice(0, limit)) {
    const slug = slugFromUrl(item.url);
    const scrapePath = path.join(SCRAPE_DIR, `${slug}.scrape.json`);
    if (!fs.existsSync(scrapePath)) continue;
    const scraped = JSON.parse(fs.readFileSync(scrapePath, "utf8")) as ScrapedPage & {
      pageKind?: string;
    };

    if (isChallengeHtml("", scraped.title) || /one moment,? please/i.test(scraped.title)) {
      const urlRow = q.urls.find((u) => u.url === item.url);
      if (urlRow) {
        urlRow.status = "error";
        urlRow.lastError = "wayback-challenge";
      }
      q.inventory = q.inventory.filter((i) => i.sourceUrl !== item.url);
      continue;
    }

    if (FOREIGN_SLUG.test(item.url) || !looksLikeBrazil(scraped.text, scraped.title, item.url)) {
      const urlRow = q.urls.find((u) => u.url === item.url);
      if (urlRow) urlRow.status = "skipped_not_br";
      q.inventory = q.inventory.filter((i) => i.sourceUrl !== item.url);
      continue;
    }

    const refined = classifyFenomenumPage({
      url: item.url,
      title: scraped.title,
      text: scraped.text,
    });
    if (!isLeanCandidateKind(refined.kind)) continue;

    const h = extractLeanHeuristics({
      url: item.url,
      title: scraped.title,
      text: scraped.text,
    });

    const row: LeanCaseInventory = {
      sourceUrl: item.url,
      name: scraped.title.replace(/\s*[|\-–].*$/, "").trim() || slug,
      slug,
      occurrenceDate: h.occurrenceDate,
      timeOfDayHour: h.timeOfDayHour,
      timeNote: h.timeNote,
      locationName: null,
      city: null,
      state: h.state,
      country: "BR",
      latitude: null,
      longitude: null,
      confidence: h.confidence,
      extractionNotes: `heuristic; kind=${refined.kind}; ${h.notes.join("; ") || "ok"}`,
      status: "lean_extracted",
      updatedAt: now,
    };
    items.push(row);

    const urlRow = q.urls.find((u) => u.url === item.url);
    if (urlRow) urlRow.status = "lean_extracted";
  }

  const byUrl = new Map(q.inventory.map((i) => [i.sourceUrl, i] as const));
  for (const row of items) byUrl.set(row.sourceUrl, row);
  q.inventory = [...byUrl.values()];
  saveQueue(q);

  const out = path.join("tmp", "ingest", "fenomenum-lean-heuristic-batch.json");
  fs.writeFileSync(out, JSON.stringify({ generatedAt: now, count: items.length, items }, null, 2));

  console.log(
    items
      .map(
        (i) =>
          `${i.name} | UF=${i.state ?? "—"} | data=${i.occurrenceDate ?? "—"} | hora=${i.timeOfDayHour ?? "—"} | conf=${i.confidence.toFixed(2)}`
      )
      .join("\n")
  );
  console.log(JSON.stringify({ ok: true, count: items.length, path: out }, null, 2));
}

function cmdStatus() {
  const q = loadQueue();
  const byKind: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  for (const u of q.urls) {
    byKind[u.pageKind ?? "unset"] = (byKind[u.pageKind ?? "unset"] ?? 0) + 1;
    byStatus[u.status] = (byStatus[u.status] ?? 0) + 1;
  }
  const ocorrenciaPending = q.urls.filter(
    (u) =>
      isLeanCandidateKind(u.pageKind ?? "unknown") &&
      u.status !== "lean_extracted" &&
      u.status !== "error"
  ).length;
  console.log(
    JSON.stringify(
      {
        totalUrls: q.urls.length,
        inventory: q.inventory.length,
        byKind,
        byStatus,
        ocorrenciaPending,
      },
      null,
      2
    )
  );
}

async function main() {
  const cmd = process.argv[2];
  if (cmd === "classify") return cmdClassify();
  if (cmd === "scrape") return cmdScrape();
  if (cmd === "heuristic") return cmdHeuristic();
  if (cmd === "status") return cmdStatus();
  console.error(`Uso:
  npx tsx scripts/fenomenum-wayback-phase.ts classify
  npx tsx scripts/fenomenum-wayback-phase.ts scrape --limit 20
  npx tsx scripts/fenomenum-wayback-phase.ts heuristic --limit 20
  npx tsx scripts/fenomenum-wayback-phase.ts status`);
  process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
