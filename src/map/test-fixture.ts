import type { MapPoint } from "@/domain";

// Synthetic data for tests only. Every case sits in the Gulf of Guinea near 0°N 0°E
// (open sea) and is titled as a fixture, so none of it can pass for a real report.
const base = {
  occurredYear: 2000,
  uncertaintyRadiusM: null,
  locationPrecision: "EXACT_SITE",
} as const;

export const FIXTURE_NEARBY_A: MapPoint = {
  ...base,
  slug: "fixture-nearby-a",
  title: "FIXTURE nearby A (not a real case)",
  latitude: 0.001,
  longitude: 0.001,
  uncertaintyRadiusM: 150,
};

export const FIXTURE_NEARBY_B: MapPoint = {
  ...base,
  slug: "fixture-nearby-b",
  title: "FIXTURE nearby B (not a real case)",
  latitude: 0.002,
  longitude: 0.002,
  locationPrecision: "NEIGHBORHOOD",
  uncertaintyRadiusM: 5_000,
};

export const FIXTURE_FAR: MapPoint = {
  ...base,
  slug: "fixture-far",
  title: "FIXTURE far away (not a real case)",
  latitude: 5,
  longitude: 5,
  locationPrecision: "STATE_CENTROID",
  uncertaintyRadiusM: 250_000,
};

export const FIXTURE_SHARED_A: MapPoint = {
  ...base,
  slug: "fixture-shared-a",
  title: "FIXTURE shared centroid A (not a real case)",
  latitude: -5,
  longitude: -5,
  locationPrecision: "CITY_CENTROID",
  uncertaintyRadiusM: 25_000,
};

export const FIXTURE_SHARED_B: MapPoint = {
  ...FIXTURE_SHARED_A,
  slug: "fixture-shared-b",
  title: "FIXTURE shared centroid B (not a real case)",
};

export const FIXTURE_NO_RADIUS: MapPoint = {
  ...base,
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
