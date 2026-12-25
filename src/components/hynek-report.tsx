"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";

import { ChartCard } from "@/components/chart-card";
import { Button } from "@/components/ui/button";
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
  hynekValleeGrid,
  meshLevel,
  shareOfDenominator,
  VALLEE_CLASS_ORDER,
  type HynekValleeGridRow,
  type MatrixResult,
  type SeriesResult,
} from "@/metrics/aggregate";
import { applySelection } from "@/metrics/filter";
import {
  metricsHref,
  type FilterState,
  type HynekView,
  type ViewState,
} from "@/metrics/url";

const MESH_CLASS = {
  0: "bg-mesh-0 hover:bg-mesh-0 dark:hover:bg-mesh-0",
  1: "bg-mesh-1 hover:bg-mesh-1 dark:hover:bg-mesh-1",
  2: "bg-mesh-2 hover:bg-mesh-2 dark:hover:bg-mesh-2",
  3: "bg-mesh-3 hover:bg-mesh-3 dark:hover:bg-mesh-3",
  4: "bg-mesh-4 hover:bg-mesh-4 dark:hover:bg-mesh-4",
} as const;

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function formatShare(count: number, denominator: number) {
  const value = shareOfDenominator(count, denominator);
  return `${Number.isInteger(value) ? String(value) : value.toFixed(1)}%`;
}

function cellId(hynek: string, vallee: string) {
  return `hynek-${hynek}-${vallee}`;
}

function isExactHynekValleePair(
  filters: FilterState,
  hynek: string,
  vallee: string,
) {
  return (
    filters.hynek.length === 1 &&
    filters.hynek[0] === hynek &&
    filters.vallee.length === 1 &&
    filters.vallee[0] === vallee
  );
}

function resolveMatrixFocus(
  rows: HynekValleeGridRow[],
  focus: { hynek: string; vallee: string },
) {
  if (rows.length === 0) return { hynek: "", vallee: VALLEE_CLASS_ORDER[0] };
  const row = rows.find((item) => item.hynek === focus.hynek) ?? rows[0];
  const vallee = row.cells.some((cell) => cell.vallee === focus.vallee)
    ? focus.vallee
    : (row.cells[0]?.vallee ?? VALLEE_CLASS_ORDER[0]);
  return { hynek: row.hynek, vallee };
}

export function HynekReport({
  series,
  matrix,
  hynekView,
  filters,
  view,
}: {
  series: SeriesResult;
  matrix: MatrixResult;
  hynekView: HynekView;
  filters: FilterState;
  view: ViewState;
}) {
  const router = useRouter();
  const { dictionary } = useI18n();
  const copy = dictionary.metrics;
  const rows = hynekValleeGrid(matrix);
  const maxCount = rows.reduce(
    (max, row) => Math.max(max, ...row.cells.map((cell) => cell.count)),
    0,
  );
  const [focus, setFocus] = useState<{ hynek: string; vallee: string }>({
    hynek: rows[0]?.hynek ?? "",
    vallee: VALLEE_CLASS_ORDER[0],
  });
  const activeFocus = resolveMatrixFocus(rows, focus);
  const gridRef = useRef<HTMLDivElement>(null);
  const chartConfig = {
    count: {
      label: copy.tableCount,
      color: "var(--chart-1)",
    },
  } satisfies ChartConfig;

  function go(nextFilters: FilterState) {
    router.replace(metricsHref(nextFilters, view), { scroll: false });
  }

  function hynekLabel(key: string) {
    return copy.hynekScales[key as keyof typeof copy.hynekScales] ?? key;
  }

  function valleeLabel(key: string) {
    return copy.valleeClasses[key as keyof typeof copy.valleeClasses] ?? key;
  }

  function selectHynek(key: string) {
    go(applySelection(filters, { dimension: "hynek", value: key }));
  }

  function selectCell(hynek: string, vallee: string) {
    go(
      isExactHynekValleePair(filters, hynek, vallee)
        ? { ...filters, hynek: [], vallee: [] }
        : { ...filters, hynek: [hynek], vallee: [vallee] },
    );
  }

  function cellLabel(hynek: string, vallee: string, count: number) {
    return fill(copy.hynekMatrixCell, {
      hynek: hynekLabel(hynek),
      vallee: valleeLabel(vallee),
      count: String(count),
    });
  }

  const seriesReasons = series.excluded
    .map((group) =>
      fill(copy.hynekExcludedItem, {
        reason:
          copy.hynekReasons[group.reason as keyof typeof copy.hynekReasons] ??
          group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  const matrixReasons = matrix.excluded
    .map((group) =>
      fill(copy.hynekMatrixExcludedItem, {
        reason:
          copy.hynekMatrixReasons[
            group.reason as keyof typeof copy.hynekMatrixReasons
          ] ?? group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  function moveFocus(hynekIndex: number, valleeIndex: number) {
    const hynek = rows[hynekIndex]?.hynek;
    const vallee = rows[hynekIndex]?.cells[valleeIndex]?.vallee;
    if (!hynek || !vallee) return;
    setFocus({ hynek, vallee });
    gridRef.current?.querySelector<HTMLElement>(`#${cellId(hynek, vallee)}`)?.focus();
  }

  function onGridKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const hynekIndex = rows.findIndex((row) => row.hynek === activeFocus.hynek);
    const valleeIndex = rows[hynekIndex]?.cells.findIndex(
      (cell) => cell.vallee === activeFocus.vallee,
    );
    if (hynekIndex < 0 || valleeIndex === undefined || valleeIndex < 0) return;
    const lastColumn = VALLEE_CLASS_ORDER.length - 1;

    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (valleeIndex < lastColumn) moveFocus(hynekIndex, valleeIndex + 1);
      else if (hynekIndex < rows.length - 1) moveFocus(hynekIndex + 1, 0);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (valleeIndex > 0) moveFocus(hynekIndex, valleeIndex - 1);
      else if (hynekIndex > 0) {
        moveFocus(hynekIndex - 1, lastColumn);
      }
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (hynekIndex < rows.length - 1) moveFocus(hynekIndex + 1, valleeIndex);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (hynekIndex > 0) moveFocus(hynekIndex - 1, valleeIndex);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveFocus(hynekIndex, 0);
    } else if (event.key === "End") {
      event.preventDefault();
      moveFocus(hynekIndex, lastColumn);
    }
  }

  const seriesRows = series.buckets.map((bucket) => ({
    ...bucket,
    label: hynekLabel(bucket.key),
  }));

  if (hynekView === "matrix") {
    return (
      <ChartCard
        title={copy.hynekMatrixTitle}
        coverageNote={fill(copy.hynekMatrixCoverage, {
          included: String(matrix.denominator),
          total: String(matrix.total),
        })}
        excludedCount={matrix.unknownCount}
        excludedLabel={
          matrix.unknownCount > 0
            ? fill(copy.hynekMatrixExcludedSummary, {
                count: String(matrix.unknownCount),
              })
            : undefined
        }
        excludedDetail={
          matrix.unknownCount > 0
            ? fill(copy.hynekMatrixExcluded, {
                count: String(matrix.unknownCount),
                reasons: matrixReasons,
              })
            : undefined
        }
        chartLabel={copy.chartView}
        tableLabel={copy.tableView}
        viewToggleLabel={copy.viewToggle}
        chart={
          matrix.denominator === 0 && matrix.unknownCount === matrix.total ? (
            <p className="text-sm text-muted-foreground">{copy.hynekMatrixEmpty}</p>
          ) : (
            <div className="overflow-x-auto scroll-smooth">
              <div
                ref={gridRef}
                role="grid"
                aria-label={copy.hynekMatrixGridLabel}
                className="inline-grid min-w-max gap-1"
                style={{
                  gridTemplateColumns: "minmax(8rem, auto) repeat(4, 2.25rem)",
                }}
                onKeyDown={onGridKeyDown}
              >
                <div role="row" className="contents">
                  <div role="columnheader" className="sr-only">
                    {copy.tableHynek}
                  </div>
                  {VALLEE_CLASS_ORDER.map((vallee) => (
                    <div
                      key={vallee}
                      role="columnheader"
                      className="text-center text-xs text-muted-foreground"
                    >
                      {vallee}
                    </div>
                  ))}
                </div>
                {rows.map((row) => (
                  <div key={row.hynek} role="row" className="contents">
                    <div
                      role="rowheader"
                      className="pr-2 text-right text-xs text-muted-foreground"
                    >
                      {hynekLabel(row.hynek)}
                    </div>
                    {row.cells.map((cell) => {
                      const selected = isExactHynekValleePair(
                        filters,
                        row.hynek,
                        cell.vallee,
                      );
                      const focused =
                        activeFocus.hynek === row.hynek &&
                        activeFocus.vallee === cell.vallee;
                      return (
                        <div key={cell.vallee} role="gridcell">
                          <Button
                            id={cellId(row.hynek, cell.vallee)}
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            tabIndex={focused ? 0 : -1}
                            aria-label={cellLabel(row.hynek, cell.vallee, cell.count)}
                            aria-pressed={selected}
                            className={`size-8 rounded-sm p-0 hover:opacity-90 ${MESH_CLASS[meshLevel(cell.count, maxCount)]} ${selected ? "ring-2 ring-ring" : ""}`}
                            onFocus={() =>
                              setFocus({ hynek: row.hynek, vallee: cell.vallee })
                            }
                            onClick={() => selectCell(row.hynek, cell.vallee)}
                          />
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )
        }
        table={
          <>
            {matrix.unknownCount > 0 ? (
              <p className="mb-3 text-sm text-muted-foreground">
                {fill(copy.hynekMatrixExcluded, {
                  count: String(matrix.unknownCount),
                  reasons: matrixReasons,
                })}
              </p>
            ) : null}
            {matrix.denominator === 0 && matrix.unknownCount === matrix.total ? (
              <p className="text-sm text-muted-foreground">{copy.hynekMatrixEmpty}</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{copy.tableHynek}</TableHead>
                    <TableHead>{copy.tableVallee}</TableHead>
                    <TableHead>{copy.tableCount}</TableHead>
                    <TableHead>{copy.tableShare}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.flatMap((row) =>
                    row.cells.map((cell) => (
                      <TableRow key={`${row.hynek}-${cell.vallee}`}>
                        <TableCell>{hynekLabel(row.hynek)}</TableCell>
                        <TableCell>
                          <button
                            type="button"
                            className="underline-offset-4 hover:underline"
                            aria-label={cellLabel(row.hynek, cell.vallee, cell.count)}
                            onClick={() => selectCell(row.hynek, cell.vallee)}
                          >
                            {valleeLabel(cell.vallee)}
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
    );
  }

  return (
    <ChartCard
      title={copy.hynekTitle}
      coverageNote={fill(copy.hynekCoverage, {
        included: String(series.denominator),
        total: String(series.total),
      })}
      excludedCount={series.unknownCount}
      excludedLabel={
        series.unknownCount > 0
          ? fill(copy.hynekExcludedSummary, {
              count: String(series.unknownCount),
            })
          : undefined
      }
      excludedDetail={
        series.unknownCount > 0
          ? fill(copy.hynekExcluded, {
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
          <p className="text-sm text-muted-foreground">{copy.hynekEmpty}</p>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto w-full"
            style={{ height: Math.max(280, seriesRows.length * 36) }}
          >
            <BarChart data={seriesRows} layout="vertical" accessibilityLayer>
              <CartesianGrid horizontal={false} />
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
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
                  if (key) selectHynek(key);
                }}
              >
                <LabelList dataKey="count" position="right" />
              </Bar>
            </BarChart>
          </ChartContainer>
        )
      }
      table={
        <>
          {series.unknownCount > 0 ? (
            <p className="mb-3 text-sm text-muted-foreground">
              {fill(copy.hynekExcluded, {
                count: String(series.unknownCount),
                reasons: seriesReasons,
              })}
            </p>
          ) : null}
          {series.denominator === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.hynekEmpty}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{copy.tableHynek}</TableHead>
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
                        aria-label={fill(copy.hynekBarLabel, {
                          scale: hynekLabel(bucket.key),
                          count: String(bucket.count),
                        })}
                        onClick={() => selectHynek(bucket.key)}
                      >
                        {hynekLabel(bucket.key)}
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
          )}
        </>
      }
    />
  );
}
