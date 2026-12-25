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

function monthKey(key: string): string {
  return String(Number(key));
}

export function SeasonalSeries({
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

  function selectBucket(key: string) {
    go(
      applySelection(filters, {
        dimension: "month",
        value: monthKey(key),
      }),
    );
  }

  function monthLabel(key: string, short = false) {
    const months = short ? copy.monthsShort : copy.months;
    return months[monthKey(key) as keyof typeof months] ?? key;
  }

  const excludedReasons = result.excluded
    .map((group) =>
      fill(copy.seasonalityExcludedItem, {
        reason:
          copy.seasonalityReasons[
            group.reason as keyof typeof copy.seasonalityReasons
          ] ?? group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  return (
    <ChartCard
      title={copy.seasonalityTitle}
      coverageNote={fill(copy.seasonalityCoverage, {
        included: String(result.denominator),
        total: String(result.total),
      })}
      excludedCount={result.unknownCount}
      excludedLabel={
        result.unknownCount > 0
          ? fill(copy.seasonalityExcludedSummary, {
              count: String(result.unknownCount),
            })
          : undefined
      }
      excludedDetail={
        result.unknownCount > 0
          ? fill(copy.seasonalityExcluded, {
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
          <BarChart data={result.buckets} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="key"
              tickLine={false}
              axisLine={false}
              interval={0}
              tickFormatter={(key) => monthLabel(String(key), true)}
            />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(label) => monthLabel(String(label))}
                />
              }
            />
            <Bar
              dataKey="count"
              fill="var(--color-count)"
              radius={4}
              onClick={(entry) => {
                const payload = entry as { payload?: { key?: string }; key?: string };
                const key = payload.payload?.key ?? payload.key;
                if (key) selectBucket(key);
              }}
            >
              <LabelList dataKey="count" position="top" />
            </Bar>
          </BarChart>
        </ChartContainer>
      }
      table={
        <>
          {result.unknownCount > 0 ? (
            <p className="mb-3 text-sm text-muted-foreground">
              {fill(copy.seasonalityExcluded, {
                count: String(result.unknownCount),
                reasons: excludedReasons,
              })}
            </p>
          ) : null}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{copy.tableMonth}</TableHead>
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
                      onClick={() => selectBucket(bucket.key)}
                    >
                      {monthLabel(bucket.key)}
                    </button>
                  </TableCell>
                  <TableCell>{bucket.count}</TableCell>
                  <TableCell>{formatShare(bucket.count, result.denominator)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      }
    />
  );
}
