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
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import { useI18n } from "@/i18n/provider";
import { shareOfDenominator, type HistoryGrain, type SeriesResult } from "@/metrics/aggregate";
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

export function HistoricalSeries({
  grain,
  result,
  filters,
  view,
}: {
  grain: HistoryGrain;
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

  function go(nextFilters: FilterState, nextView: ViewState = view) {
    router.replace(metricsHref(nextFilters, nextView), { scroll: false });
  }

  function selectBucket(key: string) {
    go(
      applySelection(filters, {
        dimension: grain === "decade" ? "decade" : "year",
        value: key,
      }),
    );
  }

  return (
    <ChartCard
      title={copy.historyTitle}
      coverageNote={fill(copy.historyCoverage, {
        included: String(result.denominator),
        total: String(result.total),
      })}
      excludedCount={result.unknownCount}
      excludedLabel={
        result.unknownCount > 0
          ? fill(copy.historyExcluded, { count: String(result.unknownCount) })
          : undefined
      }
      chartLabel={copy.chartView}
      tableLabel={copy.tableView}
      viewToggleLabel={copy.viewToggle}
      controls={
        <ToggleGroup
          type="single"
          value={
            view.series === "year" || view.series === "decade" ? view.series : ""
          }
          onValueChange={(value) => {
            if (value === "year" || value === "decade") {
              go(filters, { ...view, series: value });
            }
          }}
          variant="outline"
          size="sm"
          spacing={0}
          aria-label={copy.historySeriesToggle}
        >
          <ToggleGroupItem value="year">{copy.series.year}</ToggleGroupItem>
          <ToggleGroupItem value="decade">{copy.series.decade}</ToggleGroupItem>
        </ToggleGroup>
      }
      chart={
        <ChartContainer config={chartConfig} className="aspect-[2/1] w-full">
          <BarChart data={result.buckets} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="key" tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
            <ChartTooltip content={<ChartTooltipContent />} />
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
                    onClick={() => selectBucket(bucket.key)}
                  >
                    {bucket.key}
                  </button>
                </TableCell>
                <TableCell>{bucket.count}</TableCell>
                <TableCell>{formatShare(bucket.count, result.denominator)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      }
    />
  );
}
