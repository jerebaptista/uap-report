import { describe } from "vitest";

import { createDatabase, type Database } from "./client";

// Integration tests run only against a dedicated database with migrations applied,
// never against DATABASE_URL, because they truncate every table.
export const testDatabaseUrl = process.env.TEST_DATABASE_URL;

export const describeWithDatabase = describe.skipIf(!testDatabaseUrl);

export function createTestDatabase(): Database {
  if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL is not set.");
  return createDatabase(testDatabaseUrl);
}

export async function truncateDomainTables(db: Database): Promise<void> {
  await db.$executeRaw`
    TRUNCATE cases, case_sources, media_assets, case_objects, case_beings, people,
      case_witnesses, tags, case_tags, tag_proposals, ingestion_batches,
      source_documents, privacy_requests, editorial_articles CASCADE`;
}

export async function truncateGazetteer(db: Database): Promise<void> {
  await db.$executeRaw`TRUNCATE geo_municipalities_br, geo_states_br CASCADE`;
}
