// @vitest-environment node
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

import { createCaseRepository } from "./cases";
import type { Database } from "./client";
import {
  createTestDatabase,
  describeWithDatabase,
  truncateDomainTables,
} from "./testing";

// Synthetic rows near 0°N 0°E (open sea), titled as fixtures so they cannot pass for
// real reports.
const base = {
  occurredOn: "2000-01-01",
  datePrecision: "YEAR",
  occurredYear: 2000,
  status: "PUBLISHED",
} as const;

const published = {
  ...base,
  slug: "fixture-published",
  title: "FIXTURE published (not a real case)",
  coordinates: { latitude: 0.5, longitude: 0.25 },
  locationPrecision: "CITY_CENTROID",
  uncertaintyRadiusM: 25_000,
} as const;

describeWithDatabase("map points on PostgreSQL with PostGIS", () => {
  let db: Database;

  beforeAll(() => {
    db = createTestDatabase();
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  beforeEach(async () => {
    await truncateDomainTables(db);
  });

  it("returns only published cases that have a point, in the domain shape", async () => {
    const cases = createCaseRepository(db);
    await cases.create(published);
    await cases.create({ ...published, slug: "fixture-draft", status: "DRAFT" });
    await cases.create({
      ...base,
      slug: "fixture-without-point",
      title: "FIXTURE without point (not a real case)",
    });

    const points = await cases.listMapPoints();

    expect(points).toEqual([
      {
        slug: "fixture-published",
        title: "FIXTURE published (not a real case)",
        occurredYear: 2000,
        latitude: 0.5,
        longitude: 0.25,
        locationPrecision: "CITY_CENTROID",
        uncertaintyRadiusM: 25_000,
      },
    ]);
  });

  it("returns an empty list when nothing is published", async () => {
    expect(await createCaseRepository(db).listMapPoints()).toEqual([]);
  });
});
