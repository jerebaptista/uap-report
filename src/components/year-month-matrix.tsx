"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";

import { ChartCard } from "@/components/chart-card";
import { Button } from "@/components/ui/button";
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
  meshLevel,
  shareOfDenominator,
  yearMonthGrid,
  type MatrixResult,
  type YearMonthGridRow,
} from "@/metrics/aggregate";
import { applySelection } from "@/metrics/filter";
import { metricsHref, type FilterState, type ViewState } from "@/metrics/url";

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

function monthKey(key: string): string {
  return String(Number(key));
}

function cellId(year: string, month: string) {
  return `mesh-${year}-${month}`;
}

function resolveMeshFocus(
  rows: YearMonthGridRow[],
  focus: { year: string; month: string },
) {
  if (rows.length === 0) return { year: "", month: "01" };
  const row = rows.find((item) => item.year === focus.year) ?? rows[0];
  const month = row.cells.some((cell) => cell.month === focus.month)
    ? focus.month
    : "01";
  return { year: row.year, month };
}

export function YearMonthMatrix({
  result,
  filters,
  view,
}: {
  result: MatrixResult;
  filters: FilterState;
  view: ViewState;
}) {
  const router = useRouter();
  const { dictionary } = useI18n();
  const copy = dictionary.metrics;
  const rows = yearMonthGrid(result);
  const maxCount = rows.reduce(
    (max, row) => Math.max(max, ...row.cells.map((cell) => cell.count)),
    0,
  );
  const [focus, setFocus] = useState({ year: rows[0]?.year ?? "", month: "01" });
  const activeFocus = resolveMeshFocus(rows, focus);
  const gridRef = useRef<HTMLDivElement>(null);

  function go(nextFilters: FilterState) {
    router.replace(metricsHref(nextFilters, view), { scroll: false });
  }

  function selectCell(year: string, month: string) {
    go(
      applySelection(filters, {
        dimension: "ym",
        value: `${year}-${month}`,
      }),
    );
  }

  function monthLabel(key: string, short = false) {
    const months = short ? copy.monthsShort : copy.months;
    return months[monthKey(key) as keyof typeof months] ?? key;
  }

  function cellLabel(year: string, month: string, count: number) {
    return fill(copy.matrixCell, {
      month: monthLabel(month),
      year,
      count: String(count),
    });
  }

  const excludedReasons = result.excluded
    .map((group) =>
      fill(copy.matrixExcludedItem, {
        reason:
          copy.matrixReasons[group.reason as keyof typeof copy.matrixReasons] ??
          group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  function moveFocus(yearIndex: number, monthIndex: number) {
    const year = rows[yearIndex]?.year;
    const month = rows[yearIndex]?.cells[monthIndex]?.month;
    if (!year || !month) return;
    setFocus({ year, month });
    gridRef.current?.querySelector<HTMLElement>(`#${cellId(year, month)}`)?.focus();
  }

  function onGridKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const yearIndex = rows.findIndex((row) => row.year === activeFocus.year);
    const monthIndex = rows[yearIndex]?.cells.findIndex(
      (cell) => cell.month === activeFocus.month,
    );
    if (yearIndex < 0 || monthIndex === undefined || monthIndex < 0) return;

    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (monthIndex < 11) moveFocus(yearIndex, monthIndex + 1);
      else if (yearIndex < rows.length - 1) moveFocus(yearIndex + 1, 0);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (monthIndex > 0) moveFocus(yearIndex, monthIndex - 1);
      else if (yearIndex > 0) moveFocus(yearIndex - 1, 11);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (yearIndex < rows.length - 1) moveFocus(yearIndex + 1, monthIndex);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (yearIndex > 0) moveFocus(yearIndex - 1, monthIndex);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveFocus(yearIndex, 0);
    } else if (event.key === "End") {
      event.preventDefault();
      moveFocus(yearIndex, 11);
    }
  }

  return (
    <ChartCard
      title={copy.matrixTitle}
      coverageNote={fill(copy.matrixCoverage, {
        included: String(result.denominator),
        total: String(result.total),
      })}
      excludedCount={result.unknownCount}
      excludedLabel={
        result.unknownCount > 0
          ? fill(copy.matrixExcludedSummary, {
              count: String(result.unknownCount),
            })
          : undefined
      }
      excludedDetail={
        result.unknownCount > 0
          ? fill(copy.matrixExcluded, {
              count: String(result.unknownCount),
              reasons: excludedReasons,
            })
          : undefined
      }
      chartLabel={copy.chartView}
      tableLabel={copy.tableView}
      viewToggleLabel={copy.viewToggle}
      chart={
        rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy.matrixEmpty}</p>
        ) : (
          <div className="overflow-x-auto scroll-smooth">
            <div
              ref={gridRef}
              role="grid"
              aria-label={copy.matrixGridLabel}
              className="inline-grid min-w-max gap-1"
              style={{
                gridTemplateColumns: "auto repeat(12, 1.75rem)",
              }}
              onKeyDown={onGridKeyDown}
            >
              <div role="row" className="contents">
                <div role="columnheader" className="sr-only">
                  {copy.tableYear}
                </div>
                {rows[0]?.cells.map((cell) => (
                  <div
                    key={cell.month}
                    role="columnheader"
                    className="text-center text-xs text-muted-foreground"
                  >
                    {monthLabel(cell.month, true)}
                  </div>
                ))}
              </div>
              {rows.map((row) => (
                <div key={row.year} role="row" className="contents">
                  <div
                    role="rowheader"
                    className="pr-2 text-right text-xs text-muted-foreground"
                  >
                    {row.year}
                  </div>
                  {row.cells.map((cell) => {
                    const selected = filters.ym.includes(`${row.year}-${cell.month}`);
                    const focused =
                      activeFocus.year === row.year &&
                      activeFocus.month === cell.month;
                    return (
                      <div key={cell.month} role="gridcell">
                        <Button
                          id={cellId(row.year, cell.month)}
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          tabIndex={focused ? 0 : -1}
                          aria-label={cellLabel(row.year, cell.month, cell.count)}
                          aria-pressed={selected}
                          className={`size-7 rounded-sm p-0 hover:opacity-90 ${MESH_CLASS[meshLevel(cell.count, maxCount)]} ${selected ? "ring-2 ring-ring" : ""}`}
                          onFocus={() =>
                            setFocus({ year: row.year, month: cell.month })
                          }
                          onClick={() => selectCell(row.year, cell.month)}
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
          {result.unknownCount > 0 ? (
            <p className="mb-3 text-sm text-muted-foreground">
              {fill(copy.matrixExcluded, {
                count: String(result.unknownCount),
                reasons: excludedReasons,
              })}
            </p>
          ) : null}
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.matrixEmpty}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{copy.tableYear}</TableHead>
                  <TableHead>{copy.tableMonth}</TableHead>
                  <TableHead>{copy.tableCount}</TableHead>
                  <TableHead>{copy.tableShare}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.flatMap((row) =>
                  row.cells.map((cell) => (
                    <TableRow key={`${row.year}-${cell.month}`}>
                      <TableCell>{row.year}</TableCell>
                      <TableCell>
                        <button
                          type="button"
                          className="underline-offset-4 hover:underline"
                          aria-label={cellLabel(row.year, cell.month, cell.count)}
                          onClick={() => selectCell(row.year, cell.month)}
                        >
                          {monthLabel(cell.month)}
                        </button>
                      </TableCell>
                      <TableCell>{cell.count}</TableCell>
                      <TableCell>
                        {formatShare(cell.count, result.denominator)}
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
