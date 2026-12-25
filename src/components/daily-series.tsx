"use client";

import { useRouter } from "next/navigation";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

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

const MONTH_START_TICKS = [
  "01-01",
  "02-01",
  "03-01",
  "04-01",
  "05-01",
  "06-01",
  "07-01",
  "08-01",
  "09-01",
  "10-01",
  "11-01",
  "12-01",
];

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function formatShare(count: number, denominator: number) {
  const value = shareOfDenominator(count, denominator);
  return `${Number.isInteger(value) ? String(value) : value.toFixed(1)}%`;
}

function monthNumber(key: string): string {
  return String(Number(key.slice(0, 2)));
}

function dayNumber(key: string): string {
  return String(Number(key.slice(3, 5)));
}

export function DailySeries({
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
  const occupied = result.buckets.filter((bucket) => bucket.count > 0);
  const zeroDays = result.buckets.length - occupied.length;

  function go(nextFilters: FilterState) {
    router.replace(metricsHref(nextFilters, view), { scroll: false });
  }

  function selectDay(key: string) {
    const bucket = result.buckets.find((item) => item.key === key);
    if (!bucket || bucket.count <= 0) return;
    go(
      applySelection(filters, {
        dimension: "md",
        value: key,
      }),
    );
  }

  function monthLabel(key: string, short = false) {
    const months = short ? copy.monthsShort : copy.months;
    return months[monthNumber(key) as keyof typeof months] ?? key;
  }

  function dayLabel(key: string) {
    return fill(copy.dailyDayLabel, {
      day: dayNumber(key),
      month: monthLabel(key),
    });
  }

  const excludedReasons = result.excluded
    .map((group) =>
      fill(copy.dailyExcludedItem, {
        reason:
          copy.dailyReasons[group.reason as keyof typeof copy.dailyReasons] ??
          group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  return (
    <ChartCard
      title={copy.dailyTitle}
      coverageNote={fill(copy.dailyCoverage, {
        included: String(result.denominator),
        total: String(result.total),
      })}
      excludedCount={result.unknownCount}
      excludedLabel={
        result.unknownCount > 0
          ? fill(copy.dailyExcludedSummary, {
              count: String(result.unknownCount),
            })
          : undefined
      }
      excludedDetail={
        result.unknownCount > 0
          ? fill(copy.dailyExcluded, {
              count: String(result.unknownCount),
              reasons: excludedReasons,
            })
          : undefined
      }
      chartLabel={copy.chartView}
      tableLabel={copy.tableView}
      viewToggleLabel={copy.viewToggle}
      chart={
        <ChartContainer config={chartConfig} className="aspect-[2/1] w-full">
          <AreaChart
            data={result.buckets}
            accessibilityLayer
            onClick={(state) => {
              if (typeof state.activeLabel === "string") selectDay(state.activeLabel);
            }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="key"
              tickLine={false}
              axisLine={false}
              ticks={MONTH_START_TICKS}
              tickFormatter={(key) => monthLabel(String(key), true)}
            />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
            <ChartTooltip
              content={
                <ChartTooltipContent labelFormatter={(label) => dayLabel(String(label))} />
              }
            />
            <Area
              type="linear"
              dataKey="count"
              stroke="var(--color-count)"
              fill="var(--color-count)"
              fillOpacity={0.25}
              dot={false}
              activeDot={{ r: 4 }}
            />
          </AreaChart>
        </ChartContainer>
      }
      table={
        <>
          {result.unknownCount > 0 ? (
            <p className="mb-3 text-sm text-muted-foreground">
              {fill(copy.dailyExcluded, {
                count: String(result.unknownCount),
                reasons: excludedReasons,
              })}
            </p>
          ) : null}
          {occupied.length === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.dailyEmpty}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{copy.tableDay}</TableHead>
                  <TableHead>{copy.tableCount}</TableHead>
                  <TableHead>{copy.tableShare}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {occupied.map((bucket) => (
                  <TableRow key={bucket.key}>
                    <TableCell>
                      <button
                        type="button"
                        className="underline-offset-4 hover:underline"
                        aria-label={dayLabel(bucket.key)}
                        onClick={() => selectDay(bucket.key)}
                      >
                        {dayLabel(bucket.key)}
                      </button>
                    </TableCell>
                    <TableCell>{bucket.count}</TableCell>
                    <TableCell>{formatShare(bucket.count, result.denominator)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {zeroDays > 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              {fill(copy.dailyZeroDays, { count: String(zeroDays) })}
            </p>
          ) : null}
        </>
      }
    />
  );
}
