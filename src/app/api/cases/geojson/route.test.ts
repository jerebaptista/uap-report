// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FIXTURE_FAR, FIXTURE_NEARBY_A } from "@/map/test-fixture";

const loadMapPoints = vi.hoisted(() => vi.fn());
vi.mock("@/db/map-points", () => ({ loadMapPoints }));

import { GET } from "./route";

beforeEach(() => loadMapPoints.mockReset());

describe("GET /api/cases/geojson", () => {
  it("returns an empty feature collection when there are no cases or no database", async () => {
    loadMapPoints.mockResolvedValue([]);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ type: "FeatureCollection", features: [] });
  });

  it("serves GeoJSON with the fields the map needs", async () => {
    loadMapPoints.mockResolvedValue([FIXTURE_FAR, FIXTURE_NEARBY_A]);

    const response = await GET();
    const body = await response.json();

    expect(response.headers.get("content-type")).toContain("application/geo+json");
    expect(response.headers.get("cache-control")).toContain("s-maxage");
    expect(body.features).toHaveLength(2);
    expect(body.features[0]).toEqual({
      type: "Feature",
      geometry: { type: "Point", coordinates: [FIXTURE_FAR.longitude, FIXTURE_FAR.latitude] },
      properties: {
        id: FIXTURE_FAR.id,
        slug: FIXTURE_FAR.slug,
        title: FIXTURE_FAR.title,
        occurredOn: "2000-01-01",
        datePrecision: "YEAR",
        occurredYear: 2000,
        locationPrecision: "STATE_CENTROID",
        uncertaintyRadiusM: 250_000,
        adminLevel1: "MG",
        adminLevel2: null,
        ibgeMunicipalityCode: null,
        placeName: "Minas Gerais",
      },
    });
  });
});
