"use client";

import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";

import { ChartCard } from "@/components/chart-card";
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
import { shareOfDenominator, type SeriesResult } from "@/metrics/aggregate";
import { applySelection } from "@/metrics/filter";
import { metricsHref, type FilterState, type ViewState } from "@/metrics/url";

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function formatShare(count: number, denominator: number) {
  const value = shareOfDenominator(count, denominator);
  return `${Number.isInteger(value) ? String(value) : value.toFixed(1)}%`;
}

export function DayPeriodReport({
  result,
  filters,
  view,
}: {
  result: SeriesResult;
  filters: FilterState;
  view: ViewState;
}) {
  const router = useRouter();
  const { dictionary } = useI18n();
  const copy = dictionary.metrics;
  const chartConfig = {
    count: {
      label: copy.tableCount,
      color: "var(--chart-1)",
    },
  } satisfies ChartConfig;

  function go(nextFilters: FilterState) {
    router.replace(metricsHref(nextFilters, view), { scroll: false });
  }

  function selectPeriod(key: string) {
    go(applySelection(filters, { dimension: "period", value: key }));
  }

  function periodLabel(key: string) {
    return copy.periods[key as keyof typeof copy.periods] ?? key;
  }

  const excludedReasons = result.excluded
    .map((group) =>
      fill(copy.periodExcludedItem, {
        reason:
          copy.periodReasons[group.reason as keyof typeof copy.periodReasons] ??
          group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  const seriesRows = result.buckets.map((bucket) => ({
    ...bucket,
    label: periodLabel(bucket.key),
  }));

  return (
    <ChartCard
      title={copy.periodTitle}
      coverageNote={fill(copy.periodCoverage, {
        included: String(result.denominator),
        total: String(result.total),
      })}
      excludedCount={result.unknownCount}
      excludedLabel={
        result.unknownCount > 0
          ? fill(copy.periodExcludedSummary, {
              count: String(result.unknownCount),
            })
          : undefined
      }
      excludedDetail={
        result.unknownCount > 0
          ? fill(copy.periodExcluded, {
              count: String(result.unknownCount),
              reasons: excludedReasons,
            })
          : undefined
      }
      chartLabel={copy.chartView}
      tableLabel={copy.tableView}
      viewToggleLabel={copy.viewToggle}
      chart={
        result.denominator === 0 ? (
          <p className="text-sm text-muted-foreground">{copy.periodEmpty}</p>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto w-full"
            style={{ height: Math.max(240, seriesRows.length * 40) }}
          >
            <BarChart data={seriesRows} layout="vertical" accessibilityLayer>
              <CartesianGrid horizontal={false} />
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
              <YAxis
                type="category"
                dataKey="label"
                tickLine={false}
                axisLine={false}
                width={100}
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
                  if (key) selectPeriod(key);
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
          {result.unknownCount > 0 ? (
            <p className="mb-3 text-sm text-muted-foreground">
              {fill(copy.periodExcluded, {
                count: String(result.unknownCount),
                reasons: excludedReasons,
              })}
            </p>
          ) : null}
          {result.denominator === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.periodEmpty}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{copy.tablePeriod}</TableHead>
                  <TableHead>{copy.tableCount}</TableHead>
                  <TableHead>{copy.tableShare}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.buckets.map((bucket) => (
                  <TableRow key={bucket.key}>
                    <TableCell>
                      <button
                        type="button"
                        className="underline-offset-4 hover:underline"
                        aria-label={fill(copy.periodBarLabel, {
                          period: periodLabel(bucket.key),
                          count: String(bucket.count),
                        })}
                        onClick={() => selectPeriod(bucket.key)}
                      >
                        {periodLabel(bucket.key)}
                      </button>
                    </TableCell>
                    <TableCell>{bucket.count}</TableCell>
                    <TableCell>
                      {formatShare(bucket.count, result.denominator)}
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
