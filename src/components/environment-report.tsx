"use client";

import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";

import { ChartCard } from "@/components/chart-card";
import { CrossMatrix } from "@/components/cross-matrix";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useI18n } from "@/i18n/provider";
import {
  environmentHynekGrid,
  shareOfDenominator,
  type MatrixResult,
  type SeriesResult,
} from "@/metrics/aggregate";
import { applySelection } from "@/metrics/filter";
import {
  metricsHref,
  type FilterState,
  type ViewState,
} from "@/metrics/url";

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function formatShare(count: number, denominator: number) {
  const value = shareOfDenominator(count, denominator);
  return `${Number.isInteger(value) ? String(value) : value.toFixed(1)}%`;
}

function isExactEnvironmentHynekPair(
  filters: FilterState,
  environment: string,
  hynek: string,
) {
  return (
    filters.environment.length === 1 &&
    filters.environment[0] === environment &&
    filters.hynek.length === 1 &&
    filters.hynek[0] === hynek
  );
}

export function EnvironmentReport({
  series,
  matrix,
  filters,
  view,
}: {
  series: SeriesResult;
  matrix: MatrixResult;
  filters: FilterState;
  view: ViewState;
}) {
  const router = useRouter();
  const { dictionary } = useI18n();
  const copy = dictionary.metrics;
  const grid = environmentHynekGrid(matrix);
  const columnKeys = grid[0]?.cells.map((cell) => cell.hynek) ?? [];
  const chartConfig = {
    count: {
      label: copy.tableCount,
      color: "var(--chart-1)",
    },
  } satisfies ChartConfig;

  function go(nextFilters: FilterState) {
    router.replace(metricsHref(nextFilters, view), { scroll: false });
  }

  function environmentLabel(key: string) {
    return (
      copy.environmentTags[key as keyof typeof copy.environmentTags] ?? key
    );
  }

  function hynekLabel(key: string) {
    return copy.hynekScales[key as keyof typeof copy.hynekScales] ?? key;
  }

  function hynekShortLabel(key: string) {
    return key.replaceAll("_", " ");
  }

  function selectEnvironment(key: string) {
    go(applySelection(filters, { dimension: "environment", value: key }));
  }

  function selectCell(environment: string, hynek: string) {
    go(
      isExactEnvironmentHynekPair(filters, environment, hynek)
        ? { ...filters, environment: [], hynek: [] }
        : { ...filters, environment: [environment], hynek: [hynek] },
    );
  }

  const seriesReasons = series.excluded
    .map((group) =>
      fill(copy.environmentExcludedItem, {
        reason:
          copy.environmentReasons[
            group.reason as keyof typeof copy.environmentReasons
          ] ?? group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  const matrixReasons = matrix.excluded
    .map((group) =>
      fill(copy.environmentMatrixExcludedItem, {
        reason:
          copy.environmentMatrixReasons[
            group.reason as keyof typeof copy.environmentMatrixReasons
          ] ?? group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  const seriesRows = series.buckets.map((bucket) => ({
    ...bucket,
    label: environmentLabel(bucket.key),
  }));

  const matrixRows = grid.map((row) => ({
    key: row.environment,
    label: environmentLabel(row.environment),
    cells: row.cells.map((cell) => ({
      key: cell.hynek,
      count: cell.count,
    })),
  }));

  return (
    <div className="flex flex-col gap-4">
      <ChartCard
        title={copy.environmentTitle}
        coverageNote={fill(copy.environmentCoverage, {
          included: String(series.denominator),
          total: String(series.total),
        })}
        excludedCount={series.unknownCount}
        excludedLabel={
          series.unknownCount > 0
            ? fill(copy.environmentExcludedSummary, {
                count: String(series.unknownCount),
              })
            : undefined
        }
        excludedDetail={
          series.unknownCount > 0
            ? fill(copy.environmentExcluded, {
                count: String(series.unknownCount),
                reasons: seriesReasons,
              })
            : undefined
        }
        chartLabel={copy.chartView}
        tableLabel={copy.tableView}
        viewToggleLabel={copy.viewToggle}
        chart={
          series.denominator === 0 ? (
            <p className="text-sm text-muted-foreground">
              {copy.environmentEmpty}
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                {copy.environmentShareNote}
              </p>
              <ChartContainer
                config={chartConfig}
                className="aspect-auto w-full"
                style={{ height: Math.max(280, seriesRows.length * 36) }}
              >
                <BarChart data={seriesRows} layout="vertical" accessibilityLayer>
                  <CartesianGrid horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    width={220}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="count"
                    fill="var(--color-count)"
                    radius={4}
                    onClick={(entry) => {
                      const payload = entry as {
                        payload?: { key?: string };
                        key?: string;
                      };
                      const key = payload.payload?.key ?? payload.key;
                      if (key) selectEnvironment(key);
                    }}
                  >
                    <LabelList dataKey="count" position="right" />
                  </Bar>
                </BarChart>
              </ChartContainer>
            </div>
          )
        }
        table={
          <>
            {series.unknownCount > 0 ? (
              <p className="mb-3 text-sm text-muted-foreground">
                {fill(copy.environmentExcluded, {
                  count: String(series.unknownCount),
                  reasons: seriesReasons,
                })}
              </p>
            ) : null}
            {series.denominator === 0 ? (
              <p className="text-sm text-muted-foreground">
                {copy.environmentEmpty}
              </p>
            ) : (
              <>
                <p className="mb-3 text-sm text-muted-foreground">
                  {copy.environmentShareNote}
                </p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{copy.tableEnvironment}</TableHead>
                      <TableHead>{copy.tableCount}</TableHead>
                      <TableHead>{copy.tableShare}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {series.buckets.map((bucket) => (
                      <TableRow key={bucket.key}>
                        <TableCell>
                          <button
                            type="button"
                            className="underline-offset-4 hover:underline"
                            aria-label={fill(copy.environmentBarLabel, {
                              environment: environmentLabel(bucket.key),
                              count: String(bucket.count),
                            })}
                            onClick={() => selectEnvironment(bucket.key)}
                          >
                            {environmentLabel(bucket.key)}
                          </button>
                        </TableCell>
                        <TableCell>{bucket.count}</TableCell>
                        <TableCell>
                          {formatShare(bucket.count, series.denominator)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </>
            )}
          </>
        }
      />

      <ChartCard
        title={copy.environmentMatrixTitle}
        coverageNote={fill(copy.environmentMatrixCoverage, {
          included: String(matrix.denominator),
          total: String(matrix.total),
        })}
        excludedCount={matrix.unknownCount}
        excludedLabel={
          matrix.unknownCount > 0
            ? fill(copy.environmentMatrixExcludedSummary, {
                count: String(matrix.unknownCount),
              })
            : undefined
        }
        excludedDetail={
          matrix.unknownCount > 0
            ? fill(copy.environmentMatrixExcluded, {
                count: String(matrix.unknownCount),
                reasons: matrixReasons,
              })
            : undefined
        }
        chartLabel={copy.chartView}
        tableLabel={copy.tableView}
        viewToggleLabel={copy.viewToggle}
        chart={
          <CrossMatrix
            rows={matrixRows}
            columnKeys={columnKeys}
            columnLabel={hynekShortLabel}
            gridLabel={copy.environmentMatrixGridLabel}
            rowHeaderLabel={copy.tableEnvironment}
            cellLabel={(environment, hynek, count) =>
              fill(copy.environmentMatrixCell, {
                environment: environmentLabel(environment),
                hynek: hynekLabel(hynek),
                count: String(count),
              })
            }
            isSelected={(environment, hynek) =>
              isExactEnvironmentHynekPair(filters, environment, hynek)
            }
            onSelectCell={selectCell}
            empty={matrix.denominator === 0 && matrix.unknownCount === matrix.total}
            emptyMessage={copy.environmentMatrixEmpty}
            cellIdPrefix="environment-hynek"
            rowHeaderMinWidth="10rem"
          />
        }
        table={
          <>
            {matrix.unknownCount > 0 ? (
              <p className="mb-3 text-sm text-muted-foreground">
                {fill(copy.environmentMatrixExcluded, {
                  count: String(matrix.unknownCount),
                  reasons: matrixReasons,
                })}
              </p>
            ) : null}
            {matrix.denominator === 0 && matrix.unknownCount === matrix.total ? (
              <p className="text-sm text-muted-foreground">
                {copy.environmentMatrixEmpty}
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{copy.tableEnvironment}</TableHead>
                    <TableHead>{copy.tableHynek}</TableHead>
                    <TableHead>{copy.tableCount}</TableHead>
                    <TableHead>{copy.tableShare}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grid.flatMap((row) =>
                    row.cells.map((cell) => (
                      <TableRow key={`${row.environment}-${cell.hynek}`}>
                        <TableCell>
                          {environmentLabel(row.environment)}
                        </TableCell>
                        <TableCell>
                          <button
                            type="button"
                            className="underline-offset-4 hover:underline"
                            aria-label={fill(copy.environmentMatrixCell, {
                              environment: environmentLabel(row.environment),
                              hynek: hynekLabel(cell.hynek),
                              count: String(cell.count),
                            })}
                            onClick={() =>
                              selectCell(row.environment, cell.hynek)
                            }
                          >
                            {hynekLabel(cell.hynek)}
                          </button>
                        </TableCell>
                        <TableCell>{cell.count}</TableCell>
                        <TableCell>
                          {formatShare(cell.count, matrix.denominator)}
                        </TableCell>
                      </TableRow>
                    )),
                  )}
                </TableBody>
              </Table>
            )}
          </>
        }
      />
    </div>
  );
}
