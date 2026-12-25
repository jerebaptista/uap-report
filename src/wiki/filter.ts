import type { MetricsCase } from "@/domain";
import { normalizePlaceName } from "@/geo/normalize";

import type { WikiFilterState } from "./url";

export type WikiTagIndex = {
  tags: Array<{
    slug: string;
    labelPtBr: string;
    labelPtPt: string | null;
  }>;
  tagsBySlug: Record<string, string[]>;
};

export function wikiTagKey(namespace: string, slug: string): string {
  return `${namespace}:${slug}`;
}

export function buildWikiTagIndex(
  rows: ReadonlyArray<{
    caseSlug: string;
    namespace: string;
    slug: string;
    labelPtBr: string;
    labelPtPt: string | null;
  }>,
): WikiTagIndex {
  const tagsBySlug: Record<string, string[]> = {};
  const tags = new Map<string, WikiTagIndex["tags"][number]>();
  for (const row of rows) {
    const key = wikiTagKey(row.namespace, row.slug);
    tags.set(key, {
      slug: key,
      labelPtBr: row.labelPtBr,
      labelPtPt: row.labelPtPt,
    });
    const assigned = tagsBySlug[row.caseSlug] ?? [];
    if (!assigned.includes(key)) assigned.push(key);
    tagsBySlug[row.caseSlug] = assigned;
  }
  return {
    tags: [...tags.values()].sort((a, b) => a.slug.localeCompare(b.slug)),
    tagsBySlug,
  };
}

export const EMPTY_WIKI_TAGS: WikiTagIndex = { tags: [], tagsBySlug: {} };

export function wikiHasTagData(index: WikiTagIndex): boolean {
  return index.tags.length > 0 && Object.keys(index.tagsBySlug).length > 0;
}

function matchesQuery(record: MetricsCase, query: string): boolean {
  const needle = normalizePlaceName(query);
  if (needle === "") return true;
  const haystacks = [
    record.title,
    record.slug,
    record.caseCode ?? "",
    record.adminLevel1 ?? "",
    record.ibgeMunicipalityCode ?? "",
  ];
  return haystacks.some((value) => normalizePlaceName(value).includes(needle));
}

function matchesYear(record: MetricsCase, years: readonly number[]): boolean {
  if (years.length === 0) return true;
  return record.datePrecision !== "DECADE" && years.includes(record.occurredYear);
}

// A month list keeps only cases whose month is known. Year-only cases stay out.
function matchesMonth(record: MetricsCase, months: readonly number[]): boolean {
  if (months.length === 0) return true;
  if (record.occurredMonth === null) return false;
  if (record.datePrecision === "YEAR" || record.datePrecision === "DECADE") return false;
  return months.includes(record.occurredMonth);
}

function matchesTag(
  record: MetricsCase,
  selected: readonly string[],
  index: WikiTagIndex,
): boolean {
  if (selected.length === 0) return true;
  if (!wikiHasTagData(index)) return true;
  const assigned = index.tagsBySlug[record.slug] ?? [];
  return selected.some((tag) => assigned.includes(tag));
}

export function applyWikiFilters(
  cases: readonly MetricsCase[],
  filters: WikiFilterState,
  tags: WikiTagIndex = EMPTY_WIKI_TAGS,
): MetricsCase[] {
  return cases.filter(
    (record) =>
      matchesQuery(record, filters.q) &&
      matchesYear(record, filters.year) &&
      matchesMonth(record, filters.month) &&
      matchesTag(record, filters.tag, tags),
  );
}

export function toggleWikiValue<T>(values: readonly T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

export function wikiFilterYears(
  cases: ReadonlyArray<Pick<MetricsCase, "datePrecision" | "occurredYear">>,
): string[] {
  return [
    ...new Set(
      cases
        .filter((record) => record.datePrecision !== "DECADE")
        .map((record) => String(record.occurredYear)),
    ),
  ].sort((a, b) => a.localeCompare(b));
}
