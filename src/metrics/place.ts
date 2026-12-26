import type { MetricsCase } from "@/domain";
import { normalizePlaceName } from "@/geo/normalize";

import { caseUf } from "./regions";

type PlaceFields = Pick<
  MetricsCase,
  "adminLevel2" | "ibgeMunicipalityCode" | "placeName"
>;

type ScopedPlaceFields = PlaceFields &
  Pick<MetricsCase, "countryCode" | "adminLevel1">;

// Same rule as the map: a state centroid can carry the state name in placeName,
// so a city is only named when the case has a municipality.
export function usableAdminLevel2(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function metricsCityName(record: PlaceFields): string | null {
  const adminLevel2 = usableAdminLevel2(record.adminLevel2);
  if (adminLevel2 !== null) return adminLevel2;
  return record.ibgeMunicipalityCode !== null ? record.placeName : null;
}

export function scopedCityFilter(record: ScopedPlaceFields): string | null {
  if (record.ibgeMunicipalityCode !== null && /^\d{7}$/.test(record.ibgeMunicipalityCode)) {
    return record.ibgeMunicipalityCode;
  }
  const name = usableAdminLevel2(record.adminLevel2);
  if (name === null) return null;
  const uf = caseUf(record) ?? "";
  return `${record.countryCode}|${uf}|${normalizePlaceName(name)}`;
}

function parseScopedCity(
  city: string,
): { countryCode: string; uf: string; name: string } | null {
  const match = /^([A-Z]{2})\|([A-Z]{2})?\|(.+)$/.exec(city);
  if (!match) return null;
  return { countryCode: match[1], uf: match[2] ?? "", name: match[3] };
}

export function matchesCity(record: ScopedPlaceFields, city: string): boolean {
  if (/^\d{7}$/.test(city)) return record.ibgeMunicipalityCode === city;
  const scoped = parseScopedCity(city);
  if (scoped !== null) {
    if (record.countryCode !== scoped.countryCode) return false;
    if (scoped.uf !== "" && caseUf(record) !== scoped.uf) return false;
    const name = metricsCityName(record);
    if (name === null) return false;
    return normalizePlaceName(name) === normalizePlaceName(scoped.name);
  }
  const name = metricsCityName(record);
  if (name === null) return false;
  return normalizePlaceName(name) === normalizePlaceName(city);
}

export function cityMenuValue(record: ScopedPlaceFields): string | null {
  return scopedCityFilter(record) ?? metricsCityName(record);
}

export function cityFilterMatches(
  cases: readonly ScopedPlaceFields[],
  selected: string,
  option: string,
): boolean {
  if (normalizePlaceName(selected) === normalizePlaceName(option)) return true;
  return cases.some(
    (record) => matchesCity(record, selected) && matchesCity(record, option),
  );
}

export function cityChipLabel(
  cases: readonly ScopedPlaceFields[],
  value: string,
): string {
  if (/^\d{7}$/.test(value)) {
    const named = cases.find(
      (record) =>
        record.ibgeMunicipalityCode === value && usableAdminLevel2(record.adminLevel2) !== null,
    );
    return usableAdminLevel2(named?.adminLevel2) ?? value;
  }
  const scoped = parseScopedCity(value);
  if (scoped === null) return value;
  const named = cases.find(
    (record) => matchesCity(record, value) && usableAdminLevel2(record.adminLevel2) !== null,
  );
  const name = usableAdminLevel2(named?.adminLevel2) ?? scoped.name;
  if (scoped.uf !== "") return `${name} (${scoped.uf})`;
  return `${name} (${scoped.countryCode})`;
}

export function matchesQuery(record: MetricsCase, query: string): boolean {
  const needle = normalizePlaceName(query);
  if (needle === "") return true;
  const haystacks = [
    record.title,
    record.slug,
    record.caseCode ?? "",
    metricsCityName(record) ?? "",
    record.adminLevel1 ?? "",
  ];
  return haystacks.some((value) => normalizePlaceName(value).includes(needle));
}
