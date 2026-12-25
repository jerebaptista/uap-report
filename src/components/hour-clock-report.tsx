"use client";

import { useRouter } from "next/navigation";
import type { KeyboardEvent } from "react";

import { ChartCard } from "@/components/chart-card";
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

function hourLabel(hour: number) {
  return `${String(hour).padStart(2, "0")}h`;
}

function polarPoint(cx: number, cy: number, radius: number, angleDeg: number) {
  const radians = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(radians),
    y: cy + radius * Math.sin(radians),
  };
}

function sectorPath(
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number,
) {
  const startOuter = polarPoint(cx, cy, outerRadius, startAngle);
  const endOuter = polarPoint(cx, cy, outerRadius, endAngle);
  const startInner = polarPoint(cx, cy, innerRadius, endAngle);
  const endInner = polarPoint(cx, cy, innerRadius, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${startOuter.x} ${startOuter.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${endOuter.x} ${endOuter.y}`,
    `L ${startInner.x} ${startInner.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${endInner.x} ${endInner.y}`,
    "Z",
  ].join(" ");
}

function HourClock({
  buckets,
  selectedHours,
  clockLabel,
  hourAriaLabel,
  onSelect,
}: {
  buckets: SeriesResult["buckets"];
  selectedHours: readonly number[];
  clockLabel: string;
  hourAriaLabel: (hour: number, count: number) => string;
  onSelect: (hour: number) => void;
}) {
  const size = 320;
  const cx = size / 2;
  const cy = size / 2;
  const outerRadius = 132;
  const innerRadius = 36;
  const maxCount = Math.max(...buckets.map((bucket) => bucket.count), 1);
  const labelHours = new Set(
    buckets.filter((bucket) => bucket.count > 0).map((bucket) => Number(bucket.key)),
  );
  for (const marker of [0, 6, 12, 18]) labelHours.add(marker);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={clockLabel}
      className="mx-auto h-auto w-full max-w-sm text-foreground"
    >
      <circle
        cx={cx}
        cy={cy}
        r={outerRadius}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.15}
        strokeWidth={1}
      />
      <circle
        cx={cx}
        cy={cy}
        r={innerRadius}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.15}
        strokeWidth={1}
      />
      {buckets.map((bucket) => {
        const hour = Number(bucket.key);
        const startAngle = hour * 15;
        const endAngle = (hour + 1) * 15;
        const selected = selectedHours.includes(hour);
        const hasCases = bucket.count > 0;
        const radius = hasCases
          ? innerRadius + ((outerRadius - innerRadius) * bucket.count) / maxCount
          : innerRadius + 8;
        const mid = polarPoint(cx, cy, (innerRadius + radius) / 2, startAngle + 7.5);

        function onKeyDown(event: KeyboardEvent<SVGPathElement>) {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelect(hour);
          }
        }

        return (
          <g key={bucket.key}>
            <path
              d={sectorPath(cx, cy, innerRadius, radius, startAngle, endAngle)}
              fill={hasCases ? "var(--chart-1)" : "currentColor"}
              fillOpacity={hasCases ? (selected ? 1 : 0.75) : 0.06}
              stroke={selected ? "var(--ring)" : "transparent"}
              strokeWidth={selected ? 2 : 0}
              role="button"
              tabIndex={0}
              aria-label={hourAriaLabel(hour, bucket.count)}
              aria-pressed={selected}
              className="cursor-pointer outline-none focus-visible:stroke-[var(--ring)] focus-visible:stroke-2"
              onClick={() => onSelect(hour)}
              onKeyDown={onKeyDown}
            />
            {labelHours.has(hour) ? (
              <text
                x={polarPoint(cx, cy, outerRadius + 14, startAngle + 7.5).x}
                y={polarPoint(cx, cy, outerRadius + 14, startAngle + 7.5).y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-muted-foreground text-[10px]"
                aria-hidden="true"
              >
                {hourLabel(hour)}
              </text>
            ) : null}
            {hasCases ? (
              <text
                x={mid.x}
                y={mid.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-primary-foreground text-[11px] font-medium"
                aria-hidden="true"
              >
                {bucket.count}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

export function HourClockReport({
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

  function go(nextFilters: FilterState) {
    router.replace(metricsHref(nextFilters, view), { scroll: false });
  }

  function selectHour(hour: number) {
    go(applySelection(filters, { dimension: "hour", value: String(hour) }));
  }

  const excludedReasons = result.excluded
    .map((group) =>
      fill(copy.hourExcludedItem, {
        reason:
          copy.hourReasons[group.reason as keyof typeof copy.hourReasons] ??
          group.reason,
        count: String(group.count),
      }),
    )
    .join(", ");

  return (
    <ChartCard
      title={copy.hourTitle}
      coverageNote={fill(copy.hourCoverage, {
        included: String(result.denominator),
        total: String(result.total),
      })}
      excludedCount={result.unknownCount}
      excludedLabel={
        result.unknownCount > 0
          ? fill(copy.hourExcludedSummary, {
              count: String(result.unknownCount),
            })
          : undefined
      }
      excludedDetail={
        result.unknownCount > 0
          ? fill(copy.hourExcluded, {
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
          <p className="text-sm text-muted-foreground">{copy.hourEmpty}</p>
        ) : (
          <HourClock
            buckets={result.buckets}
            selectedHours={filters.hour}
            clockLabel={copy.hourClockLabel}
            hourAriaLabel={(hour, count) =>
              fill(copy.hourBarLabel, {
                hour: hourLabel(hour),
                count: String(count),
              })
            }
            onSelect={selectHour}
          />
        )
      }
      table={
        <>
          {result.unknownCount > 0 ? (
            <p className="mb-3 text-sm text-muted-foreground">
              {fill(copy.hourExcluded, {
                count: String(result.unknownCount),
                reasons: excludedReasons,
              })}
            </p>
          ) : null}
          {result.denominator === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.hourEmpty}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{copy.tableHour}</TableHead>
                  <TableHead>{copy.tableCount}</TableHead>
                  <TableHead>{copy.tableShare}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.buckets.map((bucket) => {
                  const hour = Number(bucket.key);
                  return (
                    <TableRow key={bucket.key}>
                      <TableCell>
                        <button
                          type="button"
                          className="underline-offset-4 hover:underline"
                          aria-label={fill(copy.hourBarLabel, {
                            hour: hourLabel(hour),
                            count: String(bucket.count),
                          })}
                          onClick={() => selectHour(hour)}
                        >
                          {hourLabel(hour)}
                        </button>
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
          )}
        </>
      }
    />
  );
}
