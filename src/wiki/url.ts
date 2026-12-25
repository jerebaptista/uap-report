export type WikiFilterState = {
  q: string;
  year: number[];
  month: number[];
  tag: string[];
};

export const EMPTY_WIKI_FILTERS: WikiFilterState = {
  q: "",
  year: [],
  month: [],
  tag: [],
};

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

function parseYears(values: string[]): number[] {
  const years: number[] = [];
  for (const value of values) {
    if (!/^\d{1,4}$/.test(value)) continue;
    const year = Number(value);
    if (year < 1 || year > 9999) continue;
    years.push(year);
  }
  return unique(years);
}

function parseMonths(values: string[]): number[] {
  const months: number[] = [];
  for (const value of values) {
    if (!/^\d{1,2}$/.test(value)) continue;
    const month = Number(value);
    if (month < 1 || month > 12) continue;
    months.push(month);
  }
  return unique(months);
}

export function parseWikiSearch(input: SearchInput): WikiFilterState {
  const params = toSearchParams(input);
  return {
    q: (params.get("q") ?? "").trim(),
    year: parseYears(readAll(params, "year")),
    month: parseMonths(readAll(params, "month")),
    tag: unique(readAll(params, "tag")),
  };
}

function appendList(params: URLSearchParams, key: string, values: readonly (string | number)[]) {
  for (const value of values) params.append(key, String(value));
}

export function serializeWikiSearch(filters: WikiFilterState): string {
  const params = new URLSearchParams();
  if (filters.q !== "") params.set("q", filters.q);
  appendList(params, "year", filters.year);
  appendList(params, "month", filters.month);
  appendList(params, "tag", filters.tag);
  return params.toString();
}

export function wikiHref(filters: WikiFilterState): string {
  const query = serializeWikiSearch(filters);
  return query === "" ? "/cases" : `/cases?${query}`;
}

export function hasActiveWikiFilters(filters: WikiFilterState): boolean {
  return (
    filters.q !== "" ||
    filters.year.length > 0 ||
    filters.month.length > 0 ||
    filters.tag.length > 0
  );
}

export function caseHref(slug: string): string {
  return `/cases/${slug}`;
}
