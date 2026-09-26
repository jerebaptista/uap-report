/**
 * Inventário Fenomenum — só estrutura (nome, local, data, hora, slug, coords), foco Brasil.
 *
 *   npx tsx scripts/fenomenum-inventory.ts discover
 *   npx tsx scripts/fenomenum-inventory.ts scrape-batch [--limit 15]
 *   npx tsx scripts/fenomenum-inventory.ts status
 *
 * Extração lean (nome/local/data/hora/coords) = agente Cursor (skill ingest-casos),
 * gravando em inventory[] via merge no JSON da fila.
 */

import "dotenv/config";
import fs from "fs";
import path from "path";
import {
  discoverFenomenumCaseUrls,
  looksLikeBrazil,
} from "../lib/ingest/discover-fenomenum";
import { scrapeFenomenumPage } from "../lib/ingest/scrape-fenomenum";
import type { FenomenumQueueFile, LeanInventoryStatus } from "../lib/ingest/types";

const QUEUE_PATH = path.join(process.cwd(), "tmp", "ingest", "fenomenum-queue.json");
const SCRAPE_DIR = path.join(process.cwd(), "tmp", "ingest", "scrapes");

function loadQueue(): FenomenumQueueFile {
  if (!fs.existsSync(QUEUE_PATH)) {
    throw new Error(`Fila inexistente. Rode: npx tsx scripts/fenomenum-inventory.ts discover`);
  }
  return JSON.parse(fs.readFileSync(QUEUE_PATH, "utf8")) as FenomenumQueueFile;
}

function saveQueue(q: FenomenumQueueFile) {
  q.updatedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(QUEUE_PATH), { recursive: true });
  fs.writeFileSync(QUEUE_PATH, JSON.stringify(q, null, 2), "utf8");
}

function slugFromUrl(url: string): string {
  return url.replace(/\/$/, "").split("/").pop() || "caso";
}

async function cmdDiscover() {
  console.log("Descobrindo URLs no Fenomenum…");
  const { urls, method } = await discoverFenomenumCaseUrls();
  const now = new Date().toISOString();
  let existing: FenomenumQueueFile | null = null;
  if (fs.existsSync(QUEUE_PATH)) {
    existing = JSON.parse(fs.readFileSync(QUEUE_PATH, "utf8")) as FenomenumQueueFile;
  }
  const prevStatus = new Map(existing?.urls.map((u) => [u.url, u.status] as const) ?? []);

  const q: FenomenumQueueFile = {
    source: "fenomenum",
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    urls: urls.map((url) => ({
      url,
      status: (prevStatus.get(url) as LeanInventoryStatus | undefined) ?? "queued",
    })),
    inventory: existing?.inventory ?? [],
  };
  saveQueue(q);
  console.log(JSON.stringify({ ok: true, method, total: urls.length, path: QUEUE_PATH }, null, 2));
}

async function cmdScrapeBatch(limit: number) {
  const q = loadQueue();
  fs.mkdirSync(SCRAPE_DIR, { recursive: true });

  const pending = q.urls.filter((u) => u.status === "queued" || u.status === "error");
  const batch = pending.slice(0, limit);
  console.log(`Scrape batch: ${batch.length} de ${pending.length} pendentes (limit=${limit})`);

  for (const item of batch) {
    console.log(`→ ${item.url}`);
    try {
      const scraped = await scrapeFenomenumPage(item.url);
      const slug = slugFromUrl(item.url);
      const outPath = path.join(SCRAPE_DIR, `${slug}.scrape.json`);
      fs.writeFileSync(outPath, JSON.stringify(scraped, null, 2), "utf8");

      if (!looksLikeBrazil(scraped.text, scraped.title, scraped.url)) {
        item.status = "skipped_not_br";
        console.log("  skip: não parece Brasil");
      } else {
        item.status = "scraped";
        console.log(`  ok BR-candidate (${scraped.text.length} chars) → ${outPath}`);
      }
    } catch (e) {
      item.status = "error";
      item.lastError = e instanceof Error ? e.message : String(e);
      console.log(`  ERRO: ${item.lastError}`);
    }
    saveQueue(q);
    await new Promise((r) => setTimeout(r, 600));
  }

  const counts = countByStatus(q);
  console.log(JSON.stringify({ ok: true, counts, path: QUEUE_PATH }, null, 2));
}

function countByStatus(q: FenomenumQueueFile) {
  const counts: Record<string, number> = {};
  for (const u of q.urls) {
    counts[u.status] = (counts[u.status] ?? 0) + 1;
  }
  counts.inventory = q.inventory.length;
  return counts;
}

function cmdStatus() {
  const q = loadQueue();
  console.log(
    JSON.stringify(
      {
        path: QUEUE_PATH,
        totalUrls: q.urls.length,
        inventory: q.inventory.length,
        counts: countByStatus(q),
        updatedAt: q.updatedAt,
      },
      null,
      2
    )
  );
}

async function main() {
  const [cmd] = process.argv.slice(2);
  const limitIdx = process.argv.indexOf("--limit");
  const limit =
    limitIdx >= 0 && process.argv[limitIdx + 1]
      ? parseInt(process.argv[limitIdx + 1]!, 10)
      : 15;

  if (cmd === "discover") await cmdDiscover();
  else if (cmd === "scrape-batch") await cmdScrapeBatch(Number.isFinite(limit) ? limit : 15);
  else if (cmd === "status") cmdStatus();
  else {
    console.error(`Uso:
  npx tsx scripts/fenomenum-inventory.ts discover
  npx tsx scripts/fenomenum-inventory.ts scrape-batch [--limit 15]
  npx tsx scripts/fenomenum-inventory.ts status`);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
