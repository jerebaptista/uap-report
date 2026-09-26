/**
 * Passos do pipeline de ingestão para uso por agente Cursor (sem LLM externo).
 *
 *   npx tsx scripts/ingest-step.ts scrape <url>
 *   npx tsx scripts/ingest-step.ts match <tmp/ingest/slug.extracted.json>
 *   npx tsx scripts/ingest-step.ts upsert <tmp/ingest/slug.json>
 */

import "dotenv/config";
import fs from "fs";
import path from "path";
import { scrapeFenomenumPage } from "../lib/ingest/scrape-fenomenum";
import { matchExtractedCase } from "../lib/ingest/match-case";
import { upsertExtractedCase } from "../lib/ingest/upsert-case";
import type { ExtractedCase, IngestResult, ScrapedPage } from "../lib/ingest/types";
import { prisma } from "../lib/db";

const OUT_DIR = path.join(process.cwd(), "tmp", "ingest");

function slugFromUrl(url: string): string {
  return url.replace(/\/$/, "").split("/").pop() || "caso";
}

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
}

async function cmdScrape(url: string) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const scraped = await scrapeFenomenumPage(url);
  const slug = slugFromUrl(url);
  const outPath = path.join(OUT_DIR, `${slug}.scrape.json`);
  fs.writeFileSync(outPath, JSON.stringify(scraped, null, 2), "utf8");
  console.log(JSON.stringify({ ok: true, outPath, title: scraped.title, textLen: scraped.text.length }, null, 2));
}

async function cmdMatch(extractedPath: string) {
  const extracted = readJson<ExtractedCase>(extractedPath);
  const match = await matchExtractedCase(extracted);
  const scrapePath = extractedPath.replace(/\.extracted\.json$/, ".scrape.json");
  let scraped: ScrapedPage | null = null;
  if (fs.existsSync(scrapePath)) scraped = readJson<ScrapedPage>(scrapePath);

  const result: IngestResult = {
    scraped: scraped ?? {
      url: "",
      title: extracted.title,
      publishedAt: null,
      categories: [],
      text: "",
      sourceKind: "fenomenum",
      scrapedAt: new Date().toISOString(),
    },
    extracted,
    match,
  };
  const outPath = path.join(OUT_DIR, `${extracted.slug || "caso"}.json`);
  fs.writeFileSync(outPath, JSON.stringify(result, null, 2), "utf8");
  console.log(JSON.stringify({ ok: true, outPath, match }, null, 2));
}

async function cmdUpsert(resultPath: string) {
  const result = readJson<IngestResult>(resultPath);
  if (!result.extracted) throw new Error("Arquivo sem extracted");
  if (result.match?.kind === "likely_duplicate") {
    console.log(
      JSON.stringify(
        {
          ok: false,
          skipped: "likely_duplicate — confirme merge manual antes de upsert",
          candidates: result.match.candidates,
        },
        null,
        2
      )
    );
    return;
  }
  const up = await upsertExtractedCase(result.extracted, result.scraped);
  console.log(JSON.stringify({ ok: true, ...up }, null, 2));
}

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  if (!cmd || !arg) {
    console.error(`Uso:
  npx tsx scripts/ingest-step.ts scrape <url>
  npx tsx scripts/ingest-step.ts match <path.extracted.json>
  npx tsx scripts/ingest-step.ts upsert <path.json>`);
    process.exit(1);
  }
  if (cmd === "scrape") await cmdScrape(arg);
  else if (cmd === "match") await cmdMatch(arg);
  else if (cmd === "upsert") await cmdUpsert(arg);
  else {
    console.error(`Comando desconhecido: ${cmd}`);
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
