import type { DatePrecision, LocationPrecision, MapPoint } from "@/domain";
import { normalizePlaceName } from "@/geo/normalize";

// The same filters the case repository answers (CaseFilters): UF, date precision and
// location precision. The year period lives in the timeline. An empty list means "any".
export type CaseFilterState = {
  query: string;
  uf: string | null;
  datePrecisions: readonly DatePrecision[];
  locationPrecisions: readonly LocationPrecision[];
};

export const EMPTY_FILTERS: CaseFilterState = {
  query: "",
  uf: null,
  datePrecisions: [],
  locationPrecisions: [],
};

type PlacePoint = Pick<
  MapPoint,
  "adminLevel1" | "adminLevel2" | "ibgeMunicipalityCode" | "placeName"
>;

// A municipality is only named when the case carries one: either the text given at
// ingestion (adminLevel2) or the IBGE gazetteer name that the geocoder stored with its
// municipality code. A state centroid also has a placeName, but that is the state.
export function getMunicipalityName(point: PlacePoint): string | null {
  if (point.adminLevel2 !== null) return point.adminLevel2;
  return point.ibgeMunicipalityCode !== null ? point.placeName : null;
}

export function hasActiveFilters(state: CaseFilterState): boolean {
  return (
    normalizePlaceName(state.query) !== "" ||
    state.uf !== null ||
    state.datePrecisions.length > 0 ||
    state.locationPrecisions.length > 0
  );
}

// Names are compared the way the IBGE geocoder compares them (accents, case, hyphens
// and spacing ignored), so "sao paulo" finds "São Paulo". The query has to start a
// word of the name: "rio" finds "Rio de Janeiro" but "ana" does not find "Goiânia".
function matchesCity(point: PlacePoint, normalizedQuery: string): boolean {
  const name = getMunicipalityName(point);
  if (name === null) return false;
  const normalizedName = normalizePlaceName(name);
  return (
    normalizedName.startsWith(normalizedQuery) ||
    normalizedName.includes(` ${normalizedQuery}`)
  );
}

export function applyCaseFilters<T extends PlacePoint & Pick<MapPoint, "datePrecision" | "locationPrecision">>(
  points: readonly T[],
  state: CaseFilterState,
): T[] {
  const query = normalizePlaceName(state.query);
  return points.filter(
    (point) =>
      (query === "" || matchesCity(point, query)) &&
      (state.uf === null || point.adminLevel1 === state.uf) &&
      (state.datePrecisions.length === 0 ||
        state.datePrecisions.includes(point.datePrecision)) &&
      (state.locationPrecisions.length === 0 ||
        state.locationPrecisions.includes(point.locationPrecision)),
  );
}

// Only states that have at least one case are offered, so a choice never empties the map.
export function listStates(points: readonly Pick<MapPoint, "adminLevel1">[]): string[] {
  const states = new Set<string>();
  for (const { adminLevel1 } of points) {
    if (adminLevel1 !== null) states.add(adminLevel1);
  }
  return [...states].sort((a, b) => a.localeCompare(b));
}
