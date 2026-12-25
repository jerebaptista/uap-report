import type { MetricsCase } from "@/domain";
import { normalizePlaceName } from "@/geo/normalize";

import type { ExcludedGroup, ExclusionReason } from "./aggregate";
import { caseUf } from "./regions";

export const CITY_RANKING_TOP = 10;

const collator = new Intl.Collator("pt-BR");

export type CityRankingBucket = {
  key: string;
  filterValue: string;
  municipality: string | null;
  uf: string | null;
  countryCode: string;
  count: number;
};

export type CityRankingResult = {
  buckets: CityRankingBucket[];
  unknownCount: number;
  excluded: ExcludedGroup[];
  total: number;
  denominator: number;
};

type RankingGroup = {
  key: string;
  filterValue: string;
  names: string[];
  uf: string | null;
  countryCode: string;
  count: number;
};

function isIbgeCode(code: string | null): code is string {
  return code !== null && /^\d{7}$/.test(code);
}

function rankingKey(record: MetricsCase): string | null {
  if (isIbgeCode(record.ibgeMunicipalityCode)) return record.ibgeMunicipalityCode;
  if (record.countryCode !== "BR" && record.adminLevel2 !== null) {
    return `place:${record.countryCode}:${normalizePlaceName(record.adminLevel2)}`;
  }
  return null;
}

function exclusionReason(record: MetricsCase): ExclusionReason | null {
  if (rankingKey(record) !== null) return null;
  if (record.countryCode !== "BR") return "outsideBrazil";
  return "missingCity";
}

function pickName(names: readonly string[]): string | null {
  if (names.length === 0) return null;
  return [...new Set(names)].sort((left, right) => collator.compare(left, right))[0] ?? null;
}

function sortLabel(bucket: CityRankingBucket): string {
  return bucket.municipality ?? bucket.key;
}

export function cityRanking(cases: readonly MetricsCase[]): CityRankingResult {
  const groups = new Map<string, RankingGroup>();
  const reasons: Array<ExclusionReason | null> = [];

  for (const record of cases) {
    const reason = exclusionReason(record);
    reasons.push(reason);
    if (reason !== null) continue;
    const key = rankingKey(record);
    if (key === null) continue;

    const existing = groups.get(key);
    if (existing) {
      existing.count += 1;
      if (record.adminLevel2 !== null) existing.names.push(record.adminLevel2);
      if (existing.uf === null) existing.uf = caseUf(record);
      continue;
    }

    groups.set(key, {
      key,
      filterValue: isIbgeCode(record.ibgeMunicipalityCode)
        ? record.ibgeMunicipalityCode
        : (record.adminLevel2 ?? key),
      names: record.adminLevel2 !== null ? [record.adminLevel2] : [],
      uf: caseUf(record),
      countryCode: record.countryCode,
      count: 1,
    });
  }

  const counts = new Map<ExclusionReason, number>();
  let unknownCount = 0;
  for (const reason of reasons) {
    if (reason === null) continue;
    unknownCount += 1;
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }

  const buckets = [...groups.values()]
    .map((group) => ({
      key: group.key,
      filterValue: isIbgeCode(group.filterValue)
        ? group.filterValue
        : (pickName(group.names) ?? group.filterValue),
      municipality: pickName(group.names),
      uf: group.uf,
      countryCode: group.countryCode,
      count: group.count,
    }))
    .sort((left, right) => {
      if (right.count !== left.count) return right.count - left.count;
      const byLabel = collator.compare(sortLabel(left), sortLabel(right));
      if (byLabel !== 0) return byLabel;
      return collator.compare(left.key, right.key);
    });

  return {
    buckets,
    unknownCount,
    excluded: [...counts.entries()].map(([reason, count]) => ({ reason, count })),
    total: cases.length,
    denominator: cases.length - unknownCount,
  };
}

export function topCityRanking(
  buckets: readonly CityRankingBucket[],
  showAll: boolean,
): CityRankingBucket[] {
  if (showAll || buckets.length <= CITY_RANKING_TOP) return [...buckets];
  return buckets.slice(0, CITY_RANKING_TOP);
}
