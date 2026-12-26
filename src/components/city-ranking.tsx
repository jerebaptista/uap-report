"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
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
import { shareOfDenominator } from "@/metrics/aggregate";
import {
  CITY_RANKING_TOP,
  topCityRanking,
  type CityRankingBucket,
  type CityRankingResult,
} from "@/metrics/city-ranking";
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

export function CityRanking({
  result,
  filters,
  view,
}: {
  result: CityRankingResult;
  filters: FilterState;
  view: ViewState;
}) {
  const router = useRouter();
  const { dictionary } = useI18n();
  const copy = dictionary.metrics;
  const [showAll, setShowAll] = useState(false);
  const visible = topCityRanking(result.buckets, showAll);
  const chartConfig = {
    count: {
      label: copy.tableCount,
      color: "var(--chart-1)",
    },
  } satisfies ChartConfig;

  function go(nextFilters: FilterState) {
    router.replace(metricsHref(nextFilters, view), { scroll: false });
  }

  function selectCity(bucket: CityRankingBucket) {
    go(applySelection(filters, { dimension: "city", value: bucket.filterValue }));
  }

  function cityLabel(bucket: CityRankingBucket) {
    const city = bucket.municipality ?? bucket.key;
    if (bucket.uf !== null) {
      return fill(copy.cityRankingPlace, { city, uf: bucket.uf });
    }
    return fill(copy.cityRankingAbroad, { city, country: bucket.countryCode });
  }

  const excludedReasons = result.excluded
    .map((group) =>
      fill(copy.cityRankingExcludedItem, {
        reason:
          copy.cityRankingReasons[
            group.reason as keyof typeof copy.cityRankingReasons
          ] ?? group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  const rows = visible.map((bucket) => ({
    ...bucket,
    label: cityLabel(bucket),
  }));

  return (
    <ChartCard
      title={copy.cityRankingTitle}
      coverageNote={fill(copy.cityRankingCoverage, {
        included: String(result.denominator),
        total: String(result.total),
      })}
      excludedCount={result.unknownCount}
      excludedLabel={
        result.unknownCount > 0
          ? fill(copy.cityRankingExcludedSummary, {
              count: String(result.unknownCount),
            })
          : undefined
      }
      excludedDetail={
        result.unknownCount > 0
          ? fill(copy.cityRankingExcluded, {
              count: String(result.unknownCount),
              reasons: excludedReasons,
            })
          : undefined
      }
      chartLabel={copy.chartView}
      tableLabel={copy.tableView}
      viewToggleLabel={copy.viewToggle}
      controls={
        result.buckets.length > CITY_RANKING_TOP ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-pressed={showAll}
            onClick={() => setShowAll((current) => !current)}
          >
            {showAll ? copy.cityRankingShowTop : copy.cityRankingShowAll}
          </Button>
        ) : null
      }
      chart={
        result.buckets.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy.cityRankingEmpty}</p>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto w-full"
            style={{ height: Math.max(240, rows.length * 36) }}
          >
            <BarChart data={rows} layout="vertical" accessibilityLayer>
              <CartesianGrid horizontal={false} />
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
              <YAxis
                type="category"
                dataKey="label"
                tickLine={false}
                axisLine={false}
                width={148}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey="count"
                fill="var(--color-count)"
                radius={4}
                onClick={(entry) => {
                  const payload = entry as {
                    payload?: CityRankingBucket;
                    filterValue?: string;
                  };
                  const bucket = payload.payload;
                  if (bucket) selectCity(bucket);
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
              {fill(copy.cityRankingExcluded, {
                count: String(result.unknownCount),
                reasons: excludedReasons,
              })}
            </p>
          ) : null}
          {result.buckets.length === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.cityRankingEmpty}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{copy.tableCity}</TableHead>
                  <TableHead>{copy.tableUf}</TableHead>
                  <TableHead>{copy.tableCount}</TableHead>
                  <TableHead>{copy.tableShare}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((bucket) => (
                  <TableRow key={bucket.key}>
                    <TableCell>
                      <button
                        type="button"
                        className="underline-offset-4 hover:underline"
                        aria-label={fill(copy.cityRankingCityLabel, {
                          city: cityLabel(bucket),
                          count: String(bucket.count),
                        })}
                        onClick={() => selectCity(bucket)}
                      >
                        {cityLabel(bucket)}
                      </button>
                    </TableCell>
                    <TableCell>{bucket.uf ?? bucket.countryCode}</TableCell>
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
