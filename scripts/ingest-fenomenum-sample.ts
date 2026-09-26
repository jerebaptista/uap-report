/**
 * Pipeline de ingestão — amostra Fenomenum (scrape → LLM → match → opcional upsert).
 *
 * Uso:
 *   npx tsx scripts/ingest-fenomenum-sample.ts
 *   npx tsx scripts/ingest-fenomenum-sample.ts --upsert
 *   npx tsx scripts/ingest-fenomenum-sample.ts --limit 5
 *   npx tsx scripts/ingest-fenomenum-sample.ts --scrape-only
 *
 * LLM: XAI_API_KEY (Grok) ou OPENAI_API_KEY. Preferência: xAI.
 * Por padrão só grava JSON em tmp/ingest/ (dry-run).
 */

import "dotenv/config";
import fs from "fs";
import path from "path";
import { scrapeFenomenumPage } from "../lib/ingest/scrape-fenomenum";
import { extractCaseFromScraped } from "../lib/ingest/extract-case";
import { createIngestLlmClient } from "../lib/ingest/llm-client";
import { matchExtractedCase } from "../lib/ingest/match-case";
import { upsertExtractedCase } from "../lib/ingest/upsert-case";
import type { IngestResult } from "../lib/ingest/types";
import { prisma } from "../lib/db";

const SAMPLE_URLS = [
  "https://fenomenum.com.br/caso-carnaubinha/",
  "https://fenomenum.com.br/contato-alienigena-em-morayshire/",
  "https://fenomenum.com.br/o-monstro-de-flatwoods/",
];

const OUT_DIR = path.join(process.cwd(), "tmp", "ingest");

function parseArgs(argv: string[]) {
  const upsert = argv.includes("--upsert");
  const scrapeOnly = argv.includes("--scrape-only");
  const limitIdx = argv.indexOf("--limit");
  const limit =
    limitIdx >= 0 && argv[limitIdx + 1] ? parseInt(argv[limitIdx + 1]!, 10) : SAMPLE_URLS.length;
  return {
    upsert,
    scrapeOnly,
    limit: Number.isFinite(limit) ? limit : SAMPLE_URLS.length,
  };
}

async function main() {
  const { upsert, scrapeOnly, limit } = parseArgs(process.argv.slice(2));
  const llm = scrapeOnly ? null : createIngestLlmClient();
  if (!scrapeOnly && !llm) {
    console.error(
      "Defina XAI_API_KEY (Grok) ou OPENAI_API_KEY no .env, ou use --scrape-only."
    );
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const urls = SAMPLE_URLS.slice(0, limit);
  const results: IngestResult[] = [];

  console.log(
    `Ingest Fenomenum — ${urls.length} URL(s), scrapeOnly=${scrapeOnly}, upsert=${upsert}` +
      (llm ? `, llm=${llm.provider}/${llm.model}` : "") +
      `\n`
  );

  for (const url of urls) {
    console.log(`→ ${url}`);
    try {
      const scraped = await scrapeFenomenumPage(url);
      console.log(`  scrape: "${scraped.title}" (${scraped.text.length} chars)`);

      if (scrapeOnly || !llm) {
        const slugGuess =
          url
            .replace(/\/$/, "")
            .split("/")
            .pop() || "caso";
        const outPath = path.join(OUT_DIR, `${slugGuess}.scrape.json`);
        fs.writeFileSync(outPath, JSON.stringify(scraped, null, 2), "utf8");
        console.log(`  saved: ${outPath}`);
        results.push({ scraped, extracted: null, match: null });
        console.log("");
        continue;
      }

      const extracted = await extractCaseFromScraped(scraped, llm.client, llm.model);
      console.log(
        `  extract: ${extracted.slug} | ${extracted.occurrenceDate ?? "?"} | ${extracted.city ?? "?"} | conf=${extracted.confidence}`
      );

      const match = await matchExtractedCase(extracted);
      console.log(`  match: ${match.kind}`);

      const result: IngestResult = { scraped, extracted, match };
      results.push(result);

      const base = extracted.slug || "caso";
      const outPath = path.join(OUT_DIR, `${base}.json`);
      fs.writeFileSync(outPath, JSON.stringify(result, null, 2), "utf8");
      console.log(`  saved: ${outPath}`);

      if (upsert) {
        if (match.kind === "likely_duplicate") {
          console.log("  upsert: pulado (likely_duplicate — revisão manual)");
        } else {
          const up = await upsertExtractedCase(extracted, scraped);
          if ("skipped" in up) console.log(`  upsert: ${up.skipped}`);
          else console.log(`  upsert: OK slug=${up.slug} id=${up.caseId}`);
        }
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error(`  ERRO: ${msg}`);
      results.push({
        scraped: {
          url,
          title: "",
          publishedAt: null,
          categories: [],
          text: "",
          sourceKind: "fenomenum",
          scrapedAt: new Date().toISOString(),
        },
        extracted: null,
        match: null,
        error: msg,
      });
    }
    console.log("");
  }

  const summaryPath = path.join(OUT_DIR, `_summary-${Date.now()}.json`);
  fs.writeFileSync(
    summaryPath,
    JSON.stringify(
      {
        at: new Date().toISOString(),
        upsert,
        llm: llm ? { provider: llm.provider, model: llm.model } : null,
        count: results.length,
        results: results.map((r) => ({
          url: r.scraped.url,
          error: r.error,
          slug: r.extracted?.slug,
          match: r.match?.kind,
          title: r.extracted?.title,
        })),
      },
      null,
      2
    ),
    "utf8"
  );
  console.log(`Resumo: ${summaryPath}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
