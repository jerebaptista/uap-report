import type { MapPoint } from "@/domain";

// Synthetic data for tests only. Every case sits in the Gulf of Guinea near 0°N 0°E
// (open sea) and is titled as a fixture, so none of it can pass for a real report.
const base = {
  occurredOn: "2000-01-01",
  datePrecision: "YEAR",
  occurredYear: 2000,
  uncertaintyRadiusM: null,
  locationPrecision: "EXACT_SITE",
  adminLevel1: null,
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: null,
} as const;

export const FIXTURE_NEARBY_A: MapPoint = {
  ...base,
  id: "00000000-0000-4000-8000-000000000001",
  slug: "fixture-nearby-a",
  title: "FIXTURE nearby A (not a real case)",
  latitude: 0.001,
  longitude: 0.001,
  uncertaintyRadiusM: 150,
  adminLevel1: "MG",
  adminLevel2: "Cidade Teste Gama",
  ibgeMunicipalityCode: "0000003",
  placeName: "Cidade Teste Gama",
};

export const FIXTURE_NEARBY_B: MapPoint = {
  ...base,
  id: "00000000-0000-4000-8000-000000000002",
  slug: "fixture-nearby-b",
  title: "FIXTURE nearby B (not a real case)",
  latitude: 0.002,
  longitude: 0.002,
  locationPrecision: "NEIGHBORHOOD",
  uncertaintyRadiusM: 5_000,
  adminLevel1: "SP",
  adminLevel2: "Cidade Teste Beta",
  ibgeMunicipalityCode: "0000002",
  placeName: "Cidade Teste Beta",
};

export const FIXTURE_FAR: MapPoint = {
  ...base,
  id: "00000000-0000-4000-8000-000000000003",
  slug: "fixture-far",
  title: "FIXTURE far away (not a real case)",
  latitude: 5,
  longitude: 5,
  locationPrecision: "STATE_CENTROID",
  uncertaintyRadiusM: 250_000,
  adminLevel1: "MG",
  placeName: "Minas Gerais",
};

export const FIXTURE_SHARED_A: MapPoint = {
  ...base,
  id: "00000000-0000-4000-8000-000000000004",
  slug: "fixture-shared-a",
  title: "FIXTURE shared centroid A (not a real case)",
  latitude: -5,
  longitude: -5,
  locationPrecision: "CITY_CENTROID",
  uncertaintyRadiusM: 25_000,
  adminLevel1: "MG",
  adminLevel2: "Cidade Teste Alfa",
  ibgeMunicipalityCode: "0000001",
  placeName: "Cidade Teste Alfa",
};

export const FIXTURE_SHARED_B: MapPoint = {
  ...FIXTURE_SHARED_A,
  id: "00000000-0000-4000-8000-000000000005",
  slug: "fixture-shared-b",
  title: "FIXTURE shared centroid B (not a real case)",
};

export const FIXTURE_NO_RADIUS: MapPoint = {
  ...base,
  id: "00000000-0000-4000-8000-000000000006",
  slug: "fixture-no-radius",
  title: "FIXTURE without radius (not a real case)",
  latitude: 10,
  longitude: -10,
  locationPrecision: "UNKNOWN",
  uncertaintyRadiusM: null,
};

export const FIXTURE_POINTS: MapPoint[] = [
  FIXTURE_NEARBY_A,
  FIXTURE_NEARBY_B,
  FIXTURE_FAR,
  FIXTURE_SHARED_A,
  FIXTURE_SHARED_B,
  FIXTURE_NO_RADIUS,
];
