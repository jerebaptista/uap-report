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

export function ObjectsBeingsReport({
  objects,
  beings,
}: {
  objects: SeriesResult;
  beings: SeriesResult;
}) {
  const { dictionary } = useI18n();
  const copy = dictionary.metrics;
  const chartConfig = {
    count: {
      label: copy.tableCount,
      color: "var(--chart-1)",
    },
  } satisfies ChartConfig;

  function objectLabel(key: string) {
    return copy.objectCountBuckets[key as keyof typeof copy.objectCountBuckets] ?? key;
  }

  const objectReasons = objects.excluded
    .map((group) =>
      fill(copy.objectsExcludedItem, {
        reason:
          copy.objectsReasons[group.reason as keyof typeof copy.objectsReasons] ??
          group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  const beingsReasons = beings.excluded
    .map((group) =>
      fill(copy.beingsExcludedItem, {
        reason:
          copy.beingsReasons[group.reason as keyof typeof copy.beingsReasons] ??
          group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  const withBeings = beings.buckets.find((bucket) => bucket.key === "withBeings")
    ?.count ?? 0;
  const objectRows = objects.buckets.map((bucket) => ({
    ...bucket,
    label: objectLabel(bucket.key),
  }));
  const beingsRows = [
    {
      key: "withBeings",
      count: withBeings,
      label: copy.beingsWithBeings,
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <ChartCard
        title={copy.objectsTitle}
        coverageNote={fill(copy.objectsCoverage, {
          included: String(objects.denominator),
          total: String(objects.total),
        })}
        excludedCount={objects.unknownCount}
        excludedLabel={
          objects.unknownCount > 0
            ? fill(copy.objectsExcludedSummary, {
                count: String(objects.unknownCount),
              })
            : undefined
        }
        excludedDetail={
          objects.unknownCount > 0
            ? fill(copy.objectsExcluded, {
                count: String(objects.unknownCount),
                reasons: objectReasons,
              })
            : undefined
        }
        chartLabel={copy.chartView}
        tableLabel={copy.tableView}
        viewToggleLabel={copy.viewToggle}
        chart={
          objects.denominator === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.objectsEmpty}</p>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">{copy.objectsShareNote}</p>
              <ChartContainer
                config={chartConfig}
                className="aspect-auto w-full"
                style={{ height: 220 }}
              >
                <BarChart data={objectRows} layout="vertical" accessibilityLayer>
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
                    width={160}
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
            {objects.unknownCount > 0 ? (
              <p className="mb-3 text-sm text-muted-foreground">
                {fill(copy.objectsExcluded, {
                  count: String(objects.unknownCount),
                  reasons: objectReasons,
                })}
              </p>
            ) : null}
            {objects.denominator === 0 ? (
              <p className="text-sm text-muted-foreground">{copy.objectsEmpty}</p>
            ) : (
              <>
                <p className="mb-3 text-sm text-muted-foreground">
                  {copy.objectsShareNote}
                </p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{copy.tableObjects}</TableHead>
                      <TableHead>{copy.tableCount}</TableHead>
                      <TableHead>{copy.tableShare}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {objects.buckets.map((bucket) => (
                      <TableRow key={bucket.key}>
                        <TableCell>{objectLabel(bucket.key)}</TableCell>
                        <TableCell>{bucket.count}</TableCell>
                        <TableCell>
                          {formatShare(bucket.count, objects.denominator)}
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
        title={copy.beingsTitle}
        coverageNote={fill(copy.beingsCoverage, {
          included: String(beings.denominator),
          total: String(beings.total),
        })}
        excludedCount={beings.unknownCount}
        excludedLabel={
          beings.unknownCount > 0
            ? fill(copy.beingsExcludedSummary, {
                count: String(beings.unknownCount),
              })
            : undefined
        }
        excludedDetail={
          beings.unknownCount > 0
            ? fill(copy.beingsExcluded, {
                count: String(beings.unknownCount),
                reasons: beingsReasons,
              })
            : undefined
        }
        chartLabel={copy.chartView}
        tableLabel={copy.tableView}
        viewToggleLabel={copy.viewToggle}
        chart={
          <div className="flex flex-col gap-3">
            <p className="font-heading text-4xl font-semibold tracking-tight">
              {fill(copy.beingsProportion, {
                count: String(withBeings),
                total: String(beings.total),
              })}
            </p>
            <p className="text-sm text-muted-foreground">
              {copy.beingsProportionNote}
            </p>
            {withBeings === 0 ? (
              <p className="text-sm text-muted-foreground">{copy.beingsEmpty}</p>
            ) : (
              <ChartContainer
                config={chartConfig}
                className="aspect-auto w-full"
                style={{ height: 160 }}
              >
                <BarChart data={beingsRows} layout="vertical" accessibilityLayer>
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
            )}
          </div>
        }
        table={
          <>
            {beings.unknownCount > 0 ? (
              <p className="mb-3 text-sm text-muted-foreground">
                {fill(copy.beingsExcluded, {
                  count: String(beings.unknownCount),
                  reasons: beingsReasons,
                })}
              </p>
            ) : null}
            <p className="mb-3 text-sm text-muted-foreground">
              {fill(copy.beingsProportion, {
                count: String(withBeings),
                total: String(beings.total),
              })}
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{copy.tableBeings}</TableHead>
                  <TableHead>{copy.tableCount}</TableHead>
                  <TableHead>{copy.tableShare}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>{copy.beingsWithBeings}</TableCell>
                  <TableCell>{withBeings}</TableCell>
                  <TableCell>{formatShare(withBeings, beings.total)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </>
        }
      />
    </div>
  );
}
