import type { CaseMarkdown } from "@/domain";

import { createCaseRepository, type MetricsCaseList } from "./cases";
import { createDatabase, type Database } from "./client";

const globalForDatabase = globalThis as typeof globalThis & {
  uapReportDatabase?: Database;
};

function getDatabase(connectionString: string): Database {
  globalForDatabase.uapReportDatabase ??= createDatabase(connectionString);
  return globalForDatabase.uapReportDatabase;
}

const EMPTY_METRICS: MetricsCaseList = { cases: [], failures: [] };

// Without DATABASE_URL there is no archive to read, so the metrics page stays empty.
export async function loadMetricsCases(): Promise<MetricsCaseList> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return EMPTY_METRICS;
  return createCaseRepository(getDatabase(connectionString)).listMetricsCases();
}

// Loads obsidian_markdown for one case. The metrics list never calls this.
export async function loadCaseMarkdown(slug: string): Promise<CaseMarkdown | null> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  return createCaseRepository(getDatabase(connectionString)).findMarkdownBySlug(slug);
}
