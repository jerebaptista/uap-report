import { describe, expect, it } from "vitest";

import {
  citySeries,
  daySeries,
  hynekSeries,
  monthSeries,
  ufSeries,
  yearMonthMatrix,
  yearSeries,
} from "./aggregate";
import { metricsCase } from "./test-fixture";

const yearOnly = metricsCase({
  slug: "year-only",
  caseCode: "1954",
  datePrecision: "YEAR",
  occurredYear: 1954,
  occurredMonth: null,
  occurredDay: null,
});

const monthOnly = metricsCase({
  slug: "month-only",
  caseCode: "1960",
  datePrecision: "MONTH",
  occurredYear: 1960,
  occurredMonth: 6,
  occurredDay: null,
});

const approximate = metricsCase({
  slug: "approx",
  caseCode: "1977",
  datePrecision: "APPROXIMATE",
  occurredYear: 1977,
  occurredMonth: 10,
  occurredDay: null,
});

const exact = metricsCase({
  slug: "exact",
  caseCode: "1996",
  datePrecision: "EXACT",
  occurredYear: 1996,
  occurredMonth: 1,
  occurredDay: 20,
});

const noUf = metricsCase({
  slug: "no-uf",
  caseCode: "9340",
  adminLevel1: null,
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: null,
  coordinates: null,
  locationPrecision: "UNKNOWN",
});

const abroad = metricsCase({
  slug: "abroad",
  caseCode: "1016",
  countryCode: "PY",
  adminLevel1: "Asuncion",
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: "Asuncion",
});

function expectInvariant(result: {
  denominator: number;
  unknownCount: number;
  total: number;
  excluded: Array<{ count: number }>;
}) {
  expect(result.denominator + result.unknownCount).toBe(result.total);
  expect(result.excluded.reduce((sum, group) => sum + group.count, 0)).toBe(result.unknownCount);
}

describe("yearSeries", () => {
  it("counts a year-only case and an approximate case that has a year", () => {
    const result = yearSeries([yearOnly, approximate, exact]);
    expect(result.buckets).toEqual([
      { key: "1954", count: 1 },
      { key: "1977", count: 1 },
      { key: "1996", count: 1 },
    ]);
    expect(result.denominator).toBe(3);
    expect(result.unknownCount).toBe(0);
    expectInvariant(result);
  });
});

describe("monthSeries", () => {
  it("counts a month-only case and leaves a year-only case out with a reason", () => {
    const result = monthSeries([yearOnly, monthOnly, exact]);
    expect(result.buckets).toEqual([
      { key: "01", count: 1 },
      { key: "06", count: 1 },
    ]);
    expect(result.excluded).toEqual([{ reason: "missingMonth", count: 1 }]);
    expectInvariant(result);
  });

  it("keeps an approximate case out of seasonality with an explicit reason", () => {
    const result = monthSeries([approximate, exact]);
    expect(result.buckets).toEqual([{ key: "01", count: 1 }]);
    expect(result.excluded).toEqual([{ reason: "approximate", count: 1 }]);
    expect(result.unknownCount).toBe(1);
    expectInvariant(result);
  });
});

describe("yearMonthMatrix", () => {
  it("keeps an approximate case out of the year-month grid", () => {
    const result = yearMonthMatrix([approximate, exact, monthOnly]);
    expect(result.cells).toEqual([
      { row: "1960", column: "06", count: 1 },
      { row: "1996", column: "01", count: 1 },
    ]);
    expect(result.excluded).toEqual([{ reason: "approximate", count: 1 }]);
    expectInvariant(result);
  });
});

describe("daySeries", () => {
  it("counts an exact day, including 02-29, and leaves coarser dates out", () => {
    const leap = metricsCase({
      slug: "leap",
      caseCode: "2020",
      occurredYear: 2020,
      occurredMonth: 2,
      occurredDay: 29,
    });
    const result = daySeries([yearOnly, monthOnly, approximate, leap]);
    expect(result.buckets).toEqual([{ key: "02-29", count: 1 }]);
    expect(result.excluded).toEqual([
      { reason: "missingDay", count: 2 },
      { reason: "approximate", count: 1 },
    ]);
    expectInvariant(result);
  });
});

describe("ufSeries", () => {
  it("counts a Brazilian UF and records missing UF and a case outside Brazil", () => {
    const named = metricsCase({
      slug: "named-uf",
      adminLevel1: "Minas Gerais",
      ibgeMunicipalityCode: null,
    });
    const result = ufSeries([exact, named, noUf, abroad]);
    expect(result.buckets).toEqual([{ key: "MG", count: 2 }]);
    expect(result.excluded).toEqual([
      { reason: "missingUf", count: 1 },
      { reason: "outsideBrazil", count: 1 },
    ]);
    expect(result.total).toBe(4);
    expect(result.denominator).toBe(2);
    expect(result.unknownCount).toBe(2);
    expectInvariant(result);
  });
});

describe("other series invariants", () => {
  it("holds denominator + unknownCount === total for city and hynek", () => {
    const missingCity = metricsCase({
      slug: "no-city",
      adminLevel2: null,
      ibgeMunicipalityCode: null,
      placeName: null,
    });
    const missingHynek = metricsCase({ slug: "no-hynek", hynekScale: null });
    expectInvariant(citySeries([exact, missingCity]));
    expectInvariant(hynekSeries([exact, missingHynek]));
    expect(citySeries([exact, missingCity]).excluded).toEqual([
      { reason: "missingCity", count: 1 },
    ]);
    expect(hynekSeries([exact, missingHynek]).excluded).toEqual([
      { reason: "missingHynek", count: 1 },
    ]);
  });
});
