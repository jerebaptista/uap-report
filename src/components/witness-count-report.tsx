"use client";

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

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function formatShare(count: number, denominator: number) {
  const value = shareOfDenominator(count, denominator);
  return `${Number.isInteger(value) ? String(value) : value.toFixed(1)}%`;
}

export function WitnessCountReport({ result }: { result: SeriesResult }) {
  const { dictionary } = useI18n();
  const copy = dictionary.metrics;
  const chartConfig = {
    count: {
      label: copy.tableCount,
      color: "var(--chart-1)",
    },
  } satisfies ChartConfig;

  function witnessLabel(key: string) {
    return (
      copy.witnessCountBuckets[key as keyof typeof copy.witnessCountBuckets] ??
      key
    );
  }

  const reasons = result.excluded
    .map((group) =>
      fill(copy.witnessesExcludedItem, {
        reason:
          copy.witnessesReasons[group.reason as keyof typeof copy.witnessesReasons] ??
          group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  const rows = result.buckets.map((bucket) => ({
    ...bucket,
    label: witnessLabel(bucket.key),
  }));

  return (
    <ChartCard
      title={copy.witnessesTitle}
      coverageNote={fill(copy.witnessesCoverage, {
        included: String(result.denominator),
        total: String(result.total),
      })}
      excludedCount={result.unknownCount}
      excludedLabel={
        result.unknownCount > 0
          ? fill(copy.witnessesExcludedSummary, {
              count: String(result.unknownCount),
            })
          : undefined
      }
      excludedDetail={
        result.unknownCount > 0
          ? fill(copy.witnessesExcluded, {
              count: String(result.unknownCount),
              reasons,
            })
          : undefined
      }
      chartLabel={copy.chartView}
      tableLabel={copy.tableView}
      viewToggleLabel={copy.viewToggle}
      chart={
        result.denominator === 0 ? (
          <p className="text-sm text-muted-foreground">{copy.witnessesEmpty}</p>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{copy.witnessesShareNote}</p>
            <ChartContainer
              config={chartConfig}
              className="aspect-auto w-full"
              style={{ height: 220 }}
            >
              <BarChart data={rows} layout="vertical" accessibilityLayer>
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
                  width={180}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="count" fill="var(--color-count)" radius={4}>
                  <LabelList dataKey="count" position="right" />
                </Bar>
              </BarChart>
            </ChartContainer>
          </div>
        )
      }
      table={
        <>
          {result.unknownCount > 0 ? (
            <p className="mb-3 text-sm text-muted-foreground">
              {fill(copy.witnessesExcluded, {
                count: String(result.unknownCount),
                reasons,
              })}
            </p>
          ) : null}
          {result.denominator === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.witnessesEmpty}</p>
          ) : (
            <>
              <p className="mb-3 text-sm text-muted-foreground">
                {copy.witnessesShareNote}
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{copy.tableWitnesses}</TableHead>
                    <TableHead>{copy.tableCount}</TableHead>
                    <TableHead>{copy.tableShare}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.buckets.map((bucket) => (
                    <TableRow key={bucket.key}>
                      <TableCell>{witnessLabel(bucket.key)}</TableCell>
                      <TableCell>{bucket.count}</TableCell>
                      <TableCell>
                        {formatShare(bucket.count, result.denominator)}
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
  );
}
