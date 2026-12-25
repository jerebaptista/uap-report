import { ChartCard } from "@/components/chart-card";
import { PageShell } from "@/components/page-shell";
import { RetryMetricsButton } from "@/components/retry-metrics-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { loadMetricsCases } from "@/db/metrics-cases";
import type { MetricsCaseFailure } from "@/domain";
import { getRequestDictionary } from "@/i18n/server";

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function excludedCaseCount(failures: MetricsCaseFailure[]) {
  return new Set(
    failures.map((failure, index) => {
      const caseCode = failure.caseCode?.trim();
      return caseCode ? caseCode : `uncoded:${index}`;
    }),
  ).size;
}

export async function MetricsPage() {
  const { dictionary } = await getRequestDictionary();
  const page = dictionary.pages.home;
  const copy = dictionary.metrics;

  let casesCount = 0;
  let failures: MetricsCaseFailure[] = [];
  let readFailed = false;

  try {
    const result = await loadMetricsCases();
    casesCount = result.cases.length;
    failures = result.failures;
  } catch {
    readFailed = true;
  }

  const excludedCount = excludedCaseCount(failures);

  return (
    <PageShell title={page.title} description={page.description}>
      {readFailed ? (
        <Card>
          <CardHeader>
            <CardTitle>{copy.errorTitle}</CardTitle>
            <CardDescription>{copy.errorDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <RetryMetricsButton label={copy.retry} />
          </CardContent>
        </Card>
      ) : casesCount === 0 && failures.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{copy.emptyTitle}</CardTitle>
            <CardDescription>{copy.emptyDescription}</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{copy.coverageLabel}</CardTitle>
              <CardDescription>
                {fill(copy.coverage, { count: String(casesCount) })}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant="secondary">{casesCount}</Badge>
            </CardContent>
          </Card>

          <section
            aria-label={copy.gridLabel}
            className="grid gap-4 md:grid-cols-2"
          >
            <ChartCard
              title={copy.coverageLabel}
              coverageNote={fill(copy.coverage, { count: String(casesCount) })}
              excludedCount={excludedCount}
              excludedLabel={
                excludedCount > 0
                  ? fill(copy.excluded, { count: String(excludedCount) })
                  : undefined
              }
              chartLabel={copy.chartView}
              tableLabel={copy.tableView}
              viewToggleLabel={copy.viewToggle}
              chart={
                <p className="font-heading text-4xl font-semibold tracking-tight">
                  {casesCount}
                </p>
              }
              table={
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{copy.tableItem}</TableHead>
                      <TableHead>{copy.tableValue}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell>{copy.coverageLabel}</TableCell>
                      <TableCell>{casesCount}</TableCell>
                    </TableRow>
                    {failures.map((failure, index) => (
                      <TableRow
                        key={`${failure.caseCode ?? "none"}:${failure.field}:${index}`}
                      >
                        <TableCell>
                          {failure.caseCode ?? copy.unknownCaseCode}
                        </TableCell>
                        <TableCell>{failure.field}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              }
            />
          </section>
        </div>
      )}
    </PageShell>
  );
}
