import { describe, expect, it } from "vitest";

import {
  FIXTURE_FAR,
  FIXTURE_NEARBY_A,
  FIXTURE_NEARBY_B,
  FIXTURE_NO_RADIUS,
  FIXTURE_POINTS,
  FIXTURE_SHARED_A,
} from "./test-fixture";
import {
  applyCaseFilters,
  EMPTY_FILTERS,
  getMunicipalityName,
  hasActiveFilters,
  listStates,
} from "./filters";

const slugs = (points: { slug: string }[]) => points.map((point) => point.slug);

describe("getMunicipalityName", () => {
  it("uses the municipality given with the case", () => {
    expect(getMunicipalityName(FIXTURE_NEARBY_B)).toBe("Cidade Teste Beta");
  });

  it("falls back to the IBGE place name when the case has a municipality code", () => {
    expect(
      getMunicipalityName({ ...FIXTURE_NEARBY_B, adminLevel2: null }),
    ).toBe("Cidade Teste Beta");
  });

  it("does not take a state centroid's state name for a municipality", () => {
    expect(getMunicipalityName(FIXTURE_FAR)).toBeNull();
    expect(getMunicipalityName(FIXTURE_NO_RADIUS)).toBeNull();
  });
});

describe("applyCaseFilters", () => {
  it("returns every case without a search or filter", () => {
    expect(applyCaseFilters(FIXTURE_POINTS, EMPTY_FILTERS)).toHaveLength(FIXTURE_POINTS.length);
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
  });

  it("searches municipality names ignoring accents, case and spacing", () => {
    const accented = FIXTURE_POINTS.map((point) =>
      point.slug === FIXTURE_NEARBY_B.slug ? { ...point, adminLevel2: "Cidade Têste  BETA" } : point,
    );

    expect(slugs(applyCaseFilters(accented, { ...EMPTY_FILTERS, query: "  teste beta" }))).toEqual([
      FIXTURE_NEARBY_B.slug,
    ]);
    expect(slugs(applyCaseFilters(accented, { ...EMPTY_FILTERS, query: "BETA" }))).toEqual([
      FIXTURE_NEARBY_B.slug,
    ]);
  });

  it("matches the start of a word, not any letters inside it", () => {
    expect(applyCaseFilters(FIXTURE_POINTS, { ...EMPTY_FILTERS, query: "eta" })).toEqual([]);
    expect(applyCaseFilters(FIXTURE_POINTS, { ...EMPTY_FILTERS, query: "cidade" })).toHaveLength(4);
  });

  it("finds nothing for an unknown city, and ignores cases without a municipality", () => {
    expect(applyCaseFilters(FIXTURE_POINTS, { ...EMPTY_FILTERS, query: "nowhere" })).toEqual([]);
    expect(
      slugs(applyCaseFilters(FIXTURE_POINTS, { ...EMPTY_FILTERS, query: "minas" })),
    ).toEqual([]);
  });

  it("filters by state", () => {
    expect(
      slugs(applyCaseFilters(FIXTURE_POINTS, { ...EMPTY_FILTERS, uf: "SP" })),
    ).toEqual([FIXTURE_NEARBY_B.slug]);
  });

  it("filters by date precision and location precision", () => {
    const exact = { ...FIXTURE_NEARBY_A, slug: "fixture-exact", datePrecision: "EXACT" } as const;
    const points = [...FIXTURE_POINTS, exact];

    expect(
      slugs(applyCaseFilters(points, { ...EMPTY_FILTERS, datePrecisions: ["EXACT"] })),
    ).toEqual(["fixture-exact"]);
    expect(
      slugs(
        applyCaseFilters(FIXTURE_POINTS, {
          ...EMPTY_FILTERS,
          locationPrecisions: ["CITY_CENTROID", "STATE_CENTROID"],
        }),
      ),
    ).toEqual([FIXTURE_FAR.slug, FIXTURE_SHARED_A.slug, "fixture-shared-b"]);
  });

  it("combines the search with the filters", () => {
    expect(
      applyCaseFilters(FIXTURE_POINTS, { ...EMPTY_FILTERS, query: "beta", uf: "MG" }),
    ).toEqual([]);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, query: "beta" })).toBe(true);
  });
});

describe("listStates", () => {
  it("lists each state with cases once, sorted, skipping cases without one", () => {
    expect(listStates(FIXTURE_POINTS)).toEqual(["MG", "SP"]);
    expect(listStates([])).toEqual([]);
  });
});
