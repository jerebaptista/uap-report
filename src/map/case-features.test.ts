// @vitest-environment node
import Supercluster from "supercluster";
import { describe, expect, it } from "vitest";

import {
  CLUSTER_MAX_ZOOM,
  CLUSTER_RADIUS_PX,
  formatUncertaintyRadius,
  shareExactPosition,
  toCaseFeatureCollection,
  toUncertaintyFeatureCollection,
  uncertaintyCircle,
} from "./case-features";
import {
  FIXTURE_FAR,
  FIXTURE_NEARBY_A,
  FIXTURE_NO_RADIUS,
  FIXTURE_POINTS,
  FIXTURE_SHARED_A,
  FIXTURE_SHARED_B,
} from "./test-fixture";

const EARTH_RADIUS_M = 6_371_008.8;

function haversineM(a: [number, number], b: [number, number]): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const [lonA, latA] = a;
  const [lonB, latB] = b;
  const h =
    Math.sin(rad(latB - latA) / 2) ** 2 +
    Math.cos(rad(latA)) * Math.cos(rad(latB)) * Math.sin(rad(lonB - lonA) / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

describe("uncertaintyCircle", () => {
  it.each([
    { latitude: 0, longitude: 0, radiusM: 25_000 },
    { latitude: -15, longitude: -50, radiusM: 250_000 },
    { latitude: 60, longitude: 10, radiusM: 5_000 },
  ])("keeps every vertex $radiusM m from the center at $latitude", (center) => {
    const polygon = uncertaintyCircle(center, center.radiusM);
    for (const vertex of polygon.coordinates[0]) {
      const distance = haversineM([center.longitude, center.latitude], [
        vertex[0],
        vertex[1],
      ]);
      expect(distance).toBeCloseTo(center.radiusM, -1);
    }
  });

  it("closes the ring with the requested number of steps", () => {
    const [ring] = uncertaintyCircle({ latitude: 0, longitude: 0 }, 1000, 16).coordinates;
    expect(ring).toHaveLength(17);
    expect(ring[0]).toEqual(ring[16]);
  });
});

describe("feature collections", () => {
  it("stores coordinates as [longitude, latitude] with the case properties", () => {
    const [feature] = toCaseFeatureCollection([FIXTURE_FAR]).features;
    expect(feature.geometry.coordinates).toEqual([FIXTURE_FAR.longitude, FIXTURE_FAR.latitude]);
    expect(feature.properties).toEqual({
      id: FIXTURE_FAR.id,
      slug: FIXTURE_FAR.slug,
      title: FIXTURE_FAR.title,
      occurredOn: "2000-01-01",
      datePrecision: "YEAR",
      occurredYear: FIXTURE_FAR.occurredYear,
      locationPrecision: "STATE_CENTROID",
      uncertaintyRadiusM: 250_000,
      adminLevel1: "MG",
      adminLevel2: null,
      ibgeMunicipalityCode: null,
      placeName: "Minas Gerais",
    });
  });

  it("draws a circle only for cases that have an uncertainty radius", () => {
    const { features } = toUncertaintyFeatureCollection(FIXTURE_POINTS);
    expect(features).toHaveLength(FIXTURE_POINTS.length - 1);
    expect(features.map((feature) => feature.properties.slug)).not.toContain(
      FIXTURE_NO_RADIUS.slug,
    );
    expect(toUncertaintyFeatureCollection([{ ...FIXTURE_FAR, uncertaintyRadiusM: 0 }]).features).toEqual(
      [],
    );
  });

  it("sizes each circle from the case radius, not from its precision label", () => {
    const [feature] = toUncertaintyFeatureCollection([FIXTURE_FAR]).features;
    const [lon, lat] = [FIXTURE_FAR.longitude, FIXTURE_FAR.latitude];
    const [vertex] = feature.geometry.coordinates[0];
    expect(haversineM([lon, lat], [vertex[0], vertex[1]])).toBeCloseTo(250_000, -1);
    expect(feature.properties).toEqual({
      slug: FIXTURE_FAR.slug,
      locationPrecision: "STATE_CENTROID",
      uncertaintyRadiusM: 250_000,
    });
  });
});

describe("clustering the map source", () => {
  const index = new Supercluster<{ slug: string }>({
    radius: CLUSTER_RADIUS_PX,
    maxZoom: CLUSTER_MAX_ZOOM,
  });
  index.load(toCaseFeatureCollection(FIXTURE_POINTS).features);
  const world: [number, number, number, number] = [-180, -85, 180, 85];

  it("groups nearby cases into counted clusters when zoomed out", () => {
    const features = index.getClusters(world, 2);
    const counts = features
      .map((feature) => (feature.properties as { point_count?: number }).point_count ?? 1)
      .sort();
    expect(features.length).toBeLessThan(FIXTURE_POINTS.length);
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(FIXTURE_POINTS.length);
  });

  it("splits nearby cases into single points once zoomed in", () => {
    const features = index.getClusters(world, CLUSTER_MAX_ZOOM + 1);
    const nearby = features.filter((feature) =>
      ["fixture-nearby-a", "fixture-nearby-b"].includes(
        (feature.properties as { slug?: string }).slug ?? "",
      ),
    );
    expect(nearby).toHaveLength(2);
  });

  it("keeps cases that share one centroid clustered until the clustering limit", () => {
    const features = index.getClusters(world, CLUSTER_MAX_ZOOM);
    const shared = features.find(
      (feature) =>
        (feature.properties as { cluster?: boolean }).cluster &&
        Math.abs(feature.geometry.coordinates[0] - FIXTURE_SHARED_A.longitude) < 1e-6,
    );
    expect(shared).toBeDefined();
    const clusterId = (shared!.properties as { cluster_id: number }).cluster_id;
    expect(index.getLeaves(clusterId, Infinity)).toHaveLength(2);
    expect(index.getClusterExpansionZoom(clusterId)).toBe(CLUSTER_MAX_ZOOM + 1);
  });
});

describe("shareExactPosition", () => {
  it("is true only when two or more cases sit on exactly the same point", () => {
    expect(shareExactPosition([FIXTURE_SHARED_A, FIXTURE_SHARED_B])).toBe(true);
    expect(shareExactPosition([FIXTURE_SHARED_A])).toBe(false);
    expect(shareExactPosition([FIXTURE_SHARED_A, FIXTURE_NEARBY_A])).toBe(false);
    expect(shareExactPosition([])).toBe(false);
  });
});

describe("formatUncertaintyRadius", () => {
  it("shows meters below one kilometer and kilometers above", () => {
    expect(formatUncertaintyRadius(150, "pt-BR")).toBe("150 m");
    expect(formatUncertaintyRadius(25_000, "pt-BR")).toBe("25 km");
    expect(formatUncertaintyRadius(1_500, "pt-BR")).toBe("1,5 km");
    expect(formatUncertaintyRadius(1_500, "pt-PT")).toBe("1,5 km");
  });
});
