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
import {
  shareOfDenominator,
  type SeriesResult,
  type WitnessProfileCoverage,
} from "@/metrics/aggregate";

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function formatShare(count: number, denominator: number) {
  const value = shareOfDenominator(count, denominator);
  return `${Number.isInteger(value) ? String(value) : value.toFixed(1)}%`;
}

type ProfileCopy = ReturnType<typeof useI18n>["dictionary"]["metrics"];

function ProfileCard({
  title,
  tableItem,
  result,
  labelOf,
  coverageNote,
  copy,
  chartConfig,
}: {
  title: string;
  tableItem: string;
  result: SeriesResult;
  labelOf: (key: string) => string;
  coverageNote: string;
  copy: ProfileCopy;
  chartConfig: ChartConfig;
}) {
  const reasons = result.excluded
    .map((group) =>
      fill(copy.witnessProfileExcludedItem, {
        reason:
          copy.witnessProfileReasons[
            group.reason as keyof typeof copy.witnessProfileReasons
          ] ?? group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");
  const excludedSummary =
    result.unknownCount > 0
      ? fill(copy.witnessProfileExcludedSummary, {
          count: String(result.unknownCount),
        })
      : undefined;
  const excludedDetail =
    result.unknownCount > 0
      ? fill(copy.witnessProfileExcluded, {
          count: String(result.unknownCount),
          reasons,
        })
      : undefined;
  const rows = result.buckets.map((bucket) => ({
    ...bucket,
    label: labelOf(bucket.key),
  }));
  const empty = result.denominator === 0;

  return (
    <ChartCard
      title={title}
      coverageNote={coverageNote}
      excludedCount={result.unknownCount}
      excludedLabel={excludedSummary}
      excludedDetail={excludedDetail}
      chartLabel={copy.chartView}
      tableLabel={copy.tableView}
      viewToggleLabel={copy.viewToggle}
      chart={
        empty ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {copy.witnessProfileUnit}
            </p>
            <p className="text-sm text-muted-foreground">
              {copy.witnessProfileEmpty}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {copy.witnessProfileUnit}
            </p>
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
          <p className="mb-3 text-sm text-muted-foreground">
            {copy.witnessProfileUnit}
          </p>
          {result.unknownCount > 0 ? (
            <p className="mb-3 text-sm text-muted-foreground">{excludedDetail}</p>
          ) : null}
          {empty ? (
            <p className="text-sm text-muted-foreground">
              {copy.witnessProfileEmpty}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tableItem}</TableHead>
                  <TableHead>{copy.tableWitnesses}</TableHead>
                  <TableHead>{copy.tableShare}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.buckets.map((bucket) => (
                  <TableRow key={bucket.key}>
                    <TableCell>{labelOf(bucket.key)}</TableCell>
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

export function WitnessProfileReport({
  sex,
  age,
  occupation,
  coverage,
}: {
  sex: SeriesResult;
  age: SeriesResult;
  occupation: SeriesResult;
  coverage: WitnessProfileCoverage;
}) {
  const { dictionary } = useI18n();
  const copy = dictionary.metrics;
  const chartConfig = {
    count: {
      label: copy.tableWitnesses,
      color: "var(--chart-1)",
    },
  } satisfies ChartConfig;
  const coverageNote = fill(copy.witnessProfileCoverage, {
    witnesses: String(coverage.witnesses),
    cases: String(coverage.cases),
    total: String(coverage.total),
  });

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <ProfileCard
        title={copy.witnessSexTitle}
        tableItem={copy.tableWitnessSex}
        result={sex}
        labelOf={(key) =>
          copy.witnessSexBuckets[key as keyof typeof copy.witnessSexBuckets] ??
          key
        }
        coverageNote={coverageNote}
        copy={copy}
        chartConfig={chartConfig}
      />
      <ProfileCard
        title={copy.witnessAgeTitle}
        tableItem={copy.tableWitnessAge}
        result={age}
        labelOf={(key) =>
          copy.witnessAgeBuckets[key as keyof typeof copy.witnessAgeBuckets] ??
          key
        }
        coverageNote={coverageNote}
        copy={copy}
        chartConfig={chartConfig}
      />
      <ProfileCard
        title={copy.witnessOccupationTitle}
        tableItem={copy.tableWitnessOccupation}
        result={occupation}
        labelOf={(key) => key}
        coverageNote={coverageNote}
        copy={copy}
        chartConfig={chartConfig}
      />
    </div>
  );
}
