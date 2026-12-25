import type { MetricsCase } from "@/domain";
import { normalizePlaceName } from "@/geo/normalize";

type PlaceFields = Pick<
  MetricsCase,
  "adminLevel2" | "ibgeMunicipalityCode" | "placeName"
>;

// Same rule as the map: a state centroid can carry the state name in placeName,
// so a city is only named when the case has a municipality.
export function metricsCityName(record: PlaceFields): string | null {
  if (record.adminLevel2 !== null) return record.adminLevel2;
  return record.ibgeMunicipalityCode !== null ? record.placeName : null;
}

export function matchesCity(record: PlaceFields, city: string): boolean {
  if (/^\d{7}$/.test(city)) return record.ibgeMunicipalityCode === city;
  const name = metricsCityName(record);
  if (name === null) return false;
  return normalizePlaceName(name) === normalizePlaceName(city);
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
