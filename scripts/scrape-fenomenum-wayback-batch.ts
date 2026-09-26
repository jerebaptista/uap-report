/**
 * Scrape lote de posts Fenomenum via Wayback (site original suspenso).
 *
 *   npx tsx scripts/scrape-fenomenum-wayback-batch.ts [--limit 20]
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import { parseFenomenumArticle } from "../lib/ingest/scrape-fenomenum";
import type { FenomenumQueueFile, ScrapedPage } from "../lib/ingest/types";

const QUEUE_PATH = path.join(process.cwd(), "tmp", "ingest", "fenomenum-queue.json");
const SCRAPE_DIR = path.join(process.cwd(), "tmp", "ingest", "scrapes");
const BATCH_PATH = path.join(process.cwd(), "tmp", "ingest", "fenomenum-batch20.json");

const CASEY =
  /caso-|abduc|avist|ovni|ufo|chupa|varginha|colares|prato|noite-oficial|fab-|disco|contato|fenomeno|luzes-|objeto-|esfera|triangul|aterriss|pouso|sequestro|humanoide|anapolis|maringa|niteroi/i;
const SKIP =
  /congresso|boletim|exoplaneta|apollo|nasa|astronauta|cometa|africa|astrofisico|amostras-lunares|5-000|2026-sera|3-i-atlas|falece|previsao|hawking|ebook|livro|filme|trailer|ultimas-vagas|pioneiro-na-ufologia|sociedade-brasileira-de-estudos/i;
const BR_HINT =
  /brasil|varginha|colares|anapolis|fab-|operacao-prato|sao-paulo|rio-de-janeiro|paran|minas|bahia|cear|goias|pernambuco|niteroi|maringa|noite-oficial|chupa|prato|guarulhos|campinas|londrina|amazonas|paraiba|maranh|tocantins|mato-grosso|santa-catarina|rio-grande|espirito|alagoas|sergipe|piaui|rondonia|acre|amapa|roraima|distrito|brasilia|-(ac|al|ap|am|ba|ce|df|es|go|ma|mt|ms|mg|pa|pb|pr|pe|pi|rj|rn|rs|ro|rr|sc|sp|se|to)(\/|$)/i;

function slugFromUrl(url: string): string {
  return url.replace(/\/$/, "").split("/").pop() || "caso";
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

function pickBatch(q: FenomenumQueueFile, limit: number) {
  const ranked = q.urls
    .filter((u) => CASEY.test(u.url) && !SKIP.test(u.url) && u.waybackUrl)
    .sort((a, b) => Number(BR_HINT.test(b.url)) - Number(BR_HINT.test(a.url)));
  return ranked.slice(0, limit);
}

async function main() {
  const limitArg = process.argv.find((a) => a.startsWith("--limit"));
  const limitIdx = process.argv.indexOf("--limit");
  const limit =
    limitArg?.includes("=")
      ? Number(limitArg.split("=")[1])
      : limitIdx >= 0
        ? Number(process.argv[limitIdx + 1])
        : 20;

  const q = JSON.parse(fs.readFileSync(QUEUE_PATH, "utf8")) as FenomenumQueueFile;
  const batch = pickBatch(q, limit);
  fs.mkdirSync(SCRAPE_DIR, { recursive: true });
  fs.writeFileSync(BATCH_PATH, JSON.stringify(batch, null, 2), "utf8");

  const results: Array<{ url: string; slug: string; ok: boolean; error?: string; chars?: number }> =
    [];

  for (const item of batch) {
    const slug = slugFromUrl(item.url);
    const outPath = path.join(SCRAPE_DIR, `${slug}.scrape.json`);
    console.log(`→ ${slug}`);
    try {
      const html = await fetchWayback(item.waybackUrl!);
      const scraped: ScrapedPage & { waybackUrl: string; snapshotTimestamp?: string } = {
        ...parseFenomenumArticle(html, item.url),
        waybackUrl: item.waybackUrl!,
        snapshotTimestamp: item.snapshotTimestamp,
      };
      fs.writeFileSync(outPath, JSON.stringify(scraped, null, 2), "utf8");
      results.push({ url: item.url, slug, ok: true, chars: scraped.text.length });
      // marca na fila
      const row = q.urls.find((u) => u.url === item.url);
      if (row) row.status = "scraped";
      await new Promise((r) => setTimeout(r, 800));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      results.push({ url: item.url, slug, ok: false, error: msg });
      const row = q.urls.find((u) => u.url === item.url);
      if (row) {
        row.status = "error";
        row.lastError = msg;
      }
    }
  }

  q.updatedAt = new Date().toISOString();
  fs.writeFileSync(QUEUE_PATH, JSON.stringify(q, null, 2), "utf8");
  console.log(JSON.stringify({ ok: true, scraped: results.filter((r) => r.ok).length, results }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
