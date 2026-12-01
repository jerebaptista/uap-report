import { normalizePlaceName } from "./normalize";
import type {
  GeoGazetteer,
  GeoMunicipalityRecord,
  GeoStateRecord,
} from "./types";

export const CITY_UNCERTAINTY_RADIUS_M = 15_000;
export const STATE_UNCERTAINTY_RADIUS_M = 250_000;

export interface GeoLookup {
  findMunicipalities(
    nameNormalized: string,
    uf: string | null,
  ): Promise<GeoMunicipalityRecord[]>;
  findState(normalizedKey: string): Promise<GeoStateRecord | null>;
}

export interface GeocodeQuery {
  municipality?: string | null;
  state?: string | null;
}

export interface GeocodeCandidate {
  ibgeCode: string;
  name: string;
  uf: string;
  latitude: number;
  longitude: number;
}

export type GeocodeResult =
  | {
      status: "matched";
      point: { latitude: number; longitude: number };
      locationPrecision: "CITY_CENTROID" | "STATE_CENTROID";
      uncertaintyRadiusM: number;
      geocodeSource: "IBGE_CENTROID";
      uf: string;
      ibgeMunicipalityCode: string | null;
      placeName: string;
    }
  | { status: "ambiguous"; candidates: GeocodeCandidate[] }
  | {
      status: "not_found";
      reason: "empty_query" | "state_not_found" | "municipality_not_found";
    };

function compareCandidates(a: GeocodeCandidate, b: GeocodeCandidate): number {
  return (
    a.uf.localeCompare(b.uf) ||
    a.name.localeCompare(b.name) ||
    a.ibgeCode.localeCompare(b.ibgeCode)
  );
}

export function createInMemoryGeoLookup(gazetteer: GeoGazetteer): GeoLookup {
  return {
    async findMunicipalities(nameNormalized, uf) {
      return gazetteer.municipalities.filter(
        (municipality) =>
          municipality.nameNormalized === nameNormalized &&
          (uf === null || municipality.uf === uf),
      );
    },
    async findState(normalizedKey) {
      return (
        gazetteer.states.find(
          (state) =>
            state.nameNormalized === normalizedKey ||
            normalizePlaceName(state.abbreviation) === normalizedKey,
        ) ?? null
      );
    },
  };
}

export function createGeocoder(lookup: GeoLookup) {
  return async function geocode(query: GeocodeQuery): Promise<GeocodeResult> {
    const municipalityKey = normalizePlaceName(query.municipality ?? "");
    const stateKey = normalizePlaceName(query.state ?? "");
    if (municipalityKey === "" && stateKey === "") {
      return { status: "not_found", reason: "empty_query" };
    }

    const state = stateKey === "" ? null : await lookup.findState(stateKey);
    if (stateKey !== "" && state === null) {
      return { status: "not_found", reason: "state_not_found" };
    }

    if (municipalityKey === "") {
      if (state === null) return { status: "not_found", reason: "empty_query" };
      return {
        status: "matched",
        point: { latitude: state.latitude, longitude: state.longitude },
        locationPrecision: "STATE_CENTROID",
        uncertaintyRadiusM: STATE_UNCERTAINTY_RADIUS_M,
        geocodeSource: "IBGE_CENTROID",
        uf: state.abbreviation,
        ibgeMunicipalityCode: null,
        placeName: state.name,
      };
    }

    const matches = await lookup.findMunicipalities(
      municipalityKey,
      state?.abbreviation ?? null,
    );
    if (matches.length === 0) {
      return { status: "not_found", reason: "municipality_not_found" };
    }
    if (matches.length > 1) {
      const candidates = matches
        .map(({ ibgeCode, name, uf, latitude, longitude }) => ({
          ibgeCode,
          name,
          uf,
          latitude,
          longitude,
        }))
        .sort(compareCandidates);
      return { status: "ambiguous", candidates };
    }

    const [match] = matches;
    return {
      status: "matched",
      point: { latitude: match.latitude, longitude: match.longitude },
      locationPrecision: "CITY_CENTROID",
      uncertaintyRadiusM: CITY_UNCERTAINTY_RADIUS_M,
      geocodeSource: "IBGE_CENTROID",
      uf: match.uf,
      ibgeMunicipalityCode: match.ibgeCode,
      placeName: match.name,
    };
  };
}
