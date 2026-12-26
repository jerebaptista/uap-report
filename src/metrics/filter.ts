import type { MetricsCase } from "@/domain";

import { normalizePlaceName } from "@/geo/normalize";

import { matchesCity, matchesQuery } from "./place";
import { canonicalRegion, caseUf, normalizeUf, regionForUf } from "./regions";
import { EMPTY_FILTERS, type FilterState } from "./url";

export const FILTER_DIMENSIONS = [
  "q",
  "decade",
  "year",
  "month",
  "ym",
  "md",
  "uf",
  "region",
  "city",
  "hynek",
  "vallee",
  "period",
  "hour",
  "effect",
  "environment",
] as const;

export type FilterDimension = (typeof FILTER_DIMENSIONS)[number];

export const ORIGIN_DIMENSIONS = {
  yearSeries: ["year", "ym"] as const,
  decadeSeries: ["decade"] as const,
  monthSeries: ["month", "ym", "md"] as const,
  daySeries: ["md"] as const,
  yearMonthMatrix: ["year", "month", "ym", "md"] as const,
  ufSeries: ["uf", "region"] as const,
  citySeries: ["city"] as const,
  hynekSeries: ["hynek"] as const,
  hynekMatrix: ["hynek", "vallee"] as const,
  effectSeries: ["effect"] as const,
  effectMatrix: ["effect", "hynek"] as const,
  environmentSeries: ["environment"] as const,
  environmentMatrix: ["environment", "hynek"] as const,
  documentaryBacking: ["decade"] as const,
  periodSeries: ["period"] as const,
  hourSeries: ["hour"] as const,
} as const;

export type FilterSelection = {
  dimension: FilterDimension;
  value: string;
};

const NUMERIC_DIMENSIONS = new Set<FilterDimension>(["decade", "year", "month", "hour"]);

function decadeOf(year: number): number {
  return Math.floor(year / 10) * 10;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function yearMonthOf(record: MetricsCase): string | null {
  if (record.occurredMonth === null) return null;
  if (
    record.datePrecision === "YEAR" ||
    record.datePrecision === "DECADE" ||
    record.datePrecision === "APPROXIMATE"
  ) {
    return null;
  }
  return `${record.occurredYear}-${pad(record.occurredMonth)}`;
}

function monthDayOf(record: MetricsCase): string | null {
  if (record.datePrecision !== "EXACT") return null;
  if (record.occurredMonth === null || record.occurredDay === null) return null;
  return `${pad(record.occurredMonth)}-${pad(record.occurredDay)}`;
}

function matchesAny<T>(selected: readonly T[], value: T | null): boolean {
  if (selected.length === 0) return true;
  return value !== null && selected.includes(value);
}

function matchesDimension(
  record: MetricsCase,
  filters: FilterState,
  dimension: FilterDimension,
): boolean {
  switch (dimension) {
    case "q":
      return matchesQuery(record, filters.q);
    case "decade":
      return matchesAny(filters.decade, decadeOf(record.occurredYear));
    case "year":
      if (filters.year.length === 0) return true;
      return filters.year.includes(record.occurredYear);
    case "month":
      if (filters.month.length === 0) return true;
      if (record.occurredMonth === null) return false;
      if (
        record.datePrecision === "YEAR" ||
        record.datePrecision === "DECADE" ||
        record.datePrecision === "APPROXIMATE"
      ) {
        return false;
      }
      return filters.month.includes(record.occurredMonth);
    case "ym":
      return matchesAny(filters.ym, yearMonthOf(record));
    case "md":
      return matchesAny(filters.md, monthDayOf(record));
    case "uf": {
      if (filters.uf.length === 0) return true;
      const uf = caseUf(record);
      return uf !== null && filters.uf.includes(uf);
    }
    case "region": {
      if (filters.region.length === 0) return true;
      const uf = caseUf(record);
      if (uf === null) return false;
      const region = regionForUf(uf);
      return (
        region !== null &&
        filters.region.some((value) => canonicalRegion(value) === region)
      );
    }
    case "city":
      if (filters.city.length === 0) return true;
      return filters.city.some((city) => matchesCity(record, city));
    case "hynek":
      return matchesAny(filters.hynek, record.hynekScale);
    case "vallee":
      return matchesAny(filters.vallee, record.valleeClassification);
    case "period":
      if (filters.period.length === 0) return true;
      return filters.period.includes(record.dayPeriod);
    case "hour":
      return matchesAny(filters.hour, record.timeOfDayHour);
    case "effect":
      if (filters.effect.length === 0) return true;
      return record.physicalEffects.some((effect) => filters.effect.includes(effect));
    case "environment":
      if (filters.environment.length === 0) return true;
      return record.environmentTags.some((tag) => filters.environment.includes(tag));
  }
}

export function applyMetricsFilters(
  cases: readonly MetricsCase[],
  filters: FilterState,
  options: { ignoreDimension?: readonly FilterDimension[] } = {},
): MetricsCase[] {
  const ignore = new Set(options.ignoreDimension ?? []);
  return cases.filter((record) =>
    FILTER_DIMENSIONS.every(
      (dimension) => ignore.has(dimension) || matchesDimension(record, filters, dimension),
    ),
  );
}

function toggleValue(values: readonly string[], value: string): string[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function sameCity(left: string, right: string): boolean {
  return normalizePlaceName(left) === normalizePlaceName(right);
}

function toggleCity(values: readonly string[], value: string): string[] {
  return values.some((item) => sameCity(item, value))
    ? values.filter((item) => !sameCity(item, value))
    : [...values, value];
}

function toggleNumber(values: readonly number[], value: number): number[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

export function applySelection(filters: FilterState, selection: FilterSelection): FilterState {
  const { dimension, value } = selection;
  switch (dimension) {
    case "q":
      return { ...filters, q: filters.q === value ? "" : value };
    case "decade":
      return { ...filters, decade: toggleNumber(filters.decade, Math.floor(Number(value) / 10) * 10) };
    case "year":
      return { ...filters, year: toggleNumber(filters.year, Number(value)) };
    case "month":
      return { ...filters, month: toggleNumber(filters.month, Number(value)) };
    case "ym":
      return { ...filters, ym: toggleValue(filters.ym, value) };
    case "md":
      return { ...filters, md: toggleValue(filters.md, value) };
    case "uf":
      return { ...filters, uf: toggleValue(filters.uf, normalizeUf(value) ?? value.toUpperCase()) };
    case "region":
      return { ...filters, region: toggleValue(filters.region, canonicalRegion(value) ?? value) };
    case "city":
      return { ...filters, city: toggleCity(filters.city, value) };
    case "hynek":
      return { ...filters, hynek: toggleValue(filters.hynek, value) };
    case "vallee":
      return { ...filters, vallee: toggleValue(filters.vallee, value) };
    case "period":
      return { ...filters, period: toggleValue(filters.period, value) };
    case "hour":
      return { ...filters, hour: toggleNumber(filters.hour, Number(value)) };
    case "effect":
      return { ...filters, effect: toggleValue(filters.effect, value) };
    case "environment":
      return { ...filters, environment: toggleValue(filters.environment, value) };
  }
}

export function removeFilterValue(
  filters: FilterState,
  dimension: FilterDimension,
  value: string,
): FilterState {
  if (dimension === "q") return { ...filters, q: "" };
  if (dimension === "city") {
    return {
      ...filters,
      city: filters.city.filter((item) => !sameCity(item, value)),
    };
  }
  const current = filters[dimension];
  if (NUMERIC_DIMENSIONS.has(dimension)) {
    const numeric = Number(value);
    return {
      ...filters,
      [dimension]: (current as number[]).filter((item) => item !== numeric),
    };
  }
  return {
    ...filters,
    [dimension]: (current as string[]).filter((item) => item !== value),
  };
}

export function clearFilters(): FilterState {
  return { ...EMPTY_FILTERS };
}
