// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  CITY_UNCERTAINTY_RADIUS_M,
  STATE_UNCERTAINTY_RADIUS_M,
  createGeocoder,
  createInMemoryGeoLookup,
} from "./geocoder";
import { normalizePlaceName } from "./normalize";
import type { GeoGazetteer } from "./types";

function state(ibgeCode: string, abbreviation: string, name: string, latitude: number, longitude: number) {
  return { ibgeCode, abbreviation, name, nameNormalized: normalizePlaceName(name), latitude, longitude };
}

function municipality(ibgeCode: string, name: string, uf: string, latitude: number, longitude: number) {
  return { ibgeCode, name, nameNormalized: normalizePlaceName(name), uf, latitude, longitude };
}

const gazetteer: GeoGazetteer = {
  states: [
    state("25", "PB", "Paraíba", -7.1211, -36.8327),
    state("31", "MG", "Minas Gerais", -18.4562, -44.6734),
    state("35", "SP", "São Paulo", -22.2635, -48.734),
    state("24", "RN", "Rio Grande do Norte", -5.8127, -36.6746),
  ],
  municipalities: [
    municipality("3550308", "São Paulo", "SP", -23.6501, -46.6481),
    municipality("3509502", "Campinas", "SP", -22.8838, -47.0438),
    municipality("3530706", "Mogi Guaçu", "SP", -22.2321, -47.029),
    municipality("2502201", "Bom Jesus", "PB", -6.8228, -38.6302),
    municipality("2401701", "Bom Jesus", "RN", -6.0008, -35.5908),
    municipality("3106200", "Belo Horizonte", "MG", -19.9027, -43.96),
  ],
};

const geocode = createGeocoder(createInMemoryGeoLookup(gazetteer));

describe("normalizePlaceName", () => {
  it("drops accents, case, extra spaces and unifies hyphens and apostrophes", () => {
    expect(normalizePlaceName("  São   PAULO ")).toBe("sao paulo");
    expect(normalizePlaceName("Mogi-Guaçu")).toBe("mogi guacu");
    expect(normalizePlaceName("Alta Floresta D\u2019Oeste")).toBe("alta floresta d'oeste");
  });
});

describe("geocode", () => {
  it("matches a municipality with its state as a city centroid", async () => {
    expect(await geocode({ municipality: "Campinas", state: "SP" })).toEqual({
      status: "matched",
      point: { latitude: -22.8838, longitude: -47.0438 },
      locationPrecision: "CITY_CENTROID",
      uncertaintyRadiusM: CITY_UNCERTAINTY_RADIUS_M,
      geocodeSource: "IBGE_CENTROID",
      uf: "SP",
      ibgeMunicipalityCode: "3509502",
      placeName: "Campinas",
    });
    expect(CITY_UNCERTAINTY_RADIUS_M).toBe(15_000);
  });

  it("matches regardless of accents, case and spacing", async () => {
    const expected = await geocode({ municipality: "Mogi Guaçu", state: "SP" });
    expect(expected.status).toBe("matched");
    for (const municipalityName of ["mogi guacu", "MOGI GUAÇU", "Mogi-Guaçu", "  mogi   guacu "]) {
      expect(await geocode({ municipality: municipalityName, state: "sp" })).toEqual(expected);
    }
  });

  it("accepts the state as abbreviation or full name, with or without accents", async () => {
    const byAbbreviation = await geocode({ municipality: "Bom Jesus", state: "pb" });
    expect(byAbbreviation.status).toBe("matched");
    expect(await geocode({ municipality: "Bom Jesus", state: "Paraiba" })).toEqual(byAbbreviation);
    expect(await geocode({ municipality: "Bom Jesus", state: "PARAÍBA" })).toEqual(byAbbreviation);
  });

  it("matches a unique municipality name without a state", async () => {
    const result = await geocode({ municipality: "Belo Horizonte" });
    expect(result).toMatchObject({ status: "matched", uf: "MG", ibgeMunicipalityCode: "3106200" });
  });

  it("returns every candidate for a homonym without a state, never picking one", async () => {
    expect(await geocode({ municipality: "bom jesus" })).toEqual({
      status: "ambiguous",
      candidates: [
        { ibgeCode: "2502201", name: "Bom Jesus", uf: "PB", latitude: -6.8228, longitude: -38.6302 },
        { ibgeCode: "2401701", name: "Bom Jesus", uf: "RN", latitude: -6.0008, longitude: -35.5908 },
      ],
    });
  });

  it("orders ambiguous candidates the same way whatever the gazetteer order", async () => {
    const reversed = createGeocoder(
      createInMemoryGeoLookup({
        ...gazetteer,
        municipalities: [...gazetteer.municipalities].reverse(),
      }),
    );
    expect(await reversed({ municipality: "Bom Jesus" })).toEqual(
      await geocode({ municipality: "Bom Jesus" }),
    );
  });

  it("falls back to the state centroid when only the state is given", async () => {
    expect(await geocode({ state: "MG" })).toEqual({
      status: "matched",
      point: { latitude: -18.4562, longitude: -44.6734 },
      locationPrecision: "STATE_CENTROID",
      uncertaintyRadiusM: STATE_UNCERTAINTY_RADIUS_M,
      geocodeSource: "IBGE_CENTROID",
      uf: "MG",
      ibgeMunicipalityCode: null,
      placeName: "Minas Gerais",
    });
    expect(STATE_UNCERTAINTY_RADIUS_M).toBe(250_000);
    expect(await geocode({ municipality: "  ", state: "Minas Gerais" })).toMatchObject({
      status: "matched",
      locationPrecision: "STATE_CENTROID",
    });
  });

  it("reports a missing municipality instead of falling back to the state", async () => {
    expect(await geocode({ municipality: "Atlantida", state: "SP" })).toEqual({
      status: "not_found",
      reason: "municipality_not_found",
    });
    expect(await geocode({ municipality: "Campinas", state: "MG" })).toEqual({
      status: "not_found",
      reason: "municipality_not_found",
    });
  });

  it("reports an unknown state and an empty query", async () => {
    expect(await geocode({ municipality: "Campinas", state: "ZZ" })).toEqual({
      status: "not_found",
      reason: "state_not_found",
    });
    expect(await geocode({})).toEqual({ status: "not_found", reason: "empty_query" });
    expect(await geocode({ municipality: " ", state: null })).toEqual({
      status: "not_found",
      reason: "empty_query",
    });
  });

  it("is deterministic: the same input always gives the same output", async () => {
    const query = { municipality: "Campinas", state: "SP" };
    const first = await geocode(query);
    const results = await Promise.all(Array.from({ length: 50 }, () => geocode(query)));
    for (const result of results) expect(result).toEqual(first);
    const fresh = createGeocoder(createInMemoryGeoLookup(gazetteer));
    expect(await fresh(query)).toEqual(first);
  });
});
