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
  effectHynekGrid,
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

function isExactEffectHynekPair(
  filters: FilterState,
  effect: string,
  hynek: string,
) {
  return (
    filters.effect.length === 1 &&
    filters.effect[0] === effect &&
    filters.hynek.length === 1 &&
    filters.hynek[0] === hynek
  );
}

export function EffectsReport({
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
  const grid = effectHynekGrid(matrix);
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

  function effectLabel(key: string) {
    return (
      copy.physicalEffects[key as keyof typeof copy.physicalEffects] ?? key
    );
  }

  function hynekLabel(key: string) {
    return copy.hynekScales[key as keyof typeof copy.hynekScales] ?? key;
  }

  function hynekShortLabel(key: string) {
    return key.replaceAll("_", " ");
  }

  function selectEffect(key: string) {
    go(applySelection(filters, { dimension: "effect", value: key }));
  }

  function selectCell(effect: string, hynek: string) {
    go(
      isExactEffectHynekPair(filters, effect, hynek)
        ? { ...filters, effect: [], hynek: [] }
        : { ...filters, effect: [effect], hynek: [hynek] },
    );
  }

  const seriesReasons = series.excluded
    .map((group) =>
      fill(copy.effectsExcludedItem, {
        reason:
          copy.effectsReasons[group.reason as keyof typeof copy.effectsReasons] ??
          group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  const matrixReasons = matrix.excluded
    .map((group) =>
      fill(copy.effectsMatrixExcludedItem, {
        reason:
          copy.effectsMatrixReasons[
            group.reason as keyof typeof copy.effectsMatrixReasons
          ] ?? group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  const seriesRows = series.buckets.map((bucket) => ({
    ...bucket,
    label: effectLabel(bucket.key),
  }));

  const matrixRows = grid.map((row) => ({
    key: row.effect,
    label: effectLabel(row.effect),
    cells: row.cells.map((cell) => ({
      key: cell.hynek,
      count: cell.count,
    })),
  }));

  return (
    <div className="flex flex-col gap-4">
      <ChartCard
        title={copy.effectsTitle}
        coverageNote={fill(copy.effectsCoverage, {
          included: String(series.denominator),
          total: String(series.total),
        })}
        excludedCount={series.unknownCount}
        excludedLabel={
          series.unknownCount > 0
            ? fill(copy.effectsExcludedSummary, {
                count: String(series.unknownCount),
              })
            : undefined
        }
        excludedDetail={
          series.unknownCount > 0
            ? fill(copy.effectsExcluded, {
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
            <p className="text-sm text-muted-foreground">{copy.effectsEmpty}</p>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">{copy.effectsShareNote}</p>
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
                      if (key) selectEffect(key);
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
                {fill(copy.effectsExcluded, {
                  count: String(series.unknownCount),
                  reasons: seriesReasons,
                })}
              </p>
            ) : null}
            {series.denominator === 0 ? (
              <p className="text-sm text-muted-foreground">{copy.effectsEmpty}</p>
            ) : (
              <>
                <p className="mb-3 text-sm text-muted-foreground">
                  {copy.effectsShareNote}
                </p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{copy.tableEffect}</TableHead>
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
                            aria-label={fill(copy.effectsBarLabel, {
                              effect: effectLabel(bucket.key),
                              count: String(bucket.count),
                            })}
                            onClick={() => selectEffect(bucket.key)}
                          >
                            {effectLabel(bucket.key)}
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
        title={copy.effectsMatrixTitle}
        coverageNote={fill(copy.effectsMatrixCoverage, {
          included: String(matrix.denominator),
          total: String(matrix.total),
        })}
        excludedCount={matrix.unknownCount}
        excludedLabel={
          matrix.unknownCount > 0
            ? fill(copy.effectsMatrixExcludedSummary, {
                count: String(matrix.unknownCount),
              })
            : undefined
        }
        excludedDetail={
          matrix.unknownCount > 0
            ? fill(copy.effectsMatrixExcluded, {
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
            gridLabel={copy.effectsMatrixGridLabel}
            rowHeaderLabel={copy.tableEffect}
            cellLabel={(effect, hynek, count) =>
              fill(copy.effectsMatrixCell, {
                effect: effectLabel(effect),
                hynek: hynekLabel(hynek),
                count: String(count),
              })
            }
            isSelected={(effect, hynek) =>
              isExactEffectHynekPair(filters, effect, hynek)
            }
            onSelectCell={selectCell}
            empty={matrix.denominator === 0 && matrix.unknownCount === matrix.total}
            emptyMessage={copy.effectsMatrixEmpty}
            cellIdPrefix="effect-hynek"
            rowHeaderMinWidth="10rem"
          />
        }
        table={
          <>
            {matrix.unknownCount > 0 ? (
              <p className="mb-3 text-sm text-muted-foreground">
                {fill(copy.effectsMatrixExcluded, {
                  count: String(matrix.unknownCount),
                  reasons: matrixReasons,
                })}
              </p>
            ) : null}
            {matrix.denominator === 0 && matrix.unknownCount === matrix.total ? (
              <p className="text-sm text-muted-foreground">
                {copy.effectsMatrixEmpty}
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{copy.tableEffect}</TableHead>
                    <TableHead>{copy.tableHynek}</TableHead>
                    <TableHead>{copy.tableCount}</TableHead>
                    <TableHead>{copy.tableShare}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grid.flatMap((row) =>
                    row.cells.map((cell) => (
                      <TableRow key={`${row.effect}-${cell.hynek}`}>
                        <TableCell>{effectLabel(row.effect)}</TableCell>
                        <TableCell>
                          <button
                            type="button"
                            className="underline-offset-4 hover:underline"
                            aria-label={fill(copy.effectsMatrixCell, {
                              effect: effectLabel(row.effect),
                              hynek: hynekLabel(cell.hynek),
                              count: String(cell.count),
                            })}
                            onClick={() => selectCell(row.effect, cell.hynek)}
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
