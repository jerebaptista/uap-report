import { describe, expect, it } from "vitest";

import type { MetricsCase } from "@/domain";

import {
  aggregateByYearOrDecade,
  aggregateDailyDistribution,
  aggregateDayPeriod,
  aggregateHourOfDay,
  aggregateSeasonality,
  citySeries,
  daySeries,
  DAY_PERIOD_ORDER,
  LEAP_YEAR_MONTH_DAYS,
  documentaryBackingGrid,
  documentaryBackingMatrix,
  effectHynekGrid,
  effectHynekMatrix,
  effectSeries,
  ENVIRONMENT_ORDER,
  environmentHynekGrid,
  environmentHynekMatrix,
  environmentSeries,
  hynekSeries,
  hynekValleeGrid,
  hynekValleeMatrix,
  HYNEK_REPORT_SCALES,
  PHYSICAL_EFFECT_ORDER,
  VALLEE_CLASS_ORDER,
  monthSeries,
  shareOfDenominator,
  meshLevel,
  ufSeries,
  yearMonthGrid,
  yearMonthMatrix,
  yearSeries,
  beingsSeries,
  objectCountSeries,
  witnessCountSeries,
  witnessSexSeries,
  witnessAgeSeries,
  witnessOccupationSeries,
  type WitnessProfileRecord,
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

const decadeOnly = metricsCase({
  slug: "decade-only",
  caseCode: "1970",
  datePrecision: "DECADE",
  occurredYear: 1970,
  occurredMonth: null,
  occurredDay: null,
});

const missingYear = {
  ...metricsCase({ slug: "no-year", caseCode: "0000" }),
  occurredYear: Number.NaN,
} as MetricsCase;

describe("aggregateByYearOrDecade", () => {
  it("counts exact, month, year, decade and approximate cases that have a year", () => {
    const result = aggregateByYearOrDecade(
      [yearOnly, monthOnly, decadeOnly, approximate, exact],
      "year",
    );
    expect(result.buckets).toEqual([
      { key: "1954", count: 1 },
      { key: "1955", count: 0 },
      { key: "1956", count: 0 },
      { key: "1957", count: 0 },
      { key: "1958", count: 0 },
      { key: "1959", count: 0 },
      { key: "1960", count: 1 },
      { key: "1961", count: 0 },
      { key: "1962", count: 0 },
      { key: "1963", count: 0 },
      { key: "1964", count: 0 },
      { key: "1965", count: 0 },
      { key: "1966", count: 0 },
      { key: "1967", count: 0 },
      { key: "1968", count: 0 },
      { key: "1969", count: 0 },
      { key: "1970", count: 1 },
      { key: "1971", count: 0 },
      { key: "1972", count: 0 },
      { key: "1973", count: 0 },
      { key: "1974", count: 0 },
      { key: "1975", count: 0 },
      { key: "1976", count: 0 },
      { key: "1977", count: 1 },
      { key: "1978", count: 0 },
      { key: "1979", count: 0 },
      { key: "1980", count: 0 },
      { key: "1981", count: 0 },
      { key: "1982", count: 0 },
      { key: "1983", count: 0 },
      { key: "1984", count: 0 },
      { key: "1985", count: 0 },
      { key: "1986", count: 0 },
      { key: "1987", count: 0 },
      { key: "1988", count: 0 },
      { key: "1989", count: 0 },
      { key: "1990", count: 0 },
      { key: "1991", count: 0 },
      { key: "1992", count: 0 },
      { key: "1993", count: 0 },
      { key: "1994", count: 0 },
      { key: "1995", count: 0 },
      { key: "1996", count: 1 },
    ]);
    expect(result.denominator).toBe(5);
    expect(result.unknownCount).toBe(0);
    expectInvariant(result);
  });

  it("groups the same cases by decade with zeros in the gaps", () => {
    const result = aggregateByYearOrDecade([yearOnly, decadeOnly, exact], "decade");
    expect(result.buckets).toEqual([
      { key: "1950", count: 1 },
      { key: "1960", count: 0 },
      { key: "1970", count: 1 },
      { key: "1980", count: 0 },
      { key: "1990", count: 1 },
    ]);
    expect(result.denominator).toBe(3);
    expectInvariant(result);
  });

  it("leaves a case without a year out and keeps the share over the denominator", () => {
    const result = aggregateByYearOrDecade([exact, missingYear], "year");
    expect(result.buckets).toEqual([{ key: "1996", count: 1 }]);
    expect(result.excluded).toEqual([{ reason: "missingYear", count: 1 }]);
    expect(result.denominator).toBe(1);
    expect(shareOfDenominator(1, result.denominator)).toBe(100);
    expect(shareOfDenominator(0, result.denominator)).toBe(0);
    expect(shareOfDenominator(1, 0)).toBe(0);
    expectInvariant(result);
  });
});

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

describe("aggregateSeasonality", () => {
  it("always returns twelve months and sums the same month across years", () => {
    const otherJanuary = metricsCase({
      slug: "other-january",
      caseCode: "1997",
      datePrecision: "MONTH",
      occurredYear: 1997,
      occurredMonth: 1,
      occurredDay: null,
    });
    const result = aggregateSeasonality([monthOnly, exact, otherJanuary]);
    expect(result.buckets).toHaveLength(12);
    expect(result.buckets[0]).toEqual({ key: "01", count: 2 });
    expect(result.buckets[1]).toEqual({ key: "02", count: 0 });
    expect(result.buckets[5]).toEqual({ key: "06", count: 1 });
    expect(result.buckets.at(-1)).toEqual({ key: "12", count: 0 });
    expect(result.excluded).toEqual([]);
    expect(result.denominator).toBe(3);
    expectInvariant(result);
  });

  it("keeps year, decade, approximate and a case without month out, with separate counts", () => {
    const missingMonth = metricsCase({
      slug: "no-month",
      caseCode: "1988",
      datePrecision: "MONTH",
      occurredYear: 1988,
      occurredMonth: null,
      occurredDay: null,
    });
    const result = aggregateSeasonality([
      yearOnly,
      decadeOnly,
      approximate,
      missingMonth,
      monthOnly,
      exact,
    ]);
    expect(result.buckets).toHaveLength(12);
    expect(result.buckets[0]).toEqual({ key: "01", count: 1 });
    expect(result.buckets[5]).toEqual({ key: "06", count: 1 });
    expect(result.excluded).toEqual([
      { reason: "yearOnly", count: 1 },
      { reason: "decadeOnly", count: 1 },
      { reason: "approximate", count: 1 },
      { reason: "missingMonth", count: 1 },
    ]);
    expect(result.unknownCount).toBe(4);
    expect(result.denominator).toBe(2);
    expectInvariant(result);
  });

  it("still lists all twelve months when no case has a known month", () => {
    const result = aggregateSeasonality([yearOnly, approximate]);
    expect(result.buckets).toHaveLength(12);
    expect(result.buckets.every((bucket) => bucket.count === 0)).toBe(true);
    expect(result.unknownCount).toBe(2);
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

  it("counts only exact and month cases that have year and month", () => {
    const otherJune = metricsCase({
      slug: "other-june",
      caseCode: "1961",
      datePrecision: "EXACT",
      occurredYear: 1960,
      occurredMonth: 6,
      occurredDay: 12,
    });
    const result = yearMonthMatrix([monthOnly, exact, otherJune]);
    expect(result.cells).toEqual([
      { row: "1960", column: "06", count: 2 },
      { row: "1996", column: "01", count: 1 },
    ]);
    expect(result.denominator).toBe(3);
    expect(result.excluded).toEqual([]);
    expectInvariant(result);
  });

  it("leaves missing month, missing year and approximate out, with separate counts", () => {
    const missingMonth = metricsCase({
      slug: "no-month",
      caseCode: "1988",
      datePrecision: "MONTH",
      occurredYear: 1988,
      occurredMonth: null,
      occurredDay: null,
    });
    const result = yearMonthMatrix([
      yearOnly,
      decadeOnly,
      approximate,
      missingMonth,
      missingYear,
      monthOnly,
      exact,
    ]);
    expect(result.cells).toEqual([
      { row: "1960", column: "06", count: 1 },
      { row: "1996", column: "01", count: 1 },
    ]);
    expect(result.excluded).toEqual([
      { reason: "missingMonth", count: 3 },
      { reason: "approximate", count: 1 },
      { reason: "missingYear", count: 1 },
    ]);
    expect(result.unknownCount).toBe(5);
    expect(result.denominator).toBe(2);
    expectInvariant(result);
  });
});

describe("yearMonthGrid", () => {
  it("fills twelve months and the years between the first and last included case", () => {
    const result = yearMonthMatrix([monthOnly, exact]);
    const rows = yearMonthGrid(result);
    expect(rows).toHaveLength(37);
    expect(rows[0]?.year).toBe("1960");
    expect(rows[0]?.cells).toHaveLength(12);
    expect(rows[0]?.cells[0]).toEqual({ month: "01", count: 0 });
    expect(rows[0]?.cells[5]).toEqual({ month: "06", count: 1 });
    expect(rows.at(-1)?.year).toBe("1996");
    expect(rows.at(-1)?.cells[0]).toEqual({ month: "01", count: 1 });
    expect(rows[1]?.cells.every((cell) => cell.count === 0)).toBe(true);
  });

  it("returns no rows when every case stayed out of the grid", () => {
    expect(yearMonthGrid(yearMonthMatrix([yearOnly, approximate]))).toEqual([]);
  });
});

describe("meshLevel", () => {
  it("maps zero to level 0 and the peak count to level 4", () => {
    expect(meshLevel(0, 8)).toBe(0);
    expect(meshLevel(1, 8)).toBe(1);
    expect(meshLevel(2, 8)).toBe(1);
    expect(meshLevel(3, 8)).toBe(2);
    expect(meshLevel(4, 8)).toBe(2);
    expect(meshLevel(5, 8)).toBe(3);
    expect(meshLevel(6, 8)).toBe(3);
    expect(meshLevel(8, 8)).toBe(4);
    expect(meshLevel(1, 1)).toBe(4);
    expect(meshLevel(3, 0)).toBe(0);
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

describe("LEAP_YEAR_MONTH_DAYS", () => {
  it("lists every month-day of a leap year, from 01-01 to 12-31", () => {
    expect(LEAP_YEAR_MONTH_DAYS).toHaveLength(366);
    expect(LEAP_YEAR_MONTH_DAYS[0]).toBe("01-01");
    expect(LEAP_YEAR_MONTH_DAYS).toContain("02-29");
    expect(LEAP_YEAR_MONTH_DAYS).not.toContain("02-30");
    expect(LEAP_YEAR_MONTH_DAYS.at(-1)).toBe("12-31");
  });
});

describe("aggregateDailyDistribution", () => {
  it("always returns 366 days and counts an exact leap day", () => {
    const leap = metricsCase({
      slug: "leap",
      caseCode: "2020",
      datePrecision: "EXACT",
      occurredYear: 2020,
      occurredMonth: 2,
      occurredDay: 29,
    });
    const result = aggregateDailyDistribution([exact, leap]);
    expect(result.buckets).toHaveLength(366);
    expect(result.buckets[0]).toEqual({ key: "01-01", count: 0 });
    expect(result.buckets.find((bucket) => bucket.key === "01-20")).toEqual({
      key: "01-20",
      count: 1,
    });
    expect(result.buckets.find((bucket) => bucket.key === "02-29")).toEqual({
      key: "02-29",
      count: 1,
    });
    expect(result.buckets.at(-1)).toEqual({ key: "12-31", count: 0 });
    expect(result.denominator).toBe(2);
    expect(result.excluded).toEqual([]);
    expectInvariant(result);
  });

  it("keeps month, year, decade, approximate and a case without day out, with separate counts", () => {
    const missingDay = metricsCase({
      slug: "no-day",
      caseCode: "1988",
      datePrecision: "EXACT",
      occurredYear: 1988,
      occurredMonth: 3,
      occurredDay: null,
    });
    const result = aggregateDailyDistribution([
      monthOnly,
      yearOnly,
      decadeOnly,
      approximate,
      missingDay,
      exact,
    ]);
    expect(result.buckets).toHaveLength(366);
    expect(result.buckets.find((bucket) => bucket.key === "01-20")).toEqual({
      key: "01-20",
      count: 1,
    });
    expect(result.excluded).toEqual([
      { reason: "monthOnly", count: 1 },
      { reason: "yearOnly", count: 1 },
      { reason: "decadeOnly", count: 1 },
      { reason: "approximate", count: 1 },
      { reason: "missingDay", count: 1 },
    ]);
    expect(result.unknownCount).toBe(5);
    expect(result.denominator).toBe(1);
    expectInvariant(result);
  });

  it("still lists all 366 days when no case has an exact day", () => {
    const result = aggregateDailyDistribution([yearOnly, monthOnly, approximate]);
    expect(result.buckets).toHaveLength(366);
    expect(result.buckets.every((bucket) => bucket.count === 0)).toBe(true);
    expect(result.unknownCount).toBe(3);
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

  it("fills the eight Hynek bars in scale order, including empty CE V", () => {
    const result = hynekSeries([
      metricsCase({ slug: "nl", hynekScale: "NL" }),
      metricsCase({ slug: "dd", hynekScale: "DD" }),
      metricsCase({ slug: "ce-iii", hynekScale: "CE_III" }),
    ]);
    expect(result.buckets.map((bucket) => bucket.key)).toEqual([...HYNEK_REPORT_SCALES]);
    expect(result.buckets.find((bucket) => bucket.key === "CE_V")).toEqual({
      key: "CE_V",
      count: 0,
    });
    expect(result.buckets.find((bucket) => bucket.key === "CE_III")?.count).toBe(1);
    expect(result.denominator).toBe(3);
    expectInvariant(result);
  });

  it("keeps a recorded CE III subtype on its own bar without inventing unused subtypes", () => {
    const result = hynekSeries([
      metricsCase({ slug: "ce-iii", hynekScale: "CE_III" }),
      metricsCase({ slug: "ce-iii-a", hynekScale: "CE_III_A" }),
    ]);
    expect(result.buckets.map((bucket) => bucket.key)).toEqual([
      "NL",
      "DD",
      "RV",
      "CE_I",
      "CE_II",
      "CE_III",
      "CE_III_A",
      "CE_IV",
      "CE_V",
    ]);
    expect(result.buckets.find((bucket) => bucket.key === "CE_III_A")?.count).toBe(1);
  });
});

describe("hynekValleeMatrix", () => {
  it("keeps 1475 in the Hynek bars and leaves it out of the matrix", () => {
    const classified = metricsCase({
      slug: "classified",
      hynekScale: "DD",
      valleeClassification: "AN",
    });
    const missingVallee = metricsCase({
      slug: "o-dia-em-que-discos-voadores-assustaram-curitiba",
      caseCode: "1475",
      hynekScale: "DD",
      valleeClassification: null,
    });
    const bars = hynekSeries([classified, missingVallee]);
    const matrix = hynekValleeMatrix([classified, missingVallee]);

    expect(bars.buckets.find((bucket) => bucket.key === "DD")?.count).toBe(2);
    expect(bars.unknownCount).toBe(0);
    expect(matrix.cells).toEqual([{ row: "DD", column: "AN", count: 1 }]);
    expect(matrix.excluded).toEqual([{ reason: "missingVallee", count: 1 }]);
    expect(matrix.denominator).toBe(1);
    expect(matrix.unknownCount).toBe(1);
    expectInvariant(matrix);
  });

  it("excludes a case without Hynek from the matrix before checking Vallée", () => {
    const matrix = hynekValleeMatrix([
      metricsCase({
        slug: "no-hynek",
        hynekScale: null,
        valleeClassification: "CE",
      }),
    ]);
    expect(matrix.excluded).toEqual([{ reason: "missingHynek", count: 1 }]);
    expect(matrix.cells).toEqual([]);
  });

  it("builds a Hynek by Vallée grid with the four Vallée columns", () => {
    const grid = hynekValleeGrid(
      hynekValleeMatrix([
        metricsCase({
          slug: "an",
          hynekScale: "NL",
          valleeClassification: "AN",
        }),
        metricsCase({
          slug: "ce",
          hynekScale: "CE_III",
          valleeClassification: "CE",
        }),
      ]),
    );
    expect(grid.map((row) => row.hynek)).toEqual([...HYNEK_REPORT_SCALES]);
    expect(grid[0]?.cells.map((cell) => cell.vallee)).toEqual([...VALLEE_CLASS_ORDER]);
    expect(grid.find((row) => row.hynek === "NL")?.cells).toEqual([
      { vallee: "AN", count: 1 },
      { vallee: "MA", count: 0 },
      { vallee: "FB", count: 0 },
      { vallee: "CE", count: 0 },
    ]);
    expect(
      grid.find((row) => row.hynek === "CE_III")?.cells.find((cell) => cell.vallee === "CE")
        ?.count,
    ).toBe(1);
  });

  it("keeps a CE III subtype on one matrix row when it appears in two Vallée columns", () => {
    const grid = hynekValleeGrid(
      hynekValleeMatrix([
        metricsCase({
          slug: "subtype-an",
          hynekScale: "CE_III_A",
          valleeClassification: "AN",
        }),
        metricsCase({
          slug: "subtype-ce",
          hynekScale: "CE_III_A",
          valleeClassification: "CE",
        }),
      ]),
    );
    expect(grid.filter((row) => row.hynek === "CE_III_A")).toHaveLength(1);
    expect(grid.find((row) => row.hynek === "CE_III_A")?.cells).toEqual([
      { vallee: "AN", count: 1 },
      { vallee: "MA", count: 0 },
      { vallee: "FB", count: 0 },
      { vallee: "CE", count: 1 },
    ]);
  });
});

describe("effectSeries", () => {
  it("fills the seven physical-effect bars and treats an empty list as missing", () => {
    const withEffects = metricsCase({
      slug: "marks",
      physicalEffects: ["GROUND_MARKS", "VEHICLE_FAILURE"],
    });
    const empty = metricsCase({ slug: "empty", physicalEffects: [] });
    const result = effectSeries([withEffects, empty]);

    expect(result.buckets.map((bucket) => bucket.key)).toEqual([
      ...PHYSICAL_EFFECT_ORDER,
    ]);
    expect(result.buckets.find((bucket) => bucket.key === "GROUND_MARKS")?.count).toBe(
      1,
    );
    expect(
      result.buckets.find((bucket) => bucket.key === "VEHICLE_FAILURE")?.count,
    ).toBe(1);
    expect(
      result.buckets.find((bucket) => bucket.key === "PHYSIOLOGICAL_EFFECT")?.count,
    ).toBe(0);
    expect(result.denominator).toBe(1);
    expect(result.unknownCount).toBe(1);
    expect(result.excluded).toEqual([{ reason: "missingEffect", count: 1 }]);
    expect(
      result.buckets.reduce((sum, bucket) => sum + bucket.count, 0),
    ).toBeGreaterThan(result.denominator);
    expect(shareOfDenominator(1, result.denominator)).toBe(100);
    expectInvariant(result);
  });

  it("counts each effect once per case without inventing old taxonomy values", () => {
    const result = effectSeries([
      metricsCase({
        slug: "multi",
        physicalEffects: ["ANIMAL_REACTION", "PHYSIOLOGICAL_EFFECT"],
      }),
      metricsCase({
        slug: "radio",
        physicalEffects: ["RADIO_RADAR_INTERFERENCE"],
      }),
    ]);
    expect(result.denominator).toBe(2);
    expect(
      result.buckets.find((bucket) => bucket.key === "ANIMAL_REACTION")?.count,
    ).toBe(1);
    expect(
      result.buckets.find((bucket) => bucket.key === "RADIO_RADAR_INTERFERENCE")
        ?.count,
    ).toBe(1);
    expect(result.buckets.some((bucket) => bucket.key === "burn")).toBe(false);
    expect(result.buckets.some((bucket) => bucket.key === "paralysis")).toBe(false);
  });

  it("counts a duplicated effect once per case", () => {
    const result = effectSeries([
      metricsCase({
        slug: "duplicate",
        physicalEffects: ["GROUND_MARKS", "GROUND_MARKS"],
      }),
    ]);
    expect(result.denominator).toBe(1);
    expect(result.buckets.find((bucket) => bucket.key === "GROUND_MARKS")?.count).toBe(
      1,
    );
    expectInvariant(result);
  });
});

describe("effectHynekMatrix", () => {
  it("crosses each effect with Hynek and excludes empty effects before missing Hynek", () => {
    const crossed = metricsCase({
      slug: "crossed",
      hynekScale: "CE_II",
      physicalEffects: ["GROUND_MARKS", "VEGETATION_CHANGE"],
    });
    const emptyEffects = metricsCase({
      slug: "empty-effects",
      hynekScale: "NL",
      physicalEffects: [],
    });
    const missingHynek = metricsCase({
      slug: "no-hynek",
      hynekScale: null,
      physicalEffects: ["ELECTRICAL_FAILURE"],
    });
    const matrix = effectHynekMatrix([crossed, emptyEffects, missingHynek]);

    expect(matrix.cells).toEqual([
      { row: "GROUND_MARKS", column: "CE_II", count: 1 },
      { row: "VEGETATION_CHANGE", column: "CE_II", count: 1 },
    ]);
    expect(matrix.denominator).toBe(1);
    expect(matrix.unknownCount).toBe(2);
    expect(matrix.excluded).toEqual(
      expect.arrayContaining([
        { reason: "missingEffect", count: 1 },
        { reason: "missingHynek", count: 1 },
      ]),
    );
    expectInvariant(matrix);

    const grid = effectHynekGrid(matrix);
    expect(grid.map((row) => row.effect)).toEqual([...PHYSICAL_EFFECT_ORDER]);
    expect(
      grid.find((row) => row.effect === "GROUND_MARKS")?.cells.find(
        (cell) => cell.hynek === "CE_II",
      )?.count,
    ).toBe(1);
  });

  it("counts a duplicated effect once in a matrix cell", () => {
    const matrix = effectHynekMatrix([
      metricsCase({
        slug: "duplicate-cell",
        hynekScale: "CE_II",
        physicalEffects: ["GROUND_MARKS", "GROUND_MARKS"],
      }),
    ]);
    expect(matrix.cells).toEqual([
      { row: "GROUND_MARKS", column: "CE_II", count: 1 },
    ]);
    expect(matrix.denominator).toBe(1);
    expectInvariant(matrix);
  });
});

describe("environmentSeries", () => {
  it("fills the eight environment bars and treats an empty list as missing", () => {
    const withTags = metricsCase({
      slug: "rural-urban",
      environmentTags: ["RURAL", "URBAN"],
    });
    const empty = metricsCase({ slug: "empty", environmentTags: [] });
    const result = environmentSeries([withTags, empty]);

    expect(result.buckets.map((bucket) => bucket.key)).toEqual([
      ...ENVIRONMENT_ORDER,
    ]);
    expect(result.buckets.find((bucket) => bucket.key === "RURAL")?.count).toBe(
      1,
    );
    expect(result.buckets.find((bucket) => bucket.key === "URBAN")?.count).toBe(
      1,
    );
    expect(
      result.buckets.find((bucket) => bucket.key === "AERIAL")?.count,
    ).toBe(0);
    expect(result.denominator).toBe(1);
    expect(result.unknownCount).toBe(1);
    expect(result.excluded).toEqual([
      { reason: "missingEnvironment", count: 1 },
    ]);
    expect(
      result.buckets.reduce((sum, bucket) => sum + bucket.count, 0),
    ).toBeGreaterThan(result.denominator);
    expect(shareOfDenominator(1, result.denominator)).toBe(100);
    expectInvariant(result);
  });

  it("counts each environment once per case and ignores values outside the enum", () => {
    const result = environmentSeries([
      metricsCase({
        slug: "multi",
        environmentTags: ["HIGHWAY", "MILITARY_FACILITY"],
      }),
      metricsCase({
        slug: "coastal",
        environmentTags: ["COASTAL"],
      }),
      metricsCase({
        slug: "invalid-only",
        environmentTags: ["RIVERINE" as never],
      }),
    ]);
    expect(result.denominator).toBe(2);
    expect(
      result.buckets.find((bucket) => bucket.key === "HIGHWAY")?.count,
    ).toBe(1);
    expect(
      result.buckets.find((bucket) => bucket.key === "MILITARY_FACILITY")
        ?.count,
    ).toBe(1);
    expect(
      result.buckets.find((bucket) => bucket.key === "COASTAL")?.count,
    ).toBe(1);
    expect(result.buckets.some((bucket) => bucket.key === "RIVERINE")).toBe(
      false,
    );
    expect(result.excluded).toEqual([
      { reason: "missingEnvironment", count: 1 },
    ]);
    expectInvariant(result);
  });

  it("counts a duplicated environment once per case", () => {
    const result = environmentSeries([
      metricsCase({
        slug: "duplicate",
        environmentTags: ["RURAL", "RURAL"],
      }),
    ]);
    expect(result.denominator).toBe(1);
    expect(result.buckets.find((bucket) => bucket.key === "RURAL")?.count).toBe(
      1,
    );
    expectInvariant(result);
  });
});

describe("environmentHynekMatrix", () => {
  it("crosses each environment with Hynek and excludes empty tags before missing Hynek", () => {
    const crossed = metricsCase({
      slug: "crossed",
      hynekScale: "CE_II",
      environmentTags: ["RURAL", "HIGHWAY"],
    });
    const emptyTags = metricsCase({
      slug: "empty-tags",
      hynekScale: "NL",
      environmentTags: [],
    });
    const missingHynek = metricsCase({
      slug: "no-hynek",
      hynekScale: null,
      environmentTags: ["URBAN"],
    });
    const matrix = environmentHynekMatrix([crossed, emptyTags, missingHynek]);

    expect(matrix.cells).toEqual([
      { row: "HIGHWAY", column: "CE_II", count: 1 },
      { row: "RURAL", column: "CE_II", count: 1 },
    ]);
    expect(matrix.denominator).toBe(1);
    expect(matrix.unknownCount).toBe(2);
    expect(matrix.excluded).toEqual(
      expect.arrayContaining([
        { reason: "missingEnvironment", count: 1 },
        { reason: "missingHynek", count: 1 },
      ]),
    );
    expectInvariant(matrix);

    const grid = environmentHynekGrid(matrix);
    expect(grid.map((row) => row.environment)).toEqual([...ENVIRONMENT_ORDER]);
    expect(
      grid
        .find((row) => row.environment === "RURAL")
        ?.cells.find((cell) => cell.hynek === "CE_II")?.count,
    ).toBe(1);
  });

  it("counts a duplicated environment once in a matrix cell", () => {
    const matrix = environmentHynekMatrix([
      metricsCase({
        slug: "duplicate-cell",
        hynekScale: "CE_II",
        environmentTags: ["RURAL", "RURAL"],
      }),
    ]);
    expect(matrix.cells).toEqual([{ row: "RURAL", column: "CE_II", count: 1 }]);
    expect(matrix.denominator).toBe(1);
    expectInvariant(matrix);
  });
});

describe("documentaryBackingMatrix", () => {
  it("counts cases with a source and cases with media per decade from sourceCount and mediaCount", () => {
    const result = documentaryBackingMatrix([
      metricsCase({
        slug: "sourced-media",
        occurredYear: 1954,
        sourceCount: 2,
        mediaCount: 3,
      }),
      metricsCase({
        slug: "sourced-only",
        occurredYear: 1957,
        sourceCount: 1,
        mediaCount: 0,
      }),
      metricsCase({
        slug: "later-media",
        occurredYear: 1977,
        sourceCount: 0,
        mediaCount: 1,
      }),
      metricsCase({
        slug: "empty",
        occurredYear: 1978,
        sourceCount: 0,
        mediaCount: 0,
      }),
    ]);

    expect(result.cells).toEqual([
      { row: "1950", column: "cases", count: 2 },
      { row: "1950", column: "withSource", count: 2 },
      { row: "1950", column: "withMedia", count: 1 },
      { row: "1970", column: "cases", count: 2 },
      { row: "1970", column: "withSource", count: 0 },
      { row: "1970", column: "withMedia", count: 1 },
    ]);
    expect(result.total).toBe(4);
    expect(result.denominator).toBe(4);
    expect(result.unknownCount).toBe(0);
    expectInvariant(result);
  });

  it("keeps a case without source or media in the decade total and fills empty decades", () => {
    const grid = documentaryBackingGrid(
      documentaryBackingMatrix([
        metricsCase({
          slug: "fifties",
          occurredYear: 1954,
          sourceCount: 1,
          mediaCount: 1,
        }),
        metricsCase({
          slug: "seventies-empty",
          occurredYear: 1977,
          sourceCount: 0,
          mediaCount: 0,
        }),
      ]),
    );

    expect(grid.map((row) => row.decade)).toEqual(["1950", "1960", "1970"]);
    expect(grid[0]).toEqual({
      decade: "1950",
      cases: 1,
      withSource: 1,
      withMedia: 1,
    });
    expect(grid[1]).toEqual({
      decade: "1960",
      cases: 0,
      withSource: 0,
      withMedia: 0,
    });
    expect(grid[2]).toEqual({
      decade: "1970",
      cases: 1,
      withSource: 0,
      withMedia: 0,
    });
  });

  it("records a missing year and still holds the series invariant", () => {
    const result = documentaryBackingMatrix([
      metricsCase({ slug: "dated", occurredYear: 1996, sourceCount: 1, mediaCount: 1 }),
      missingYear,
    ]);
    expect(result.excluded).toEqual([{ reason: "missingYear", count: 1 }]);
    expect(result.denominator).toBe(1);
    expectInvariant(result);
  });
});

describe("aggregateDayPeriod", () => {
  it("fills the five known periods and keeps UNKNOWN out of the percentage", () => {
    const result = aggregateDayPeriod([
      metricsCase({ slug: "dawn", dayPeriod: "DAWN" }),
      metricsCase({ slug: "morning", dayPeriod: "MORNING" }),
      metricsCase({ slug: "night-a", dayPeriod: "NIGHT" }),
      metricsCase({ slug: "night-b", dayPeriod: "NIGHT" }),
      metricsCase({ slug: "unknown-a", dayPeriod: "UNKNOWN" }),
      metricsCase({ slug: "unknown-b", dayPeriod: "UNKNOWN" }),
      metricsCase({ slug: "unknown-c", dayPeriod: "UNKNOWN" }),
    ]);

    expect(result.buckets.map((bucket) => bucket.key)).toEqual([...DAY_PERIOD_ORDER]);
    expect(result.buckets).toEqual([
      { key: "DAWN", count: 1 },
      { key: "MORNING", count: 1 },
      { key: "AFTERNOON", count: 0 },
      { key: "EVENING", count: 0 },
      { key: "NIGHT", count: 2 },
    ]);
    expect(result.buckets.some((bucket) => bucket.key === "UNKNOWN")).toBe(false);
    expect(result.excluded).toEqual([{ reason: "missingPeriod", count: 3 }]);
    expect(result.unknownCount).toBe(3);
    expect(result.denominator).toBe(4);
    expect(result.total).toBe(7);
    expect(shareOfDenominator(2, result.denominator)).toBe(50);
    expectInvariant(result);
  });

  it("still lists all five periods when every case is UNKNOWN", () => {
    const result = aggregateDayPeriod([
      metricsCase({ slug: "u1", dayPeriod: "UNKNOWN" }),
      metricsCase({ slug: "u2", dayPeriod: "UNKNOWN" }),
    ]);
    expect(result.buckets).toHaveLength(5);
    expect(result.buckets.every((bucket) => bucket.count === 0)).toBe(true);
    expect(result.unknownCount).toBe(2);
    expect(result.denominator).toBe(0);
    expectInvariant(result);
  });
});

describe("aggregateHourOfDay", () => {
  it("fills twenty-four hours and keeps cases without an hour out", () => {
    const result = aggregateHourOfDay([
      metricsCase({ slug: "h21", timeOfDayHour: 21 }),
      metricsCase({ slug: "h21-b", timeOfDayHour: 21 }),
      metricsCase({ slug: "h3", timeOfDayHour: 3 }),
      metricsCase({ slug: "no-hour", timeOfDayHour: null }),
      metricsCase({ slug: "unknown-period", dayPeriod: "UNKNOWN", timeOfDayHour: null }),
    ]);

    expect(result.buckets).toHaveLength(24);
    expect(result.buckets[0]).toEqual({ key: "0", count: 0 });
    expect(result.buckets[3]).toEqual({ key: "3", count: 1 });
    expect(result.buckets[21]).toEqual({ key: "21", count: 2 });
    expect(result.buckets[23]).toEqual({ key: "23", count: 0 });
    expect(result.excluded).toEqual([{ reason: "missingHour", count: 2 }]);
    expect(result.unknownCount).toBe(2);
    expect(result.denominator).toBe(3);
    expect(result.total).toBe(5);
    expectInvariant(result);
  });

  it("stays readable with a sparse clock of five cases", () => {
    const result = aggregateHourOfDay([
      metricsCase({ slug: "a", timeOfDayHour: 1 }),
      metricsCase({ slug: "b", timeOfDayHour: 5 }),
      metricsCase({ slug: "c", timeOfDayHour: 12 }),
      metricsCase({ slug: "d", timeOfDayHour: 18 }),
      metricsCase({ slug: "e", timeOfDayHour: 22 }),
    ]);
    expect(result.buckets.filter((bucket) => bucket.count > 0)).toEqual([
      { key: "1", count: 1 },
      { key: "5", count: 1 },
      { key: "12", count: 1 },
      { key: "18", count: 1 },
      { key: "22", count: 1 },
    ]);
    expect(result.denominator).toBe(5);
    expect(result.unknownCount).toBe(0);
    expectInvariant(result);
  });
});

describe("objectCountSeries", () => {
  it("splits single and multiple objects and treats zero child rows as missing", () => {
    const result = objectCountSeries([
      { objectCount: 1, beingCount: 0 },
      { objectCount: 2, beingCount: 0 },
      { objectCount: 0, beingCount: 0 },
      { objectCount: 0, beingCount: 0 },
    ]);

    expect(result.buckets).toEqual([
      { key: "single", count: 1 },
      { key: "multiple", count: 1 },
    ]);
    expect(result.denominator).toBe(2);
    expect(result.unknownCount).toBe(2);
    expect(result.total).toBe(4);
    expect(result.excluded).toEqual([{ reason: "missingObjects", count: 2 }]);
    expectInvariant(result);
  });

  it("never counts a case without object rows as zero objects", () => {
    const result = objectCountSeries([{ objectCount: 0, beingCount: 0 }]);

    expect(result.buckets).toEqual([
      { key: "single", count: 0 },
      { key: "multiple", count: 0 },
    ]);
    expect(result.denominator).toBe(0);
    expect(result.unknownCount).toBe(1);
    expect(result.excluded).toEqual([{ reason: "missingObjects", count: 1 }]);
    expectInvariant(result);
  });
});

describe("witnessCountSeries", () => {
  it("splits single and multiple witnesses and treats zero child rows as missing", () => {
    const result = witnessCountSeries([
      { witnessCount: 1 },
      { witnessCount: 3 },
      { witnessCount: 0 },
      { witnessCount: 0 },
    ]);

    expect(result.buckets).toEqual([
      { key: "single", count: 1 },
      { key: "multiple", count: 1 },
    ]);
    expect(result.denominator).toBe(2);
    expect(result.unknownCount).toBe(2);
    expect(result.total).toBe(4);
    expect(result.excluded).toEqual([{ reason: "missingWitnesses", count: 2 }]);
    expectInvariant(result);
  });

  it("never counts a case without witness rows as zero witnesses", () => {
    const result = witnessCountSeries([{ witnessCount: 0 }]);

    expect(result.buckets).toEqual([
      { key: "single", count: 0 },
      { key: "multiple", count: 0 },
    ]);
    expect(result.denominator).toBe(0);
    expect(result.unknownCount).toBe(1);
    expect(result.excluded).toEqual([{ reason: "missingWitnesses", count: 1 }]);
    expectInvariant(result);
  });

  it("keeps the unfiltered production split of one multi-witness case", () => {
    const result = witnessCountSeries([
      { witnessCount: 3 },
      ...Array.from({ length: 162 }, () => ({ witnessCount: 0 })),
    ]);

    expect(result.buckets).toEqual([
      { key: "single", count: 0 },
      { key: "multiple", count: 1 },
    ]);
    expect(result.denominator).toBe(1);
    expect(result.unknownCount).toBe(162);
    expect(result.total).toBe(163);
    expectInvariant(result);
  });
});

function profileWitness(
  overrides: Partial<WitnessProfileRecord> = {},
): WitnessProfileRecord {
  return {
    sex: null,
    personSex: "UNKNOWN",
    ageYears: null,
    ageBracket: null,
    occupation: null,
    redactedAt: null,
    personRedactedAt: null,
    ...overrides,
  };
}

describe("witnessSexSeries", () => {
  it("uses witness sex, falls back to person sex, and keeps fixed female and male buckets", () => {
    const result = witnessSexSeries([
      profileWitness({ sex: "MALE" }),
      profileWitness({ sex: "UNKNOWN", personSex: "FEMALE" }),
      profileWitness({ sex: null, personSex: "MALE" }),
      profileWitness({ sex: "UNKNOWN", personSex: "UNKNOWN" }),
    ]);

    expect(result.buckets).toEqual([
      { key: "female", count: 1 },
      { key: "male", count: 2 },
    ]);
    expect(result.total).toBe(4);
    expect(result.unknownCount).toBe(1);
    expect(result.denominator).toBe(3);
    expect(result.excluded).toEqual([{ reason: "missingSex", count: 1 }]);
    expectInvariant(result);
  });

  it("excludes redacted witnesses and redacted people with redactedWitness", () => {
    const result = witnessSexSeries([
      profileWitness({
        sex: "MALE",
        redactedAt: new Date("2020-01-01T00:00:00.000Z"),
      }),
      profileWitness({
        sex: "FEMALE",
        personRedactedAt: new Date("2020-01-01T00:00:00.000Z"),
      }),
      profileWitness({ sex: "MALE" }),
    ]);

    expect(result.buckets).toEqual([
      { key: "female", count: 0 },
      { key: "male", count: 1 },
    ]);
    expect(result.excluded).toEqual([{ reason: "redactedWitness", count: 2 }]);
    expect(result.unknownCount).toBe(2);
    expect(result.denominator).toBe(1);
    expect(result.total).toBe(3);
    expectInvariant(result);
  });

  it("keeps the unfiltered production split of three male witnesses", () => {
    const result = witnessSexSeries([
      profileWitness({ sex: "MALE" }),
      profileWitness({ sex: "MALE" }),
      profileWitness({ sex: "MALE" }),
    ]);

    expect(result.buckets).toEqual([
      { key: "female", count: 0 },
      { key: "male", count: 3 },
    ]);
    expect(result.denominator).toBe(3);
    expect(result.unknownCount).toBe(0);
    expect(result.total).toBe(3);
    expectInvariant(result);
  });
});

describe("witnessAgeSeries", () => {
  it("derives closed age brackets from ageYears", () => {
    const result = witnessAgeSeries([
      profileWitness({ ageYears: 0 }),
      profileWitness({ ageYears: 12 }),
      profileWitness({ ageYears: 13 }),
      profileWitness({ ageYears: 17 }),
      profileWitness({ ageYears: 18 }),
      profileWitness({ ageYears: 29 }),
      profileWitness({ ageYears: 30 }),
      profileWitness({ ageYears: 44 }),
      profileWitness({ ageYears: 45 }),
      profileWitness({ ageYears: 59 }),
      profileWitness({ ageYears: 60 }),
      profileWitness({ ageYears: 91 }),
    ]);

    expect(result.buckets).toEqual([
      { key: "0 a 12", count: 2 },
      { key: "13 a 17", count: 2 },
      { key: "18 a 29", count: 2 },
      { key: "30 a 44", count: 2 },
      { key: "45 a 59", count: 2 },
      { key: "60 ou mais", count: 2 },
    ]);
    expect(result.denominator).toBe(12);
    expect(result.unknownCount).toBe(0);
    expectInvariant(result);
  });

  it("uses a normalized free-text ageBracket when ageYears is missing", () => {
    const result = witnessAgeSeries([
      profileWitness({ ageBracket: "  jovem   adulto  " }),
      profileWitness({ ageYears: 24 }),
      profileWitness({}),
    ]);

    expect(result.buckets.find((bucket) => bucket.key === "18 a 29")).toEqual({
      key: "18 a 29",
      count: 1,
    });
    expect(result.buckets.find((bucket) => bucket.key === "jovem adulto")).toEqual({
      key: "jovem adulto",
      count: 1,
    });
    expect(result.excluded).toEqual([{ reason: "missingAge", count: 1 }]);
    expect(result.unknownCount).toBe(1);
    expect(result.denominator).toBe(2);
    expect(result.total).toBe(3);
    expectInvariant(result);
  });

  it("excludes redacted witnesses from the age recorte", () => {
    const result = witnessAgeSeries([
      profileWitness({
        ageYears: 40,
        redactedAt: new Date("2020-01-01T00:00:00.000Z"),
      }),
      profileWitness({ ageYears: 24 }),
    ]);

    expect(result.buckets.find((bucket) => bucket.key === "30 a 44")?.count).toBe(0);
    expect(result.buckets.find((bucket) => bucket.key === "18 a 29")?.count).toBe(1);
    expect(result.excluded).toEqual([{ reason: "redactedWitness", count: 1 }]);
    expectInvariant(result);
  });

  it("keeps the unfiltered production age coverage of one witness in 18 a 29", () => {
    const result = witnessAgeSeries([
      profileWitness({ ageYears: 24 }),
      profileWitness({}),
      profileWitness({}),
    ]);

    expect(result.buckets.find((bucket) => bucket.key === "18 a 29")).toEqual({
      key: "18 a 29",
      count: 1,
    });
    expect(result.unknownCount).toBe(2);
    expect(result.total).toBe(3);
    expect(result.denominator).toBe(1);
    expectInvariant(result);
  });
});

describe("witnessOccupationSeries", () => {
  it("groups occupations case-insensitively and keeps the first spelling", () => {
    const result = witnessOccupationSeries([
      profileWitness({ occupation: "  Role   One  " }),
      profileWitness({ occupation: "role one" }),
      profileWitness({ occupation: "Role Two" }),
      profileWitness({ occupation: "   " }),
      profileWitness({}),
    ]);

    expect(result.buckets).toEqual([
      { key: "Role One", count: 2 },
      { key: "Role Two", count: 1 },
    ]);
    expect(result.excluded).toEqual([{ reason: "missingOccupation", count: 2 }]);
    expect(result.unknownCount).toBe(2);
    expect(result.denominator).toBe(3);
    expect(result.total).toBe(5);
    expectInvariant(result);
  });

  it("excludes redacted witnesses from the occupation recorte", () => {
    const result = witnessOccupationSeries([
      profileWitness({
        occupation: "Role One",
        personRedactedAt: new Date("2020-01-01T00:00:00.000Z"),
      }),
      profileWitness({ occupation: "Role Two" }),
    ]);

    expect(result.buckets).toEqual([{ key: "Role Two", count: 1 }]);
    expect(result.excluded).toEqual([{ reason: "redactedWitness", count: 1 }]);
    expectInvariant(result);
  });

  it("keeps the unfiltered production occupation coverage of one recorded occupation", () => {
    const result = witnessOccupationSeries([
      profileWitness({ occupation: "Role One" }),
      profileWitness({}),
      profileWitness({}),
    ]);

    expect(result.buckets).toEqual([{ key: "Role One", count: 1 }]);
    expect(result.unknownCount).toBe(2);
    expect(result.total).toBe(3);
    expect(result.denominator).toBe(1);
    expectInvariant(result);
  });
});

describe("beingsSeries", () => {
  it("counts cases with beings and treats missing child rows as unregistered", () => {
    const result = beingsSeries([
      { objectCount: 1, beingCount: 2 },
      { objectCount: 0, beingCount: 0 },
      { objectCount: 0, beingCount: 0 },
    ]);

    expect(result.buckets).toEqual([{ key: "withBeings", count: 1 }]);
    expect(result.denominator).toBe(1);
    expect(result.unknownCount).toBe(2);
    expect(result.total).toBe(3);
    expect(result.excluded).toEqual([{ reason: "missingBeings", count: 2 }]);
    expect(shareOfDenominator(1, result.total)).toBeCloseTo(33.333, 2);
    expectInvariant(result);
  });
});
