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
  adminLevel1: "MG",
  adminLevel2: "Cidade Teste Alfa",
  ibgeMunicipalityCode: "0000001",
  placeName: "Cidade Teste Alfa",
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
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        slug: "fixture-published",
        title: "FIXTURE published (not a real case)",
        occurredOn: "2000-01-01",
        datePrecision: "YEAR",
        occurredYear: 2000,
        latitude: 0.5,
        longitude: 0.25,
        locationPrecision: "CITY_CENTROID",
        uncertaintyRadiusM: 25_000,
        adminLevel1: "MG",
        adminLevel2: "Cidade Teste Alfa",
        ibgeMunicipalityCode: "0000001",
        placeName: "Cidade Teste Alfa",
      },
    ]);
  });

  it("keeps the date anchor and its precision, so year-only cases are not read as January", async () => {
    const cases = createCaseRepository(db);
    await cases.create(published);
    await cases.create({
      ...published,
      slug: "fixture-exact",
      title: "FIXTURE exact date (not a real case)",
      occurredOn: "2005-07-14",
      datePrecision: "EXACT",
      occurredYear: 2005,
      occurredMonth: 7,
      occurredDay: 14,
    });

    const points = await cases.listMapPoints();

    expect(points.map(({ slug, occurredOn, datePrecision }) => [slug, occurredOn, datePrecision])).toEqual([
      ["fixture-published", "2000-01-01", "YEAR"],
      ["fixture-exact", "2005-07-14", "EXACT"],
    ]);
  });

  it("returns an empty list when nothing is published", async () => {
    expect(await createCaseRepository(db).listMapPoints()).toEqual([]);
  });
});
