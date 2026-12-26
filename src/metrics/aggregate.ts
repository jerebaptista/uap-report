import type { MetricsCase, PersonSex } from "@/domain";

import { metricsCityName } from "./place";
import { caseUf } from "./regions";

export type ExclusionReason =
  | "yearOnly"
  | "decadeOnly"
  | "monthOnly"
  | "missingYear"
  | "missingMonth"
  | "missingDay"
  | "approximate"
  | "missingUf"
  | "outsideBrazil"
  | "missingCoordinates"
  | "missingCity"
  | "missingHynek"
  | "missingVallee"
  | "missingPeriod"
  | "missingHour"
  | "missingEffect"
  | "missingEnvironment"
  | "missingObjects"
  | "missingBeings"
  | "missingWitnesses"
  | "missingSex"
  | "missingAge"
  | "missingOccupation"
  | "redactedWitness";

export type ExcludedGroup = {
  reason: ExclusionReason;
  count: number;
};

export type SeriesBucket = {
  key: string;
  count: number;
};

export type SeriesResult = {
  buckets: SeriesBucket[];
  unknownCount: number;
  excluded: ExcludedGroup[];
  total: number;
  denominator: number;
};

export type MatrixCell = {
  row: string;
  column: string;
  count: number;
};

export type MatrixResult = {
  cells: MatrixCell[];
  unknownCount: number;
  excluded: ExcludedGroup[];
  total: number;
  denominator: number;
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function collectExcluded(
  reasons: Array<ExclusionReason | null>,
): { unknownCount: number; excluded: ExcludedGroup[] } {
  const counts = new Map<ExclusionReason, number>();
  let unknownCount = 0;
  for (const reason of reasons) {
    if (reason === null) continue;
    unknownCount += 1;
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  return {
    unknownCount,
    excluded: [...counts.entries()].map(([reason, count]) => ({ reason, count })),
  };
}

function seriesFrom(
  cases: readonly MetricsCase[],
  keyOf: (record: MetricsCase) => string | null,
  reasonOf: (record: MetricsCase) => ExclusionReason | null,
): SeriesResult {
  const counts = new Map<string, number>();
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of cases) {
    const reason = reasonOf(record);
    reasons.push(reason);
    if (reason !== null) continue;
    const key = keyOf(record);
    if (key === null) {
      reasons[reasons.length - 1] = "missingYear";
      continue;
    }
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const { unknownCount, excluded } = collectExcluded(reasons);
  const total = cases.length;
  return {
    buckets: [...counts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, count]) => ({ key, count })),
    unknownCount,
    excluded,
    total,
    denominator: total - unknownCount,
  };
}

function yearReason(record: MetricsCase): ExclusionReason | null {
  if (record.datePrecision === "DECADE") return "decadeOnly";
  if (!Number.isInteger(record.occurredYear)) return "missingYear";
  return null;
}

function monthReason(record: MetricsCase): ExclusionReason | null {
  if (record.datePrecision === "APPROXIMATE") return "approximate";
  if (record.datePrecision === "DECADE") return "decadeOnly";
  if (record.occurredMonth === null) return "missingMonth";
  return null;
}

function dayReason(record: MetricsCase): ExclusionReason | null {
  if (record.datePrecision === "APPROXIMATE") return "approximate";
  if (record.datePrecision !== "EXACT" || record.occurredDay === null) return "missingDay";
  return null;
}

export function yearSeries(cases: readonly MetricsCase[]): SeriesResult {
  return seriesFrom(
    cases,
    (record) => String(record.occurredYear),
    yearReason,
  );
}

export type HistoryGrain = "year" | "decade";

function hasOccurredYear(record: MetricsCase): boolean {
  return Number.isInteger(record.occurredYear);
}

function fillContinuous(buckets: SeriesBucket[], step: number): SeriesBucket[] {
  if (buckets.length === 0) return [];
  const counts = new Map(buckets.map((bucket) => [Number(bucket.key), bucket.count]));
  const keys = [...counts.keys()];
  const min = Math.min(...keys);
  const max = Math.max(...keys);
  const filled: SeriesBucket[] = [];
  for (let key = min; key <= max; key += step) {
    filled.push({ key: String(key), count: counts.get(key) ?? 0 });
  }
  return filled;
}

export function aggregateByYearOrDecade(
  cases: readonly MetricsCase[],
  grain: HistoryGrain,
): SeriesResult {
  const result = seriesFrom(
    cases,
    (record) =>
      grain === "decade"
        ? String(Math.floor(record.occurredYear / 10) * 10)
        : String(record.occurredYear),
    (record) => (hasOccurredYear(record) ? null : "missingYear"),
  );
  return {
    ...result,
    buckets: fillContinuous(result.buckets, grain === "decade" ? 10 : 1),
  };
}

export function shareOfDenominator(count: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return (count / denominator) * 100;
}

export function decadeSeries(cases: readonly MetricsCase[]): SeriesResult {
  return seriesFrom(
    cases,
    (record) => String(Math.floor(record.occurredYear / 10) * 10),
    (record) => (Number.isInteger(record.occurredYear) ? null : "missingYear"),
  );
}

export function monthSeries(cases: readonly MetricsCase[]): SeriesResult {
  return seriesFrom(
    cases,
    (record) => (record.occurredMonth === null ? null : pad(record.occurredMonth)),
    monthReason,
  );
}

function hasValidMonth(record: MetricsCase): boolean {
  return (
    Number.isInteger(record.occurredMonth) &&
    record.occurredMonth !== null &&
    record.occurredMonth >= 1 &&
    record.occurredMonth <= 12
  );
}

function seasonalityReason(record: MetricsCase): ExclusionReason | null {
  if (record.datePrecision === "APPROXIMATE") return "approximate";
  if (record.datePrecision === "DECADE") return "decadeOnly";
  if (record.datePrecision === "YEAR") return "yearOnly";
  if (
    (record.datePrecision === "EXACT" || record.datePrecision === "MONTH") &&
    hasValidMonth(record)
  ) {
    return null;
  }
  return "missingMonth";
}

export function aggregateSeasonality(cases: readonly MetricsCase[]): SeriesResult {
  const result = seriesFrom(
    cases,
    (record) => (record.occurredMonth === null ? null : pad(record.occurredMonth)),
    seasonalityReason,
  );
  const counts = new Map(result.buckets.map((bucket) => [bucket.key, bucket.count]));
  return {
    ...result,
    buckets: Array.from({ length: 12 }, (_, index) => {
      const key = pad(index + 1);
      return { key, count: counts.get(key) ?? 0 };
    }),
  };
}

export function daySeries(cases: readonly MetricsCase[]): SeriesResult {
  return seriesFrom(
    cases,
    (record) =>
      record.occurredMonth === null || record.occurredDay === null
        ? null
        : `${pad(record.occurredMonth)}-${pad(record.occurredDay)}`,
    dayReason,
  );
}

const DAYS_IN_LEAP_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const LEAP_YEAR_MONTH_DAYS: readonly string[] = DAYS_IN_LEAP_MONTH.flatMap(
  (days, monthIndex) =>
    Array.from({ length: days }, (_, dayIndex) => `${pad(monthIndex + 1)}-${pad(dayIndex + 1)}`),
);

const LEAP_YEAR_MONTH_DAY_SET = new Set(LEAP_YEAR_MONTH_DAYS);

function monthDayKey(record: MetricsCase): string | null {
  if (record.occurredMonth === null || record.occurredDay === null) return null;
  return `${pad(record.occurredMonth)}-${pad(record.occurredDay)}`;
}

function dailyReason(record: MetricsCase): ExclusionReason | null {
  if (record.datePrecision === "APPROXIMATE") return "approximate";
  if (record.datePrecision === "DECADE") return "decadeOnly";
  if (record.datePrecision === "YEAR") return "yearOnly";
  if (record.datePrecision === "MONTH") return "monthOnly";
  if (record.datePrecision === "EXACT") {
    const key = monthDayKey(record);
    if (key !== null && LEAP_YEAR_MONTH_DAY_SET.has(key)) return null;
  }
  return "missingDay";
}

export function aggregateDailyDistribution(cases: readonly MetricsCase[]): SeriesResult {
  const result = seriesFrom(cases, monthDayKey, dailyReason);
  const counts = new Map(result.buckets.map((bucket) => [bucket.key, bucket.count]));
  return {
    ...result,
    buckets: LEAP_YEAR_MONTH_DAYS.map((key) => ({
      key,
      count: counts.get(key) ?? 0,
    })),
  };
}

export function ufSeries(cases: readonly MetricsCase[]): SeriesResult {
  return seriesFrom(
    cases,
    (record) => caseUf(record),
    (record) => {
      if (record.countryCode !== "BR") return "outsideBrazil";
      if (caseUf(record) === null) return "missingUf";
      return null;
    },
  );
}

export function citySeries(cases: readonly MetricsCase[]): SeriesResult {
  return seriesFrom(
    cases,
    (record) => metricsCityName(record),
    (record) => (metricsCityName(record) === null ? "missingCity" : null),
  );
}

export const HYNEK_SCALE_ORDER = [
  "NL",
  "DD",
  "RV",
  "CE_I",
  "CE_II",
  "CE_III",
  "CE_III_A",
  "CE_III_B",
  "CE_III_C",
  "CE_III_D",
  "CE_III_E",
  "CE_III_F",
  "CE_IV",
  "CE_V",
] as const;

export const HYNEK_REPORT_SCALES = [
  "NL",
  "DD",
  "RV",
  "CE_I",
  "CE_II",
  "CE_III",
  "CE_IV",
  "CE_V",
] as const;

export const VALLEE_CLASS_ORDER = ["AN", "MA", "FB", "CE"] as const;

const HYNEK_REPORT_SCALE_SET = new Set<string>(HYNEK_REPORT_SCALES);
const HYNEK_SCALE_SET = new Set<string>(HYNEK_SCALE_ORDER);

function hynekKeys(present: Iterable<string>): string[] {
  const extras = [...new Set(present)].filter(
    (key) => HYNEK_SCALE_SET.has(key) && !HYNEK_REPORT_SCALE_SET.has(key),
  );
  extras.sort(
    (left, right) =>
      HYNEK_SCALE_ORDER.indexOf(left as (typeof HYNEK_SCALE_ORDER)[number]) -
      HYNEK_SCALE_ORDER.indexOf(right as (typeof HYNEK_SCALE_ORDER)[number]),
  );
  const keys: string[] = [];
  for (const scale of HYNEK_REPORT_SCALES) {
    keys.push(scale);
    if (scale === "CE_III") keys.push(...extras);
  }
  return keys;
}

export function hynekSeries(cases: readonly MetricsCase[]): SeriesResult {
  const result = seriesFrom(
    cases,
    (record) => record.hynekScale,
    (record) => (record.hynekScale === null ? "missingHynek" : null),
  );
  const counts = new Map(result.buckets.map((bucket) => [bucket.key, bucket.count]));
  return {
    ...result,
    buckets: hynekKeys(counts.keys()).map((key) => ({
      key,
      count: counts.get(key) ?? 0,
    })),
  };
}

const YEAR_MONTH_COLUMNS = Array.from({ length: 12 }, (_, index) => pad(index + 1));

function yearMonthReason(record: MetricsCase): ExclusionReason | null {
  if (record.datePrecision === "APPROXIMATE") return "approximate";
  if (!Number.isInteger(record.occurredYear)) return "missingYear";
  if (
    (record.datePrecision === "EXACT" || record.datePrecision === "MONTH") &&
    hasValidMonth(record)
  ) {
    return null;
  }
  return "missingMonth";
}

export function yearMonthMatrix(cases: readonly MetricsCase[]): MatrixResult {
  const counts = new Map<string, number>();
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of cases) {
    const reason = yearMonthReason(record);
    reasons.push(reason);
    if (reason !== null || record.occurredMonth === null) continue;
    const key = `${record.occurredYear}\t${pad(record.occurredMonth)}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const { unknownCount, excluded } = collectExcluded(reasons);
  const total = cases.length;
  return {
    cells: [...counts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, count]) => {
        const [row, column] = key.split("\t");
        return { row, column, count };
      }),
    unknownCount,
    excluded,
    total,
    denominator: total - unknownCount,
  };
}

export type YearMonthGridCell = {
  month: string;
  count: number;
};

export type YearMonthGridRow = {
  year: string;
  cells: YearMonthGridCell[];
};

export function yearMonthGrid(result: MatrixResult): YearMonthGridRow[] {
  if (result.cells.length === 0) return [];
  const years = result.cells.map((cell) => Number(cell.row));
  const min = Math.min(...years);
  const max = Math.max(...years);
  const counts = new Map(
    result.cells.map((cell) => [`${cell.row}\t${cell.column}`, cell.count]),
  );
  const rows: YearMonthGridRow[] = [];
  for (let year = min; year <= max; year += 1) {
    const row = String(year);
    rows.push({
      year: row,
      cells: YEAR_MONTH_COLUMNS.map((month) => ({
        month,
        count: counts.get(`${row}\t${month}`) ?? 0,
      })),
    });
  }
  return rows;
}

export function meshLevel(count: number, maxCount: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || maxCount <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((count / maxCount) * 4))) as 1 | 2 | 3 | 4;
}

export function hynekValleeMatrix(cases: readonly MetricsCase[]): MatrixResult {
  const counts = new Map<string, number>();
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of cases) {
    const reason =
      record.hynekScale === null
        ? "missingHynek"
        : record.valleeClassification === null
          ? "missingVallee"
          : null;
    reasons.push(reason);
    if (reason !== null || record.hynekScale === null || record.valleeClassification === null) {
      continue;
    }
    const key = `${record.hynekScale}\t${record.valleeClassification}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const { unknownCount, excluded } = collectExcluded(reasons);
  const total = cases.length;
  return {
    cells: [...counts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, count]) => {
        const [row, column] = key.split("\t");
        return { row, column, count };
      }),
    unknownCount,
    excluded,
    total,
    denominator: total - unknownCount,
  };
}

export type HynekValleeGridCell = {
  vallee: string;
  count: number;
};

export type HynekValleeGridRow = {
  hynek: string;
  cells: HynekValleeGridCell[];
};

export function hynekValleeGrid(result: MatrixResult): HynekValleeGridRow[] {
  const counts = new Map(
    result.cells.map((cell) => [`${cell.row}\t${cell.column}`, cell.count]),
  );
  return hynekKeys(result.cells.map((cell) => cell.row)).map((hynek) => ({
    hynek,
    cells: VALLEE_CLASS_ORDER.map((vallee) => ({
      vallee,
      count: counts.get(`${hynek}\t${vallee}`) ?? 0,
    })),
  }));
}

export const DOCUMENTARY_COLUMNS = ["cases", "withSource", "withMedia"] as const;
export type DocumentaryColumn = (typeof DOCUMENTARY_COLUMNS)[number];

export type DocumentaryBackingGridRow = {
  decade: string;
  cases: number;
  withSource: number;
  withMedia: number;
};

export function documentaryBackingMatrix(
  cases: readonly MetricsCase[],
): MatrixResult {
  const counts = new Map<string, number>();
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of cases) {
    if (!Number.isInteger(record.occurredYear)) {
      reasons.push("missingYear");
      continue;
    }
    reasons.push(null);
    const decade = String(Math.floor(record.occurredYear / 10) * 10);
    const bump = (column: DocumentaryColumn, amount: number) => {
      const key = `${decade}\t${column}`;
      counts.set(key, (counts.get(key) ?? 0) + amount);
    };
    bump("cases", 1);
    bump("withSource", record.sourceCount > 0 ? 1 : 0);
    bump("withMedia", record.mediaCount > 0 ? 1 : 0);
  }
  const { unknownCount, excluded } = collectExcluded(reasons);
  const total = cases.length;
  return {
    cells: [...counts.entries()]
      .sort(([a], [b]) => {
        const [decadeA, columnA] = a.split("\t") as [string, DocumentaryColumn];
        const [decadeB, columnB] = b.split("\t") as [string, DocumentaryColumn];
        const decadeOrder = Number(decadeA) - Number(decadeB);
        if (decadeOrder !== 0) return decadeOrder;
        return (
          DOCUMENTARY_COLUMNS.indexOf(columnA) -
          DOCUMENTARY_COLUMNS.indexOf(columnB)
        );
      })
      .map(([key, count]) => {
        const [row, column] = key.split("\t");
        return { row, column, count };
      }),
    unknownCount,
    excluded,
    total,
    denominator: total - unknownCount,
  };
}

export function documentaryBackingGrid(
  result: MatrixResult,
): DocumentaryBackingGridRow[] {
  if (result.cells.length === 0) return [];
  const decades = result.cells.map((cell) => Number(cell.row));
  const min = Math.min(...decades);
  const max = Math.max(...decades);
  const counts = new Map(
    result.cells.map((cell) => [`${cell.row}\t${cell.column}`, cell.count]),
  );
  const rows: DocumentaryBackingGridRow[] = [];
  for (let decade = min; decade <= max; decade += 10) {
    const key = String(decade);
    rows.push({
      decade: key,
      cases: counts.get(`${key}\tcases`) ?? 0,
      withSource: counts.get(`${key}\twithSource`) ?? 0,
      withMedia: counts.get(`${key}\twithMedia`) ?? 0,
    });
  }
  return rows;
}

export const DAY_PERIOD_ORDER = [
  "DAWN",
  "MORNING",
  "AFTERNOON",
  "EVENING",
  "NIGHT",
] as const;

const DAY_PERIOD_SET = new Set<string>(DAY_PERIOD_ORDER);

function periodReason(record: MetricsCase): ExclusionReason | null {
  if (record.dayPeriod === "UNKNOWN" || !DAY_PERIOD_SET.has(record.dayPeriod)) {
    return "missingPeriod";
  }
  return null;
}

export function aggregateDayPeriod(cases: readonly MetricsCase[]): SeriesResult {
  const result = seriesFrom(
    cases,
    (record) => record.dayPeriod,
    periodReason,
  );
  const counts = new Map(result.buckets.map((bucket) => [bucket.key, bucket.count]));
  return {
    ...result,
    buckets: DAY_PERIOD_ORDER.map((key) => ({
      key,
      count: counts.get(key) ?? 0,
    })),
  };
}

function hourReason(record: MetricsCase): ExclusionReason | null {
  if (
    record.timeOfDayHour === null ||
    !Number.isInteger(record.timeOfDayHour) ||
    record.timeOfDayHour < 0 ||
    record.timeOfDayHour > 23
  ) {
    return "missingHour";
  }
  return null;
}

export function aggregateHourOfDay(cases: readonly MetricsCase[]): SeriesResult {
  const result = seriesFrom(
    cases,
    (record) =>
      record.timeOfDayHour === null ? null : String(record.timeOfDayHour),
    hourReason,
  );
  const counts = new Map(result.buckets.map((bucket) => [bucket.key, bucket.count]));
  return {
    ...result,
    buckets: Array.from({ length: 24 }, (_, hour) => ({
      key: String(hour),
      count: counts.get(String(hour)) ?? 0,
    })),
  };
}

export const PHYSICAL_EFFECT_ORDER = [
  "VEHICLE_FAILURE",
  "ELECTRICAL_FAILURE",
  "RADIO_RADAR_INTERFERENCE",
  "GROUND_MARKS",
  "VEGETATION_CHANGE",
  "ANIMAL_REACTION",
  "PHYSIOLOGICAL_EFFECT",
] as const;

const PHYSICAL_EFFECT_SET = new Set<string>(PHYSICAL_EFFECT_ORDER);

function uniquePhysicalEffects(record: MetricsCase): string[] {
  return [...new Set(record.physicalEffects.filter((effect) => PHYSICAL_EFFECT_SET.has(effect)))];
}

export function effectSeries(cases: readonly MetricsCase[]): SeriesResult {
  const counts = new Map<string, number>(
    PHYSICAL_EFFECT_ORDER.map((key) => [key, 0]),
  );
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of cases) {
    const effects = uniquePhysicalEffects(record);
    if (effects.length === 0) {
      reasons.push("missingEffect");
      continue;
    }
    reasons.push(null);
    for (const effect of effects) {
      counts.set(effect, (counts.get(effect) ?? 0) + 1);
    }
  }
  const { unknownCount, excluded } = collectExcluded(reasons);
  const total = cases.length;
  return {
    buckets: PHYSICAL_EFFECT_ORDER.map((key) => ({
      key,
      count: counts.get(key) ?? 0,
    })),
    unknownCount,
    excluded,
    total,
    denominator: total - unknownCount,
  };
}

export function effectHynekMatrix(cases: readonly MetricsCase[]): MatrixResult {
  const counts = new Map<string, number>();
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of cases) {
    const effects = uniquePhysicalEffects(record);
    if (effects.length === 0) {
      reasons.push("missingEffect");
      continue;
    }
    if (record.hynekScale === null) {
      reasons.push("missingHynek");
      continue;
    }
    reasons.push(null);
    for (const effect of effects) {
      const key = `${effect}\t${record.hynekScale}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const { unknownCount, excluded } = collectExcluded(reasons);
  const total = cases.length;
  return {
    cells: [...counts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, count]) => {
        const [row, column] = key.split("\t");
        return { row, column, count };
      }),
    unknownCount,
    excluded,
    total,
    denominator: total - unknownCount,
  };
}

export type EffectHynekGridCell = {
  hynek: string;
  count: number;
};

export type EffectHynekGridRow = {
  effect: string;
  cells: EffectHynekGridCell[];
};

export function effectHynekGrid(result: MatrixResult): EffectHynekGridRow[] {
  const counts = new Map(
    result.cells.map((cell) => [`${cell.row}\t${cell.column}`, cell.count]),
  );
  const columns = hynekKeys(result.cells.map((cell) => cell.column));
  return PHYSICAL_EFFECT_ORDER.map((effect) => ({
    effect,
    cells: columns.map((hynek) => ({
      hynek,
      count: counts.get(`${effect}\t${hynek}`) ?? 0,
    })),
  }));
}

export const ENVIRONMENT_ORDER = [
  "RURAL",
  "URBAN",
  "COASTAL",
  "MOUNTAIN",
  "HIGHWAY",
  "MILITARY_FACILITY",
  "HOSPITAL",
  "AERIAL",
] as const;

const ENVIRONMENT_SET = new Set<string>(ENVIRONMENT_ORDER);

function uniqueEnvironmentTags(record: MetricsCase): string[] {
  return [
    ...new Set(
      record.environmentTags.filter((tag) => ENVIRONMENT_SET.has(tag)),
    ),
  ];
}

export function environmentSeries(cases: readonly MetricsCase[]): SeriesResult {
  const counts = new Map<string, number>(
    ENVIRONMENT_ORDER.map((key) => [key, 0]),
  );
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of cases) {
    const tags = uniqueEnvironmentTags(record);
    if (tags.length === 0) {
      reasons.push("missingEnvironment");
      continue;
    }
    reasons.push(null);
    for (const tag of tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  const { unknownCount, excluded } = collectExcluded(reasons);
  const total = cases.length;
  return {
    buckets: ENVIRONMENT_ORDER.map((key) => ({
      key,
      count: counts.get(key) ?? 0,
    })),
    unknownCount,
    excluded,
    total,
    denominator: total - unknownCount,
  };
}

export function environmentHynekMatrix(
  cases: readonly MetricsCase[],
): MatrixResult {
  const counts = new Map<string, number>();
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of cases) {
    const tags = uniqueEnvironmentTags(record);
    if (tags.length === 0) {
      reasons.push("missingEnvironment");
      continue;
    }
    if (record.hynekScale === null) {
      reasons.push("missingHynek");
      continue;
    }
    reasons.push(null);
    for (const tag of tags) {
      const key = `${tag}\t${record.hynekScale}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const { unknownCount, excluded } = collectExcluded(reasons);
  const total = cases.length;
  return {
    cells: [...counts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, count]) => {
        const [row, column] = key.split("\t");
        return { row, column, count };
      }),
    unknownCount,
    excluded,
    total,
    denominator: total - unknownCount,
  };
}

export type EnvironmentHynekGridCell = {
  hynek: string;
  count: number;
};

export type EnvironmentHynekGridRow = {
  environment: string;
  cells: EnvironmentHynekGridCell[];
};

export function environmentHynekGrid(
  result: MatrixResult,
): EnvironmentHynekGridRow[] {
  const counts = new Map(
    result.cells.map((cell) => [`${cell.row}\t${cell.column}`, cell.count]),
  );
  const columns = hynekKeys(result.cells.map((cell) => cell.column));
  return ENVIRONMENT_ORDER.map((environment) => ({
    environment,
    cells: columns.map((hynek) => ({
      hynek,
      count: counts.get(`${environment}\t${hynek}`) ?? 0,
    })),
  }));
}

export type ObjectBeingCounts = {
  objectCount: number;
  beingCount: number;
};

export const OBJECT_COUNT_ORDER = ["single", "multiple"] as const;

export function objectCountSeries(
  records: readonly ObjectBeingCounts[],
): SeriesResult {
  let single = 0;
  let multiple = 0;
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of records) {
    if (record.objectCount < 1) {
      reasons.push("missingObjects");
      continue;
    }
    reasons.push(null);
    if (record.objectCount === 1) single += 1;
    else multiple += 1;
  }
  const { unknownCount, excluded } = collectExcluded(reasons);
  const total = records.length;
  return {
    buckets: [
      { key: "single", count: single },
      { key: "multiple", count: multiple },
    ],
    unknownCount,
    excluded,
    total,
    denominator: total - unknownCount,
  };
}

export type WitnessCountRecord = {
  witnessCount: number;
};

export function witnessCountSeries(
  records: readonly WitnessCountRecord[],
): SeriesResult {
  let single = 0;
  let multiple = 0;
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of records) {
    if (record.witnessCount < 1) {
      reasons.push("missingWitnesses");
      continue;
    }
    reasons.push(null);
    if (record.witnessCount === 1) single += 1;
    else multiple += 1;
  }
  const { unknownCount, excluded } = collectExcluded(reasons);
  const total = records.length;
  return {
    buckets: [
      { key: "single", count: single },
      { key: "multiple", count: multiple },
    ],
    unknownCount,
    excluded,
    total,
    denominator: total - unknownCount,
  };
}

export type WitnessProfileRecord = {
  sex: PersonSex | null;
  personSex: PersonSex;
  ageYears: number | null;
  ageBracket: string | null;
  occupation: string | null;
  redactedAt: Date | null;
  personRedactedAt: Date | null;
};

export type WitnessProfileCoverage = {
  witnesses: number;
  cases: number;
  total: number;
};

export const WITNESS_SEX_ORDER = ["female", "male"] as const;

export const WITNESS_AGE_ORDER = [
  "0 a 12",
  "13 a 17",
  "18 a 29",
  "30 a 44",
  "45 a 59",
  "60 ou mais",
] as const;

function collapseWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function witnessIsRedacted(record: WitnessProfileRecord): boolean {
  return record.redactedAt !== null || record.personRedactedAt !== null;
}

function knownSex(value: PersonSex | null): "female" | "male" | null {
  if (value === "FEMALE") return "female";
  if (value === "MALE") return "male";
  return null;
}

function ageBracketFromYears(ageYears: number): string | null {
  if (!Number.isInteger(ageYears) || ageYears < 0) return null;
  if (ageYears <= 12) return "0 a 12";
  if (ageYears <= 17) return "13 a 17";
  if (ageYears <= 29) return "18 a 29";
  if (ageYears <= 44) return "30 a 44";
  if (ageYears <= 59) return "45 a 59";
  return "60 ou mais";
}

function seriesFromWitnesses(
  records: readonly WitnessProfileRecord[],
  classify: (
    record: WitnessProfileRecord,
  ) => { key: string } | { reason: ExclusionReason },
  fixedKeys?: readonly string[],
): SeriesResult {
  const counts = new Map<string, number>(
    (fixedKeys ?? []).map((key) => [key, 0]),
  );
  const extraKeys: string[] = [];
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of records) {
    const classified = classify(record);
    if ("reason" in classified) {
      reasons.push(classified.reason);
      continue;
    }
    reasons.push(null);
    if (!counts.has(classified.key)) extraKeys.push(classified.key);
    counts.set(classified.key, (counts.get(classified.key) ?? 0) + 1);
  }
  const { unknownCount, excluded } = collectExcluded(reasons);
  const total = records.length;
  const reserved = new Set(fixedKeys ?? []);
  const keys = fixedKeys
    ? [...fixedKeys, ...extraKeys.filter((key) => !reserved.has(key))]
    : extraKeys;
  return {
    buckets: keys.map((key) => ({ key, count: counts.get(key) ?? 0 })),
    unknownCount,
    excluded,
    total,
    denominator: total - unknownCount,
  };
}

export function witnessSexSeries(
  records: readonly WitnessProfileRecord[],
): SeriesResult {
  return seriesFromWitnesses(
    records,
    (record) => {
      if (witnessIsRedacted(record)) return { reason: "redactedWitness" };
      const sex = knownSex(record.sex) ?? knownSex(record.personSex);
      if (sex === null) return { reason: "missingSex" };
      return { key: sex };
    },
    WITNESS_SEX_ORDER,
  );
}

export function witnessAgeSeries(
  records: readonly WitnessProfileRecord[],
): SeriesResult {
  return seriesFromWitnesses(
    records,
    (record) => {
      if (witnessIsRedacted(record)) return { reason: "redactedWitness" };
      if (record.ageYears !== null) {
        const derived = ageBracketFromYears(record.ageYears);
        if (derived !== null) return { key: derived };
      }
      if (record.ageBracket !== null) {
        const text = collapseWhitespace(record.ageBracket);
        if (text !== "") return { key: text };
      }
      return { reason: "missingAge" };
    },
    WITNESS_AGE_ORDER,
  );
}

export function witnessOccupationSeries(
  records: readonly WitnessProfileRecord[],
): SeriesResult {
  const firstSpelling = new Map<string, string>();
  const result = seriesFromWitnesses(records, (record) => {
    if (witnessIsRedacted(record)) return { reason: "redactedWitness" };
    if (record.occupation === null) return { reason: "missingOccupation" };
    const spelling = collapseWhitespace(record.occupation);
    if (spelling === "") return { reason: "missingOccupation" };
    const group = spelling.toLocaleLowerCase("pt");
    if (!firstSpelling.has(group)) firstSpelling.set(group, spelling);
    return { key: firstSpelling.get(group) ?? spelling };
  });
  return result;
}

export function beingsSeries(
  records: readonly ObjectBeingCounts[],
): SeriesResult {
  let withBeings = 0;
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of records) {
    if (record.beingCount < 1) {
      reasons.push("missingBeings");
      continue;
    }
    reasons.push(null);
    withBeings += 1;
  }
  const { unknownCount, excluded } = collectExcluded(reasons);
  const total = records.length;
  return {
    buckets: [{ key: "withBeings", count: withBeings }],
    unknownCount,
    excluded,
    total,
    denominator: total - unknownCount,
  };
}
