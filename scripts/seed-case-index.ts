import "dotenv/config";

import { readFileSync } from "node:fs";

import { Client } from "pg";
import { z } from "zod";

import { caseIndexRowSchema } from "../src/case-index/rows";
import { buildCaseIndexUpsertSql } from "../src/case-index/upsert";

const DATA_PATH = "prisma/seed-data/case-index.json";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to seed the case index.");
  }
  const rows = z.array(caseIndexRowSchema).parse(JSON.parse(readFileSync(DATA_PATH, "utf8")));

  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query(buildCaseIndexUpsertSql(), [JSON.stringify(rows)]);
    await client.query("COMMIT");
    console.log(`Upserted ${rows.length} case index rows.`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
