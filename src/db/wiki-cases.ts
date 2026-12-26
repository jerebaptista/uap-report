import { cache } from "react";

import type { MetricsCase, MetricsCaseFailure, PublicCaseWikiDetail } from "@/domain";
import { buildWikiTagIndex, EMPTY_WIKI_TAGS, type WikiTagIndex } from "@/wiki/filter";

import { loadCaseWikiDetail, loadMetricsCases } from "./metrics-cases";
import { getServerDatabase } from "./runtime";

export type WikiList = {
  cases: MetricsCase[];
  failures: MetricsCaseFailure[];
  tags: WikiTagIndex;
  articleSlugs: string[];
};

export type WikiCasePageData = PublicCaseWikiDetail & {
  cases: MetricsCase[];
};

async function listWikiTags(): Promise<WikiTagIndex> {
  const db = getServerDatabase();
  if (db === null) return EMPTY_WIKI_TAGS;
  const rows = await db.caseTag.findMany({
    where: { tag: { status: "ACTIVE" } },
    select: {
      case: { select: { slug: true } },
      tag: { select: { namespace: true, slug: true, labelPtBr: true, labelPtPt: true } },
    },
  });
  return buildWikiTagIndex(
    rows.map((row) => ({
      caseSlug: row.case.slug,
      namespace: row.tag.namespace,
      slug: row.tag.slug,
      labelPtBr: row.tag.labelPtBr,
      labelPtPt: row.tag.labelPtPt,
    })),
  );
}

async function listArticleSlugs(): Promise<string[]> {
  const db = getServerDatabase();
  if (db === null) return [];
  const rows = await db.case.findMany({
    where: { editorialArticles: { some: { editorialStatus: { not: "superseded" } } } },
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

export const loadWikiCasePage = cache(async (caseRef: string): Promise<WikiCasePageData | null> => {
  const detail = await loadCaseWikiDetail(caseRef);
  if (detail === null) return null;
  const listed = await loadMetricsCases();
  return { ...detail, cases: listed.cases };
});
