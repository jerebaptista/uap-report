import type { MetricsCase } from "@/domain";

import type { ExcludedGroup, ExclusionReason, SeriesBucket, SeriesResult } from "./aggregate";
import { BRAZIL_UFS, caseUf } from "./regions";

export const UF_GEOJSON_PATH = "/geo/br-uf.geojson";
export const CASE_WIKI_PATH_PREFIX = "/cases/";

export type MapPin = {
  slug: string;
  title: string;
  latitude: number;
  longitude: number;
};

export type UfMapResult = {
  buckets: SeriesBucket[];
  pins: MapPin[];
  ufExcluded: ExcludedGroup[];
  pinExcluded: ExcludedGroup[];
  unknownCount: number;
  pinUnknownCount: number;
  total: number;
  denominator: number;
};

function hasUsableCoordinates(
  record: MetricsCase,
): record is MetricsCase & { coordinates: { latitude: number; longitude: number } } {
  const coordinates = record.coordinates;
  if (coordinates === null) return false;
  const { latitude, longitude } = coordinates;
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

function ufExclusion(record: MetricsCase): ExclusionReason | null {
  if (record.countryCode !== "BR") return "outsideBrazil";
  if (caseUf(record) === null) return "missingUf";
  return null;
}

function collectReasons(reasons: Array<ExclusionReason | null>): {
  unknownCount: number;
  excluded: ExcludedGroup[];
} {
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

export function caseWikiHref(slug: string): string {
  return `${CASE_WIKI_PATH_PREFIX}${encodeURIComponent(slug)}`;
}

export function pinsAtCoordinate(
  pins: readonly MapPin[],
  latitude: number,
  longitude: number,
): MapPin[] {
  return pins.filter(
    (pin) => pin.latitude === latitude && pin.longitude === longitude,
  );
}

export function ufChoropleth(cases: readonly MetricsCase[]): SeriesResult {
  const counts = new Map<string, number>(BRAZIL_UFS.map((uf) => [uf, 0]));
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of cases) {
    const reason = ufExclusion(record);
    reasons.push(reason);
    if (reason !== null) continue;
    const uf = caseUf(record);
    if (uf === null) continue;
    counts.set(uf, (counts.get(uf) ?? 0) + 1);
  }
  const { unknownCount, excluded } = collectReasons(reasons);
  return {
    buckets: BRAZIL_UFS.map((uf) => ({ key: uf, count: counts.get(uf) ?? 0 })),
    unknownCount,
    excluded,
    total: cases.length,
    denominator: cases.length - unknownCount,
  };
}

export function casePins(cases: readonly MetricsCase[]): {
  pins: MapPin[];
  unknownCount: number;
  excluded: ExcludedGroup[];
} {
  const pins: MapPin[] = [];
  const reasons: Array<ExclusionReason | null> = [];
  for (const record of cases) {
    if (!hasUsableCoordinates(record)) {
      reasons.push("missingCoordinates");
      continue;
    }
    reasons.push(null);
    pins.push({
      slug: record.slug,
      title: record.title,
      latitude: record.coordinates.latitude,
      longitude: record.coordinates.longitude,
    });
  }
  const { unknownCount, excluded } = collectReasons(reasons);
  return { pins, unknownCount, excluded };
}

export function ufMapResult(cases: readonly MetricsCase[]): UfMapResult {
  const choropleth = ufChoropleth(cases);
  const pinResult = casePins(cases);
  return {
    buckets: choropleth.buckets,
    pins: pinResult.pins,
    ufExcluded: choropleth.excluded,
    pinExcluded: pinResult.excluded,
    unknownCount: choropleth.unknownCount,
    pinUnknownCount: pinResult.unknownCount,
    total: choropleth.total,
    denominator: choropleth.denominator,
  };
}

export function colorLevel(count: number, maxCount: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || maxCount <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((count / maxCount) * 4))) as 1 | 2 | 3 | 4;
}
