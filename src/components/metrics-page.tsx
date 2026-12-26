import { HeroGlobe } from "@/components/blocks/hero-globe";
import { ChartCard } from "@/components/chart-card";
import { CityRanking } from "@/components/city-ranking";
import { DailySeries } from "@/components/daily-series";
import { DayPeriodReport } from "@/components/day-period-report";
import { DocumentaryBacking } from "@/components/documentary-backing";
import { EffectsReport } from "@/components/effects-report";
import { EnvironmentReport } from "@/components/environment-report";
import { HistoricalSeries } from "@/components/historical-series";
import { HourClockReport } from "@/components/hour-clock-report";
import { HynekReport } from "@/components/hynek-report";
import { MetricsFilters } from "@/components/metrics-filters";
import { ObjectsBeingsReport } from "@/components/objects-beings-report";
import { SeasonalSeries } from "@/components/seasonal-series";
import { UfMapReport } from "@/components/uf-map-report";
import { WitnessCountReport } from "@/components/witness-count-report";
import { WitnessProfileReport } from "@/components/witness-profile-report";
import { YearMonthMatrix } from "@/components/year-month-matrix";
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
import { loadMetricsChildren } from "@/db/metrics-children";
import { loadMunicipalityLabels } from "@/db/municipality-labels";
import type { MetricsCaseFailure } from "@/domain";
import { getRequestDictionary } from "@/i18n/server";
import {
  aggregateByYearOrDecade,
  aggregateDailyDistribution,
  aggregateDayPeriod,
  aggregateHourOfDay,
  aggregateSeasonality,
  beingsSeries,
  documentaryBackingMatrix,
  effectHynekMatrix,
  effectSeries,
  environmentHynekMatrix,
  environmentSeries,
  hynekSeries,
  hynekValleeMatrix,
  objectCountSeries,
  witnessAgeSeries,
  witnessCountSeries,
  witnessOccupationSeries,
  witnessSexSeries,
  yearMonthMatrix,
  type HistoryGrain,
} from "@/metrics/aggregate";
import { cityRanking } from "@/metrics/city-ranking";
import { applyMetricsFilters, ORIGIN_DIMENSIONS } from "@/metrics/filter";
import { parseMetricsSearch } from "@/metrics/url";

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

export async function MetricsPage({
  searchParams = {},
}: {
  searchParams?: { [key: string]: string | string[] | undefined };
} = {}) {
  const { dictionary } = await getRequestDictionary();
  const page = dictionary.pages.home;
  const copy = dictionary.metrics;
  const parsed = parseMetricsSearch(searchParams);

  let casesCount = 0;
  let cases: Awaited<ReturnType<typeof loadMetricsCases>>["cases"] = [];
  let failures: MetricsCaseFailure[] = [];
  let children: Awaited<ReturnType<typeof loadMetricsChildren>> = [];
  let readFailed = false;

  try {
    const result = await loadMetricsCases();
    cases = result.cases;
    casesCount = result.cases.length;
    failures = result.failures;
    children = await loadMetricsChildren();
  } catch {
    readFailed = true;
  }

  const excludedCount = excludedCaseCount(failures);
  const filtered = applyMetricsFilters(cases, parsed.filters);
  const grain: HistoryGrain = parsed.view.series === "decade" ? "decade" : "year";
  const originCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension:
      grain === "decade"
        ? ORIGIN_DIMENSIONS.decadeSeries
        : ORIGIN_DIMENSIONS.yearSeries,
  });
  const history = aggregateByYearOrDecade(originCases, grain);
  const seasonalityCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension: ORIGIN_DIMENSIONS.monthSeries,
  });
  const seasonality = aggregateSeasonality(seasonalityCases);
  const matrixCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension: ORIGIN_DIMENSIONS.yearMonthMatrix,
  });
  const matrix = yearMonthMatrix(matrixCases);
  const dailyCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension: ORIGIN_DIMENSIONS.daySeries,
  });
  const daily = aggregateDailyDistribution(dailyCases);
  const mapCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension: ORIGIN_DIMENSIONS.ufSeries,
  });
  const rankingCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension: ORIGIN_DIMENSIONS.citySeries,
  });
  const municipalityLabels = await loadMunicipalityLabels(
    rankingCases.flatMap((record) =>
      record.ibgeMunicipalityCode !== null ? [record.ibgeMunicipalityCode] : [],
    ),
  );
  const ranking = cityRanking(rankingCases, municipalityLabels);
  const hynekCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension:
      parsed.view.hynekView === "matrix"
        ? ORIGIN_DIMENSIONS.hynekMatrix
        : ORIGIN_DIMENSIONS.hynekSeries,
  });
  const hynekBars = hynekSeries(hynekCases);
  const hynekMatrix = hynekValleeMatrix(hynekCases);
  const effectSeriesCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension: ORIGIN_DIMENSIONS.effectSeries,
  });
  const effectBars = effectSeries(effectSeriesCases);
  const effectMatrixCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension: ORIGIN_DIMENSIONS.effectMatrix,
  });
  const effectMatrix = effectHynekMatrix(effectMatrixCases);
  const environmentSeriesCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension: ORIGIN_DIMENSIONS.environmentSeries,
  });
  const environmentBars = environmentSeries(environmentSeriesCases);
  const environmentMatrixCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension: ORIGIN_DIMENSIONS.environmentMatrix,
  });
  const environmentMatrix = environmentHynekMatrix(environmentMatrixCases);
  const childrenByCode = new Map(
    children.flatMap((row) =>
      row.caseCode === null ? [] : [[row.caseCode, row] as const],
    ),
  );
  const childrenBySlug = new Map(
    children.map((row) => [row.slug, row] as const),
  );
  const childRecords = filtered.map((record) => {
    const child =
      (record.caseCode === null
        ? undefined
        : childrenByCode.get(record.caseCode)) ??
      childrenBySlug.get(record.slug);
    return {
      objectCount: child?.objectCount ?? 0,
      beingCount: child?.beingCount ?? 0,
      witnessCount: child?.witnesses.length ?? 0,
      witnesses: child?.witnesses ?? [],
    };
  });
  const objects = objectCountSeries(childRecords);
  const beings = beingsSeries(childRecords);
  const witnesses = witnessCountSeries(childRecords);
  const profileWitnesses = childRecords.flatMap((record) => record.witnesses);
  const witnessSex = witnessSexSeries(profileWitnesses);
  const witnessAge = witnessAgeSeries(profileWitnesses);
  const witnessOccupation = witnessOccupationSeries(profileWitnesses);
  const witnessProfileCoverage = {
    witnesses: profileWitnesses.length,
    cases: childRecords.filter((record) => record.witnessCount > 0).length,
    total: filtered.length,
  };
  const documentaryCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension: ORIGIN_DIMENSIONS.documentaryBacking,
  });
  const documentary = documentaryBackingMatrix(documentaryCases);
  const periodCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension: ORIGIN_DIMENSIONS.periodSeries,
  });
  const period = aggregateDayPeriod(periodCases);
  const hourCases = applyMetricsFilters(cases, parsed.filters, {
    ignoreDimension: ORIGIN_DIMENSIONS.hourSeries,
  });
  const hour = aggregateHourOfDay(hourCases);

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
          <HeroGlobe cases={cases} />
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

          {casesCount > 0 ? (
            <>
              <MetricsFilters
                cases={cases}
                filters={parsed.filters}
                view={parsed.view}
              />
              <p className="text-sm text-muted-foreground">
                {fill(copy.resultCount, {
                  visible: String(filtered.length),
                  total: String(casesCount),
                })}
              </p>
            </>
          ) : null}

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
            {casesCount > 0 ? (
              <HistoricalSeries
                grain={grain}
                result={history}
                filters={parsed.filters}
                view={parsed.view}
              />
            ) : null}
            {casesCount > 0 ? (
              <SeasonalSeries
                result={seasonality}
                filters={parsed.filters}
                view={parsed.view}
              />
            ) : null}
            {casesCount > 0 ? (
              <div className="md:col-span-2">
                <YearMonthMatrix
                  result={matrix}
                  filters={parsed.filters}
                  view={parsed.view}
                />
              </div>
            ) : null}
            {casesCount > 0 ? (
              <div className="md:col-span-2">
                <DailySeries
                  result={daily}
                  filters={parsed.filters}
                  view={parsed.view}
                />
              </div>
            ) : null}
            {casesCount > 0 ? (
              <div className="md:col-span-2">
                <UfMapReport
                  cases={mapCases}
                  filters={parsed.filters}
                  view={parsed.view}
                />
              </div>
            ) : null}
            {casesCount > 0 ? (
              <div className="md:col-span-2">
                <CityRanking
                  result={ranking}
                  filters={parsed.filters}
                  view={parsed.view}
                />
              </div>
            ) : null}
            {casesCount > 0 ? (
              <div className="md:col-span-2">
                <HynekReport
                  series={hynekBars}
                  matrix={hynekMatrix}
                  hynekView={parsed.view.hynekView}
                  filters={parsed.filters}
                  view={parsed.view}
                />
              </div>
            ) : null}
            {casesCount > 0 ? (
              <div className="md:col-span-2">
                <EffectsReport
                  series={effectBars}
                  matrix={effectMatrix}
                  filters={parsed.filters}
                  view={parsed.view}
                />
              </div>
            ) : null}
            {casesCount > 0 ? (
              <div className="md:col-span-2">
                <EnvironmentReport
                  series={environmentBars}
                  matrix={environmentMatrix}
                  filters={parsed.filters}
                  view={parsed.view}
                />
              </div>
            ) : null}
            {casesCount > 0 ? (
              <div className="md:col-span-2">
                <ObjectsBeingsReport objects={objects} beings={beings} />
              </div>
            ) : null}
            {casesCount > 0 ? (
              <div className="md:col-span-2">
                <WitnessCountReport result={witnesses} />
              </div>
            ) : null}
            {casesCount > 0 ? (
              <div className="md:col-span-2">
                <WitnessProfileReport
                  sex={witnessSex}
                  age={witnessAge}
                  occupation={witnessOccupation}
                  coverage={witnessProfileCoverage}
                />
              </div>
            ) : null}
            {casesCount > 0 ? (
              <div className="md:col-span-2">
                <DocumentaryBacking
                  result={documentary}
                  filters={parsed.filters}
                  view={parsed.view}
                />
              </div>
            ) : null}
            {casesCount > 0 ? (
              <DayPeriodReport
                result={period}
                filters={parsed.filters}
                view={parsed.view}
              />
            ) : null}
            {casesCount > 0 ? (
              <HourClockReport
                result={hour}
                filters={parsed.filters}
                view={parsed.view}
              />
            ) : null}
          </section>
        </div>
      )}
    </PageShell>
  );
}
