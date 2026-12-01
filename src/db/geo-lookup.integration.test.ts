// @vitest-environment node
import { afterAll, beforeAll, expect, it } from "vitest";

import { createGeocoder, createInMemoryGeoLookup } from "@/geo/geocoder";
import type { GeoGazetteer } from "@/geo/types";

import type { Database } from "./client";
import { createPostgresGeoLookup } from "./geo-lookup";
import { createTestDatabase, describeWithDatabase, truncateGazetteer } from "./testing";

const gazetteer: GeoGazetteer = {
  states: [
    { ibgeCode: "22", abbreviation: "PI", name: "Piauí", nameNormalized: "piaui", latitude: -7.7183, longitude: -42.7289 },
    { ibgeCode: "31", abbreviation: "MG", name: "Minas Gerais", nameNormalized: "minas gerais", latitude: -18.5122, longitude: -44.555 },
    { ibgeCode: "35", abbreviation: "SP", name: "São Paulo", nameNormalized: "sao paulo", latitude: -22.2638, longitude: -48.7329 },
    { ibgeCode: "43", abbreviation: "RS", name: "Rio Grande do Sul", nameNormalized: "rio grande do sul", latitude: -30.0346, longitude: -53.2181 },
  ],
  municipalities: [
    { ibgeCode: "2201903", name: "Bom Jesus", nameNormalized: "bom jesus", uf: "PI", latitude: -9.0712, longitude: -44.3586 },
    { ibgeCode: "3107109", name: "Boa Esperança", nameNormalized: "boa esperanca", uf: "MG", latitude: -21.0951, longitude: -45.5661 },
    { ibgeCode: "3170701", name: "Varginha", nameNormalized: "varginha", uf: "MG", latitude: -21.5513, longitude: -45.4341 },
    { ibgeCode: "3550308", name: "São Paulo", nameNormalized: "sao paulo", uf: "SP", latitude: -23.5329, longitude: -46.6395 },
    { ibgeCode: "4302402", name: "Bom Jesus", nameNormalized: "bom jesus", uf: "RS", latitude: -28.6697, longitude: -50.4295 },
  ],
};

const queries = [
  { municipality: "Varginha" },
  { municipality: "VARGINHA", state: "mg" },
  { municipality: "Boa Esperanca", state: "Minas Gerais" },
  { municipality: "São Paulo", state: "SP" },
  { state: "São Paulo" },
  { municipality: "Bom Jesus" },
  { municipality: "Bom Jesus", state: "RS" },
  { municipality: "Varginha", state: "SP" },
  { municipality: "Atlantida" },
  { state: "XX" },
  {},
];

describeWithDatabase("createPostgresGeoLookup", () => {
  let db: Database;

  beforeAll(async () => {
    db = createTestDatabase();
    await truncateGazetteer(db);
    for (const state of gazetteer.states) {
      await db.$executeRaw`
        INSERT INTO geo_states_br (ibge_code, abbreviation, name, name_normalized, centroid)
        VALUES (${state.ibgeCode}, ${state.abbreviation}, ${state.name}, ${state.nameNormalized},
                ST_SetSRID(ST_MakePoint(${state.longitude}::float8, ${state.latitude}::float8), 4326)::geography)`;
    }
    for (const city of gazetteer.municipalities) {
      await db.$executeRaw`
        INSERT INTO geo_municipalities_br (ibge_code, name, name_normalized, uf, centroid)
        VALUES (${city.ibgeCode}, ${city.name}, ${city.nameNormalized}, ${city.uf},
                ST_SetSRID(ST_MakePoint(${city.longitude}::float8, ${city.latitude}::float8), 4326)::geography)`;
    }
  });

  afterAll(async () => {
    await truncateGazetteer(db);
    await db.$disconnect();
  });

  it("reads centroids back with ST_X and ST_Y", async () => {
    const lookup = createPostgresGeoLookup(db);
    expect(await lookup.findMunicipalities("varginha", "MG")).toEqual([gazetteer.municipalities[2]]);
    expect(await lookup.findState("mg")).toEqual(gazetteer.states[1]);
    expect(await lookup.findState("sao paulo")).toEqual(gazetteer.states[2]);
    expect(await lookup.findState("rio de janeiro")).toBeNull();
  });

  it.each(queries)("geocodes %o exactly like the in-memory lookup", async (query) => {
    const fromDatabase = createGeocoder(createPostgresGeoLookup(db));
    const fromMemory = createGeocoder(createInMemoryGeoLookup(gazetteer));
    expect(await fromDatabase(query)).toEqual(await fromMemory(query));
  });
});
