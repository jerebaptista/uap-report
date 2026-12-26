import Link from "next/link";

import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { WikiFilters } from "@/components/wiki-filters";
import { loadWikiList } from "@/db/wiki-cases";
import type { MetricsCase, MetricsCaseFailure } from "@/domain";
import { getRequestDictionary } from "@/i18n/server";
import {
  applyWikiFilters,
  EMPTY_WIKI_TAGS,
  wikiFilterYears,
  wikiHasTagData,
  type WikiTagIndex,
} from "@/wiki/filter";
import {
  caseHref,
  hasActiveWikiFilters,
  parseWikiSearch,
  type SearchInput,
} from "@/wiki/url";

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function failureKey(failure: MetricsCaseFailure, index: number) {
  return `${failure.caseCode ?? "none"}:${failure.field}:${index}`;
}

export async function WikiPage({
  searchParams = {},
}: {
  searchParams?: SearchInput;
} = {}) {
  const { dictionary } = await getRequestDictionary();
  const page = dictionary.pages.cases;
  const copy = dictionary.wiki;
  const filters = parseWikiSearch(searchParams);

  let cases: MetricsCase[] = [];
  let failures: MetricsCaseFailure[] = [];
  let tags: WikiTagIndex = EMPTY_WIKI_TAGS;
  let articleSlugs: string[] = [];
  let readFailed = false;

  try {
    const result = await loadWikiList();
    cases = result.cases;
    failures = result.failures;
    tags = result.tags;
    articleSlugs = result.articleSlugs;
  } catch {
    readFailed = true;
  }

  const activeFilters = wikiHasTagData(tags) ? filters : { ...filters, tag: [] };
  const visible = applyWikiFilters(cases, activeFilters, tags);
  const articles = new Set(articleSlugs);

  return (
    <PageShell title={page.title} description={page.description}>
      {readFailed ? (
        <Card>
          <CardHeader>
            <CardTitle>{copy.errorTitle}</CardTitle>
            <CardDescription>{copy.errorDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/cases">{copy.retry}</Link>
            </Button>
          </CardContent>
        </Card>
      ) : cases.length === 0 && failures.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{copy.emptyTitle}</CardTitle>
            <CardDescription>{copy.emptyDescription}</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {cases.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>{copy.filtersLabel}</CardTitle>
                <CardDescription>
                  {hasActiveWikiFilters(activeFilters)
                    ? fill(copy.filtered, {
                        visible: String(visible.length),
                        total: String(cases.length),
                      })
                    : fill(copy.count, { count: String(cases.length) })}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <WikiFilters
                  key={`${filters.q}:${filters.year.join(",")}:${filters.month.join(",")}:${filters.tag.join(",")}`}
                  years={wikiFilterYears(cases)}
                  filters={filters}
                  tags={tags}
                />
              </CardContent>
            </Card>
          ) : null}

          {visible.length > 0 ? (
            <ul className="flex flex-col gap-3" aria-label={copy.listLabel}>
              {visible.map((record) => (
                <li key={record.slug}>
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex flex-wrap items-center gap-2">
                        <Link href={caseHref(record.slug)} className="hover:underline">
                          {record.title}
                        </Link>
                        {articles.has(record.slug) ? (
                          <Badge variant="secondary">{copy.articleBadge}</Badge>
                        ) : null}
                      </CardTitle>
                      <CardDescription>
                        {[record.caseCode, String(record.occurredYear), record.adminLevel1]
                          .filter(Boolean)
                          .join(" · ")}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                </li>
              ))}
            </ul>
          ) : cases.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>{copy.noResultsTitle}</CardTitle>
                <CardDescription>{copy.noResultsDescription}</CardDescription>
              </CardHeader>
            </Card>
          ) : null}

          {failures.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>{copy.failuresTitle}</CardTitle>
                <CardDescription>{copy.failuresDescription}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-2">
                  {failures.map((failure, index) => (
                    <li key={failureKey(failure, index)}>
                      {fill(copy.failureItem, {
                        caseCode: failure.caseCode ?? copy.unknownCaseCode,
                        field: failure.field,
                      })}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </PageShell>
  );
}
