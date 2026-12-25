import { MetricsFilters } from "@/components/metrics-filters";
import { PageShell } from "@/components/page-shell";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { loadMetricsCases } from "@/db/metrics-cases";
import { getRequestDictionary } from "@/i18n/server";
import { getPageMetadata } from "@/lib/page-metadata";
import { applyMetricsFilters } from "@/metrics/filter";
import { parseMetricsSearch } from "@/metrics/url";

export function generateMetadata() {
  return getPageMetadata("analytics");
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { dictionary } = await getRequestDictionary();
  const page = dictionary.pages.analytics;
  const copy = dictionary.metrics;
  const parsed = parseMetricsSearch(await searchParams);
  const { cases } = await loadMetricsCases();
  const filtered = applyMetricsFilters(cases, parsed.filters);

  return (
    <PageShell title={page.title} description={page.description}>
      {cases.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{copy.emptyTitle}</CardTitle>
            <CardDescription>{copy.emptyDescription}</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          <MetricsFilters cases={cases} filters={parsed.filters} view={parsed.view} />
          <p className="text-sm text-muted-foreground">
            {copy.resultCount
              .replace("{visible}", String(filtered.length))
              .replace("{total}", String(cases.length))}
          </p>
        </div>
      )}
    </PageShell>
  );
}
