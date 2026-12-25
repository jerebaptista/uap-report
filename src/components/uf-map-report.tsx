"use client";

import { useRouter } from "next/navigation";

import { ChartCard } from "@/components/chart-card";
import { UfMapCanvas } from "@/components/uf-map-canvas";
import { Button } from "@/components/ui/button";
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
import type { MetricsCase } from "@/domain";
import { useI18n } from "@/i18n/provider";
import { shareOfDenominator } from "@/metrics/aggregate";
import { applySelection } from "@/metrics/filter";
import { caseWikiHref, ufMapResult } from "@/metrics/geo";
import { BRAZIL_REGIONS, regionForUf } from "@/metrics/regions";
import {
  metricsHref,
  type FilterState,
  type GeoView,
  type ViewState,
} from "@/metrics/url";

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function formatShare(count: number, denominator: number) {
  const value = shareOfDenominator(count, denominator);
  return `${Number.isInteger(value) ? String(value) : value.toFixed(1)}%`;
}

export function UfMapReport({
  cases,
  filters,
  view,
}: {
  cases: MetricsCase[];
  filters: FilterState;
  view: ViewState;
}) {
  const router = useRouter();
  const { dictionary } = useI18n();
  const copy = dictionary.metrics;
  const result = ufMapResult(cases);
  const geo: GeoView = view.geo === "pins" ? "pins" : "uf";
  const excludedCount = geo === "pins" ? result.pinUnknownCount : result.unknownCount;
  const included = geo === "pins" ? result.pins.length : result.denominator;

  function go(nextFilters: FilterState, nextView: ViewState = view) {
    router.replace(metricsHref(nextFilters, nextView), { scroll: false });
  }

  function selectUf(uf: string) {
    go(applySelection(filters, { dimension: "uf", value: uf }));
  }

  function selectRegion(region: string) {
    go(applySelection(filters, { dimension: "region", value: region }));
  }

  function openCase(slug: string) {
    router.push(caseWikiHref(slug));
  }

  const excludedReasons = result.excluded
    .map((group) =>
      fill(copy.mapExcludedItem, {
        reason: copy.mapReasons[group.reason as keyof typeof copy.mapReasons] ?? group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  return (
    <ChartCard
      title={copy.mapTitle}
      coverageNote={fill(geo === "pins" ? copy.mapPinCoverage : copy.mapCoverage, {
        included: String(included),
        total: String(result.total),
      })}
      excludedCount={excludedCount}
      excludedLabel={
        excludedCount > 0
          ? fill(copy.mapExcludedSummary, { count: String(excludedCount) })
          : undefined
      }
      excludedDetail={
        result.excluded.length > 0
          ? fill(copy.mapExcluded, {
              count: String(excludedCount),
              reasons: excludedReasons,
            })
          : undefined
      }
      chartLabel={copy.chartView}
      tableLabel={copy.tableView}
      viewToggleLabel={copy.viewToggle}
      controls={
        <ToggleGroup
          type="single"
          value={geo}
          onValueChange={(value) => {
            if (value === "uf" || value === "pins") go(filters, { ...view, geo: value });
          }}
          variant="outline"
          size="sm"
          spacing={0}
          aria-label={copy.mapGeoToggle}
        >
          <ToggleGroupItem value="uf">{copy.geo.uf}</ToggleGroupItem>
          <ToggleGroupItem value="pins">{copy.geo.pins}</ToggleGroupItem>
        </ToggleGroup>
      }
      chart={
        <div className="flex flex-col gap-3">
          <UfMapCanvas
            buckets={result.buckets}
            pins={result.pins}
            geo={geo}
            selectedUfs={filters.uf}
            onSelectUf={selectUf}
            onOpenCase={openCase}
          />
          <div className="flex flex-wrap gap-2" role="group" aria-label={copy.region}>
            {Object.keys(BRAZIL_REGIONS).map((region) => (
              <Button
                key={region}
                type="button"
                size="sm"
                variant={filters.region.includes(region) ? "secondary" : "outline"}
                aria-pressed={filters.region.includes(region)}
                aria-label={fill(copy.mapRegionLabel, {
                  region: copy.regions[region as keyof typeof copy.regions] ?? region,
                })}
                onClick={() => selectRegion(region)}
              >
                {copy.regions[region as keyof typeof copy.regions] ?? region}
              </Button>
            ))}
          </div>
          {result.excluded.length > 0 ? (
            <ul className="flex flex-wrap gap-2" aria-label={copy.mapBucketsLabel}>
              {result.excluded.map((group) => (
                <li key={group.reason} className="text-sm text-muted-foreground">
                  {fill(copy.mapExcludedItem, {
                    reason:
                      copy.mapReasons[group.reason as keyof typeof copy.mapReasons] ??
                      group.reason,
                    count: String(group.count),
                  })}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      }
      table={
        <>
          {result.excluded.length > 0 ? (
            <p className="mb-3 text-sm text-muted-foreground">
              {fill(copy.mapExcluded, {
                count: String(excludedCount),
                reasons: excludedReasons,
              })}
            </p>
          ) : null}
          {result.denominator === 0 && geo === "uf" ? (
            <p className="text-sm text-muted-foreground">{copy.mapEmpty}</p>
          ) : null}
          {result.pins.length === 0 && geo === "pins" ? (
            <p className="text-sm text-muted-foreground">{copy.mapPinEmpty}</p>
          ) : null}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{copy.tableUf}</TableHead>
                <TableHead>{copy.tableRegion}</TableHead>
                <TableHead>{copy.tableCount}</TableHead>
                <TableHead>{copy.tableShare}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.buckets.map((bucket) => {
                const region = regionForUf(bucket.key);
                return (
                  <TableRow key={bucket.key}>
                    <TableCell>
                      <button
                        type="button"
                        className="underline-offset-4 hover:underline"
                        aria-label={fill(copy.mapUfLabel, {
                          uf: bucket.key,
                          count: String(bucket.count),
                        })}
                        onClick={() => selectUf(bucket.key)}
                      >
                        {bucket.key}
                      </button>
                    </TableCell>
                    <TableCell>
                      {region ? (
                        <button
                          type="button"
                          className="underline-offset-4 hover:underline"
                          onClick={() => selectRegion(region)}
                        >
                          {copy.regions[region]}
                        </button>
                      ) : null}
                    </TableCell>
                    <TableCell>{bucket.count}</TableCell>
                    <TableCell>
                      {formatShare(bucket.count, result.denominator)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </>
      }
    />
  );
}
