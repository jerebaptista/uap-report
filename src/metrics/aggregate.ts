import type { MetricsCase } from "@/domain";

import { metricsCityName } from "./place";
import { caseUf } from "./regions";

export type ExclusionReason =
  | "yearOnly"
  | "decadeOnly"
  | "missingYear"
  | "missingMonth"
  | "missingDay"
  | "approximate"
  | "missingUf"
  | "outsideBrazil"
  | "missingCity"
  | "missingHynek"
  | "missingVallee";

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

export function hynekSeries(cases: readonly MetricsCase[]): SeriesResult {
  return seriesFrom(
    cases,
    (record) => record.hynekScale,
    (record) => (record.hynekScale === null ? "missingHynek" : null),
  );
}

export function yearMonthMatrix(cases: readonly MetricsCase[]): MatrixResult {
  const counts = new Map<string, number>();
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of cases) {
    const reason = monthReason(record) ?? yearReason(record);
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
