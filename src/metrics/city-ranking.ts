import type { MetricsCase } from "@/domain";
import { normalizePlaceName } from "@/geo/normalize";

import type { ExcludedGroup, ExclusionReason } from "./aggregate";
import { scopedCityFilter, usableAdminLevel2 } from "./place";
import { caseUf } from "./regions";

export const CITY_RANKING_TOP = 10;

const collator = new Intl.Collator("pt-BR");

export type MunicipalityLabel = {
  name: string;
  uf: string;
};

export type MunicipalityLabelMap = ReadonlyMap<string, MunicipalityLabel>;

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
  const name = usableAdminLevel2(record.adminLevel2);
  if (name === null) return null;
  const uf = caseUf(record) ?? "";
  return `place:${record.countryCode}:${uf}:${normalizePlaceName(name)}`;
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

// Brazilian IBGE groups: geo_municipalities_br -> admin_level_2 -> IBGE code.
// International groups keep the admin_level_2 / country fallback already in the bucket.
function resolveBucketLabel(
  group: RankingGroup,
  municipalityLabels: MunicipalityLabelMap,
): Pick<CityRankingBucket, "municipality" | "uf"> {
  if (isIbgeCode(group.key)) {
    const fromGeo = municipalityLabels.get(group.key);
    if (fromGeo !== undefined) {
      return { municipality: fromGeo.name, uf: fromGeo.uf };
    }
  }
  return {
    municipality: pickName(group.names),
    uf: group.uf,
  };
}

export function cityRanking(
  cases: readonly MetricsCase[],
  municipalityLabels: MunicipalityLabelMap = new Map(),
): CityRankingResult {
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
      const name = usableAdminLevel2(record.adminLevel2);
      if (name !== null) existing.names.push(name);
      if (existing.uf === null) existing.uf = caseUf(record);
      continue;
    }

    const name = usableAdminLevel2(record.adminLevel2);
    groups.set(key, {
      key,
      filterValue: scopedCityFilter(record) ?? key,
      names: name !== null ? [name] : [],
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
    .map((group) => {
      const label = resolveBucketLabel(group, municipalityLabels);
      return {
        key: group.key,
        filterValue: group.filterValue,
        municipality: label.municipality,
        uf: label.uf,
        countryCode: group.countryCode,
        count: group.count,
      };
    })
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
