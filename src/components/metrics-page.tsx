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
import { loadMetricsCases } from "@/db/metrics-cases";
import type { MetricsCaseFailure } from "@/domain";
import { getRequestDictionary } from "@/i18n/server";

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function failureKey(failure: MetricsCaseFailure, index: number) {
  return `${failure.caseCode ?? "none"}:${failure.field}:${index}`;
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
              <Link href="/">{copy.retry}</Link>
            </Button>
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
        <div className="flex flex-col gap-4">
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
