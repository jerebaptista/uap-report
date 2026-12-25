import type { CaseMarkdown, CaseWikiDetail } from "@/domain";

import { createCaseRepository, type MetricsCaseList } from "./cases";
import { getServerDatabase } from "./runtime";

const EMPTY_METRICS: MetricsCaseList = { cases: [], failures: [] };

// Without DATABASE_URL there is no archive to read, so the metrics page stays empty.
export async function loadMetricsCases(): Promise<MetricsCaseList> {
  const db = getServerDatabase();
  if (db === null) return EMPTY_METRICS;
  return createCaseRepository(db).listMetricsCases();
}

// Loads obsidian_markdown for one case, by slug or case_code. The metrics list never calls this.
export async function loadCaseMarkdown(caseRef: string): Promise<CaseMarkdown | null> {
  const db = getServerDatabase();
  if (db === null) return null;
  return createCaseRepository(db).findMarkdownByRef(caseRef);
}

// Full case page payload: body, questions, sources, media, tags and latest article.
export async function loadCaseWikiDetail(caseRef: string): Promise<CaseWikiDetail | null> {
  const db = getServerDatabase();
  if (db === null) return null;
  return createCaseRepository(db).findWikiDetailByRef(caseRef);
}
