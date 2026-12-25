import type { CaseWikiDetail, MetricsCase, MetricsCaseFailure } from "@/domain";
import { EMPTY_WIKI_TAGS, type WikiTagIndex } from "@/wiki/filter";

import { loadCaseWikiDetail, loadMetricsCases } from "./metrics-cases";
import { getServerDatabase } from "./runtime";

export type WikiList = {
  cases: MetricsCase[];
  failures: MetricsCaseFailure[];
  tags: WikiTagIndex;
  articleSlugs: string[];
};

export type WikiCasePageData = CaseWikiDetail & {
  cases: MetricsCase[];
};

async function listWikiTags(): Promise<WikiTagIndex> {
  const db = getServerDatabase();
  if (db === null) return EMPTY_WIKI_TAGS;
  const rows = await db.caseTag.findMany({
    where: { tag: { status: "ACTIVE" } },
    select: {
      case: { select: { slug: true } },
      tag: { select: { slug: true, labelPtBr: true, labelPtPt: true } },
    },
  });
  const tagsBySlug: Record<string, string[]> = {};
  const tags = new Map<string, WikiTagIndex["tags"][number]>();
  for (const row of rows) {
    tags.set(row.tag.slug, {
      slug: row.tag.slug,
      labelPtBr: row.tag.labelPtBr,
      labelPtPt: row.tag.labelPtPt,
    });
    const assigned = tagsBySlug[row.case.slug] ?? [];
    if (!assigned.includes(row.tag.slug)) assigned.push(row.tag.slug);
    tagsBySlug[row.case.slug] = assigned;
  }
  return {
    tags: [...tags.values()].sort((a, b) => a.slug.localeCompare(b.slug)),
    tagsBySlug,
  };
}

async function listArticleSlugs(): Promise<string[]> {
  const db = getServerDatabase();
  if (db === null) return [];
  const rows = await db.case.findMany({
    where: { editorialArticles: { some: {} } },
    select: { slug: true },
    orderBy: { slug: "asc" },
  });
  return rows.map((row) => row.slug);
}

export async function loadWikiList(): Promise<WikiList> {
  const listed = await loadMetricsCases();
  const [tags, articleSlugs] = await Promise.all([listWikiTags(), listArticleSlugs()]);
  return { ...listed, tags, articleSlugs };
}

export async function loadWikiCasePage(caseRef: string): Promise<WikiCasePageData | null> {
  const detail = await loadCaseWikiDetail(caseRef);
  if (detail === null) return null;
  const listed = await loadMetricsCases();
  return { ...detail, cases: listed.cases };
}
