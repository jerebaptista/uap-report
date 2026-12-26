import { describe, expect, it } from "vitest";

import {
  applyMetricsFilters,
  applySelection,
  clearFilters,
  ORIGIN_DIMENSIONS,
  removeFilterValue,
} from "./filter";
import { EMPTY_FILTERS } from "./url";
import { metricsCase } from "./test-fixture";

const yearOnly = metricsCase({
  slug: "year-only",
  caseCode: "1954",
  title: "Relato de 1954",
  datePrecision: "YEAR",
  occurredYear: 1954,
  occurredMonth: null,
  occurredDay: null,
  adminLevel1: "GO",
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: null,
});

const monthOnly = metricsCase({
  slug: "month-only",
  caseCode: "1960",
  datePrecision: "MONTH",
  occurredYear: 1960,
  occurredMonth: 6,
  occurredDay: null,
  adminLevel1: "SP",
});

const approximate = metricsCase({
  slug: "approx",
  caseCode: "1977",
  datePrecision: "APPROXIMATE",
  occurredYear: 1977,
  occurredMonth: 10,
  occurredDay: null,
  adminLevel1: "PA",
});

const leapDay = metricsCase({
  slug: "leap-day",
  caseCode: "2020",
  datePrecision: "EXACT",
  occurredYear: 2020,
  occurredMonth: 2,
  occurredDay: 29,
  adminLevel1: "RJ",
});

const noUf = metricsCase({
  slug: "no-uf",
  caseCode: "9340",
  adminLevel1: null,
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: null,
  locationPrecision: "UNKNOWN",
  coordinates: null,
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

const namedUf = metricsCase({
  slug: "named-uf",
  caseCode: "1971",
  adminLevel1: "Minas Gerais",
  ibgeMunicipalityCode: null,
});

const ibgeOnly = metricsCase({
  slug: "ibge-only",
  caseCode: "1972",
  adminLevel1: null,
  ibgeMunicipalityCode: "3170701",
});

const nightHour = metricsCase({
  slug: "night-hour",
  caseCode: "1996",
  occurredYear: 1996,
  occurredMonth: 1,
  occurredDay: 20,
  hynekScale: "CE_I",
  valleeClassification: "MA",
  adminLevel1: "MG",
  dayPeriod: "NIGHT",
  timeOfDayHour: 21,
});

const cases = [
  yearOnly,
  monthOnly,
  approximate,
  leapDay,
  noUf,
  abroad,
  namedUf,
  ibgeOnly,
  nightHour,
];

describe("applyMetricsFilters", () => {
  it("returns every case when the recorte is empty", () => {
    expect(applyMetricsFilters(cases, EMPTY_FILTERS)).toHaveLength(cases.length);
  });

  it("keeps a year-only case when the year matches and drops it from a month cut", () => {
    expect(
      applyMetricsFilters(cases, { ...EMPTY_FILTERS, year: [1954] }).map((row) => row.slug),
    ).toEqual(["year-only"]);
    expect(applyMetricsFilters([yearOnly], { ...EMPTY_FILTERS, month: [1] })).toEqual([]);
  });

  it("keeps a month-only case on year and month, and drops it from a day cut", () => {
    expect(
      applyMetricsFilters(cases, { ...EMPTY_FILTERS, year: [1960], month: [6] }).map(
        (row) => row.slug,
      ),
    ).toEqual(["month-only"]);
    expect(applyMetricsFilters(cases, { ...EMPTY_FILTERS, md: ["06-01"] })).toEqual([]);
  });

  it("keeps a decade-precision case when the year filter matches its stored year", () => {
    const decadeOnly = metricsCase({
      slug: "decade-only",
      caseCode: "1970",
      datePrecision: "DECADE",
      occurredYear: 1970,
      occurredMonth: null,
      occurredDay: null,
    });
    expect(
      applyMetricsFilters([decadeOnly], { ...EMPTY_FILTERS, year: [1970] }).map(
        (row) => row.slug,
      ),
    ).toEqual(["decade-only"]);
    expect(
      applyMetricsFilters([decadeOnly], { ...EMPTY_FILTERS, month: [1] }),
    ).toEqual([]);
  });

  it("keeps an approximate case on year and decade, and drops it from month, ym and md", () => {
    expect(
      applyMetricsFilters([approximate], { ...EMPTY_FILTERS, year: [1977] }).map(
        (row) => row.slug,
      ),
    ).toEqual(["approx"]);
    expect(
      applyMetricsFilters([approximate], { ...EMPTY_FILTERS, decade: [1970] }).map(
        (row) => row.slug,
      ),
    ).toEqual(["approx"]);
    expect(applyMetricsFilters([approximate], { ...EMPTY_FILTERS, month: [10] })).toEqual([]);
    expect(applyMetricsFilters([approximate], { ...EMPTY_FILTERS, ym: ["1977-10"] })).toEqual(
      [],
    );
    expect(applyMetricsFilters([approximate], { ...EMPTY_FILTERS, md: ["10-20"] })).toEqual([]);
  });

  it("matches md=02-29 against an exact leap day", () => {
    expect(
      applyMetricsFilters(cases, { ...EMPTY_FILTERS, md: ["02-29"] }).map((row) => row.slug),
    ).toEqual(["leap-day"]);
  });

  it("drops case 9340 with no UF, and never treats case 1016 in PY as a Brazilian UF", () => {
    expect(applyMetricsFilters([noUf], { ...EMPTY_FILTERS, uf: ["MG"] })).toEqual([]);
    expect(applyMetricsFilters([abroad], { ...EMPTY_FILTERS, uf: ["MG"] })).toEqual([]);
    expect(applyMetricsFilters([abroad], { ...EMPTY_FILTERS, region: ["sudeste"] })).toEqual(
      [],
    );
  });

  it("normalizes UF from a full name and from the IBGE prefix", () => {
    expect(
      applyMetricsFilters(cases, { ...EMPTY_FILTERS, uf: ["MG"] })
        .map((row) => row.slug)
        .sort(),
    ).toEqual(["ibge-only", "named-uf", "night-hour"]);
  });

  it("filters period and hour", () => {
    expect(
      applyMetricsFilters(cases, { ...EMPTY_FILTERS, period: ["NIGHT"], hour: [21] }).map(
        (row) => row.slug,
      ),
    ).toEqual(["night-hour"]);
    expect(applyMetricsFilters([nightHour], { ...EMPTY_FILTERS, hour: [8] })).toEqual([]);
  });

  it("combines different dimensions with AND and the same dimension with OR", () => {
    const bothYears = applyMetricsFilters(cases, {
      ...EMPTY_FILTERS,
      year: [1954, 1996],
    });
    expect(bothYears.map((row) => row.slug).sort()).toEqual(["night-hour", "year-only"]);

    const yearAndUf = applyMetricsFilters(cases, {
      ...EMPTY_FILTERS,
      year: [1996],
      uf: ["MG"],
      hynek: ["CE_I"],
    });
    expect(yearAndUf.map((row) => row.slug)).toEqual(["night-hour"]);

    expect(
      applyMetricsFilters(cases, {
        ...EMPTY_FILTERS,
        year: [1996],
        uf: ["SP"],
      }),
    ).toEqual([]);
  });

  it("lets the origin chart ignore its own filter", () => {
    const sameUf = [{ ...yearOnly, adminLevel1: "MG" }, nightHour];
    expect(
      applyMetricsFilters(sameUf, { ...EMPTY_FILTERS, year: [1996], uf: ["MG"] }).map(
        (row) => row.slug,
      ),
    ).toEqual(["night-hour"]);
    expect(
      applyMetricsFilters(
        sameUf,
        { ...EMPTY_FILTERS, year: [1996], uf: ["MG"] },
        { ignoreDimension: ORIGIN_DIMENSIONS.yearSeries },
      )
        .map((row) => row.slug)
        .sort(),
    ).toEqual(["night-hour", "year-only"]);
  });

  it("matches effect filters and lets the effects origin ignore effect and hynek", () => {
    const withMarks = metricsCase({
      slug: "with-marks",
      hynekScale: "CE_II",
      physicalEffects: ["GROUND_MARKS"],
    });
    const withVehicle = metricsCase({
      slug: "with-vehicle",
      hynekScale: "NL",
      physicalEffects: ["VEHICLE_FAILURE"],
    });
    const casesWithEffects = [withMarks, withVehicle];

    expect(
      applyMetricsFilters(casesWithEffects, {
        ...EMPTY_FILTERS,
        effect: ["GROUND_MARKS"],
      }).map((row) => row.slug),
    ).toEqual(["with-marks"]);

    expect(
      applyMetricsFilters(
        casesWithEffects,
        { ...EMPTY_FILTERS, effect: ["GROUND_MARKS"], hynek: ["NL"] },
        { ignoreDimension: ORIGIN_DIMENSIONS.effectSeries },
      )
        .map((row) => row.slug)
        .sort(),
    ).toEqual(["with-vehicle"]);

    expect(
      applyMetricsFilters(
        casesWithEffects,
        { ...EMPTY_FILTERS, effect: ["GROUND_MARKS"], hynek: ["NL"] },
        { ignoreDimension: ORIGIN_DIMENSIONS.effectMatrix },
      )
        .map((row) => row.slug)
        .sort(),
    ).toEqual(["with-marks", "with-vehicle"]);
  });

  it("matches environment filters and lets the environment origin ignore environment and hynek", () => {
    const rural = metricsCase({
      slug: "rural",
      hynekScale: "CE_II",
      environmentTags: ["RURAL"],
    });
    const urban = metricsCase({
      slug: "urban",
      hynekScale: "NL",
      environmentTags: ["URBAN"],
    });
    const casesWithEnvironment = [rural, urban];

    expect(
      applyMetricsFilters(casesWithEnvironment, {
        ...EMPTY_FILTERS,
        environment: ["RURAL"],
      }).map((row) => row.slug),
    ).toEqual(["rural"]);

    expect(
      applyMetricsFilters(
        casesWithEnvironment,
        { ...EMPTY_FILTERS, environment: ["RURAL"], hynek: ["NL"] },
        { ignoreDimension: ORIGIN_DIMENSIONS.environmentSeries },
      )
        .map((row) => row.slug)
        .sort(),
    ).toEqual(["urban"]);

    expect(
      applyMetricsFilters(
        casesWithEnvironment,
        { ...EMPTY_FILTERS, environment: ["RURAL"], hynek: ["NL"] },
        { ignoreDimension: ORIGIN_DIMENSIONS.environmentMatrix },
      )
        .map((row) => row.slug)
        .sort(),
    ).toEqual(["rural", "urban"]);
  });
});

describe("applySelection and clearFilters", () => {
  it("toggles a value on click and clears filters without touching the query object identity of view", () => {
    const selected = applySelection(EMPTY_FILTERS, { dimension: "uf", value: "MG" });
    expect(selected.uf).toEqual(["MG"]);
    expect(applySelection(selected, { dimension: "uf", value: "MG" }).uf).toEqual([]);
    expect(clearFilters()).toEqual(EMPTY_FILTERS);
  });

  it("toggles São Paulo off when filters.city already has sao paulo", () => {
    const selected = applySelection(
      { ...EMPTY_FILTERS, city: ["sao paulo"] },
      { dimension: "city", value: "São Paulo" },
    );
    expect(selected.city).toEqual([]);
    expect(
      removeFilterValue({ ...EMPTY_FILTERS, city: ["sao paulo"] }, "city", "São Paulo").city,
    ).toEqual([]);
  });
});
