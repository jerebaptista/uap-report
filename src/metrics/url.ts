import {
  dayPeriodSchema,
  environmentTagSchema,
  hynekScaleSchema,
  physicalEffectSchema,
  valleeClassificationSchema,
} from "@/domain";

import { canonicalRegion, isBrazilRegion, normalizeUf, ufFromIbge } from "./regions";

export const SERIES_VIEWS = ["year", "decade", "month", "day"] as const;
export const GEO_VIEWS = ["uf", "pins"] as const;
export const HYNEK_VIEWS = ["scale", "matrix"] as const;
export const METRICS_PATH = "/analytics";

export type SeriesView = (typeof SERIES_VIEWS)[number];
export type GeoView = (typeof GEO_VIEWS)[number];
export type HynekView = (typeof HYNEK_VIEWS)[number];

export type FilterState = {
  q: string;
  decade: number[];
  year: number[];
  month: number[];
  ym: string[];
  md: string[];
  uf: string[];
  region: string[];
  city: string[];
  hynek: string[];
  vallee: string[];
  period: string[];
  hour: number[];
  effect: string[];
  environment: string[];
};

export type ViewState = {
  series: SeriesView;
  geo: GeoView;
  hynekView: HynekView;
};

export type RejectedParam = {
  key: string;
  value: string;
};

export type MetricsSearch = {
  filters: FilterState;
  view: ViewState;
  rejected: RejectedParam[];
};

export const EMPTY_FILTERS: FilterState = {
  q: "",
  decade: [],
  year: [],
  month: [],
  ym: [],
  md: [],
  uf: [],
  region: [],
  city: [],
  hynek: [],
  vallee: [],
  period: [],
  hour: [],
  effect: [],
  environment: [],
};

export const EMPTY_VIEW: ViewState = {
  series: "year",
  geo: "uf",
  hynekView: "scale",
};

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export type SearchInput =
  | string
  | URLSearchParams
  | Record<string, string | string[] | undefined>;

export function toSearchParams(input: SearchInput): URLSearchParams {
  if (typeof input === "string") {
    return new URLSearchParams(input.startsWith("?") ? input.slice(1) : input);
  }
  if (input instanceof URLSearchParams) return input;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      params.append(key, item);
    }
  }
  return params;
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function readAll(params: URLSearchParams, key: string): string[] {
  return params
    .getAll(key)
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter((value) => value !== "");
}

function parseYears(values: string[], key: string, rejected: RejectedParam[]): number[] {
  const years: number[] = [];
  for (const value of values) {
    if (!/^\d{1,4}$/.test(value)) {
      rejected.push({ key, value });
      continue;
    }
    const year = Number(value);
    if (year < 1 || year > 9999) {
      rejected.push({ key, value });
      continue;
    }
    years.push(year);
  }
  return unique(years);
}

function parseDecades(values: string[], rejected: RejectedParam[]): number[] {
  return unique(
    parseYears(values, "decade", rejected).map((year) => Math.floor(year / 10) * 10),
  );
}

function parseMonths(values: string[], rejected: RejectedParam[]): number[] {
  const months: number[] = [];
  for (const value of values) {
    if (!/^\d{1,2}$/.test(value)) {
      rejected.push({ key: "month", value });
      continue;
    }
    const month = Number(value);
    if (month < 1 || month > 12) {
      rejected.push({ key: "month", value });
      continue;
    }
    months.push(month);
  }
  return unique(months);
}

function parseHours(values: string[], rejected: RejectedParam[]): number[] {
  const hours: number[] = [];
  for (const value of values) {
    if (!/^\d{1,2}$/.test(value)) {
      rejected.push({ key: "hour", value });
      continue;
    }
    const hour = Number(value);
    if (hour < 0 || hour > 23) {
      rejected.push({ key: "hour", value });
      continue;
    }
    hours.push(hour);
  }
  return unique(hours);
}

function isYearMonth(value: string): boolean {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12;
}

export function isMonthDay(value: string): boolean {
  const match = /^(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const month = Number(match[1]);
  const day = Number(match[2]);
  if (month < 1 || month > 12) return false;
  return day >= 1 && day <= DAYS_IN_MONTH[month - 1];
}

function parsePattern(
  values: string[],
  key: string,
  valid: (value: string) => boolean,
  rejected: RejectedParam[],
): string[] {
  const kept: string[] = [];
  for (const value of values) {
    if (!valid(value)) {
      rejected.push({ key, value });
      continue;
    }
    kept.push(value);
  }
  return unique(kept);
}

function parseEnum(
  values: string[],
  key: string,
  allowed: readonly string[],
  rejected: RejectedParam[],
): string[] {
  const set = new Set(allowed);
  const kept: string[] = [];
  for (const value of values) {
    const normalized = value.toUpperCase();
    if (!set.has(normalized)) {
      rejected.push({ key, value });
      continue;
    }
    kept.push(normalized);
  }
  return unique(kept);
}

function parseUfs(values: string[], rejected: RejectedParam[]): string[] {
  const kept: string[] = [];
  for (const value of values) {
    const uf = normalizeUf(value) ?? ufFromIbge(value);
    if (uf === null) {
      rejected.push({ key: "uf", value });
      continue;
    }
    kept.push(uf);
  }
  return unique(kept);
}

function parseRegions(values: string[], rejected: RejectedParam[]): string[] {
  const kept: string[] = [];
  for (const value of values) {
    if (!isBrazilRegion(value)) {
      rejected.push({ key: "region", value });
      continue;
    }
    kept.push(canonicalRegion(value) ?? value);
  }
  return unique(kept);
}

function parseViewValue<T extends string>(
  value: string | null,
  allowed: readonly T[],
  fallback: T,
): T {
  return value !== null && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function parseMetricsSearch(input: SearchInput): MetricsSearch {
  const params = toSearchParams(input);
  const rejected: RejectedParam[] = [];

  const filters: FilterState = {
    q: (params.get("q") ?? "").trim(),
    decade: parseDecades(readAll(params, "decade"), rejected),
    year: parseYears(readAll(params, "year"), "year", rejected),
    month: parseMonths(readAll(params, "month"), rejected),
    ym: parsePattern(readAll(params, "ym"), "ym", isYearMonth, rejected),
    md: parsePattern(readAll(params, "md"), "md", isMonthDay, rejected),
    uf: parseUfs(readAll(params, "uf"), rejected),
    region: parseRegions(readAll(params, "region"), rejected),
    city: unique(readAll(params, "city")),
    hynek: parseEnum(readAll(params, "hynek"), "hynek", hynekScaleSchema.options, rejected),
    vallee: parseEnum(
      readAll(params, "vallee"),
      "vallee",
      valleeClassificationSchema.options,
      rejected,
    ),
    period: parseEnum(readAll(params, "period"), "period", dayPeriodSchema.options, rejected),
    hour: parseHours(readAll(params, "hour"), rejected),
    effect: parseEnum(
      readAll(params, "effect"),
      "effect",
      physicalEffectSchema.options,
      rejected,
    ),
    environment: parseEnum(
      readAll(params, "environment"),
      "environment",
      environmentTagSchema.options,
      rejected,
    ),
  };

  return {
    filters,
    view: {
      series: parseViewValue(params.get("series"), SERIES_VIEWS, EMPTY_VIEW.series),
      geo: parseViewValue(params.get("geo"), GEO_VIEWS, EMPTY_VIEW.geo),
      hynekView: parseViewValue(params.get("hynekView"), HYNEK_VIEWS, EMPTY_VIEW.hynekView),
    },
    rejected,
  };
}

function appendList(params: URLSearchParams, key: string, values: readonly (string | number)[]) {
  for (const value of values) params.append(key, String(value));
}

export function serializeMetricsSearch(filters: FilterState, view: ViewState): string {
  const params = new URLSearchParams();
  if (filters.q !== "") params.set("q", filters.q);
  appendList(params, "decade", filters.decade);
  appendList(params, "year", filters.year);
  appendList(params, "month", filters.month);
  appendList(params, "ym", filters.ym);
  appendList(params, "md", filters.md);
  appendList(params, "uf", filters.uf);
  appendList(params, "region", filters.region);
  appendList(params, "city", filters.city);
  appendList(params, "hynek", filters.hynek);
  appendList(params, "vallee", filters.vallee);
  appendList(params, "period", filters.period);
  appendList(params, "hour", filters.hour);
  appendList(params, "effect", filters.effect);
  appendList(params, "environment", filters.environment);
  if (view.series !== EMPTY_VIEW.series) params.set("series", view.series);
  if (view.geo !== EMPTY_VIEW.geo) params.set("geo", view.geo);
  if (view.hynekView !== EMPTY_VIEW.hynekView) params.set("hynekView", view.hynekView);
  return params.toString();
}

export function metricsHref(filters: FilterState, view: ViewState): string {
  const query = serializeMetricsSearch(filters, view);
  return query === "" ? METRICS_PATH : `${METRICS_PATH}?${query}`;
}

export function hasActiveFilters(filters: FilterState): boolean {
  return (
    filters.q !== "" ||
    filters.decade.length > 0 ||
    filters.year.length > 0 ||
    filters.month.length > 0 ||
    filters.ym.length > 0 ||
    filters.md.length > 0 ||
    filters.uf.length > 0 ||
    filters.region.length > 0 ||
    filters.city.length > 0 ||
    filters.hynek.length > 0 ||
    filters.vallee.length > 0 ||
    filters.period.length > 0 ||
    filters.hour.length > 0 ||
    filters.effect.length > 0 ||
    filters.environment.length > 0
  );
}
