// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ZodError } from "zod";

import type { Case } from "@/generated/prisma/client";

import {
  boundingBoxSchema,
  buildCaseWhere,
  metricsCaseFailures,
  toCaseRecord,
  toMetricsCase,
  type MetricsCaseRow,
} from "./cases";
import { fromIsoDate, toIsoDate } from "./dates";

const row: Case = {
  id: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
  slug: "year-only-1954",
  title: "Relato de 1954",
  summary: null,
  status: "DRAFT",
  publishedAt: null,
  occurredOn: new Date("1954-01-01T00:00:00.000Z"),
  datePrecision: "YEAR",
  occurredYear: 1954,
  occurredMonth: null,
  occurredDay: null,
  timeOfDayHour: null,
  timePrecision: "UNKNOWN",
  dayPeriod: "UNKNOWN",
  durationMinutes: null,
  locationPrecision: "UNKNOWN",
  uncertaintyRadiusM: null,
  countryCode: "BR",
  adminLevel1: "MG",
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: null,
  geocodeSource: null,
  hynekScale: null,
  valleeClassification: null,
  physicalEffects: [],
  environmentTags: [],
  evidenceKinds: [],
  caseCode: "1954",
  fenomId: null,
  obsidianMarkdown: null,
  openQuestions: null,
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
  updatedAt: new Date("2026-12-01T00:00:00.000Z"),
};

describe("toCaseRecord", () => {
  it("turns the DATE anchor into an ISO date", () => {
    expect(toCaseRecord(row, null).occurredOn).toBe("1954-01-01");
  });

  it("refuses a YEAR row that carries a month", () => {
    expect(() => toCaseRecord({ ...row, occurredMonth: 1 }, null)).toThrow(
      "case.occurredMonth.mustBeNull",
    );
  });

  it("refuses a spatial precision without a point", () => {
    expect(() =>
      toCaseRecord({ ...row, locationPrecision: "CITY_CENTROID" }, null),
    ).toThrow("case.coordinates.requiredForPrecision");
  });
});

describe("buildCaseWhere", () => {
  it("returns no conditions without filters", () => {
    expect(buildCaseWhere({})).toEqual({});
  });

  it("maps every filter to its column", () => {
    expect(
      buildCaseWhere({
        uf: "MG",
        ibgeMunicipalityCode: "3170701",
        yearFrom: 1990,
        yearTo: 1999,
        locationPrecisions: ["CITY_CENTROID"],
        datePrecisions: ["EXACT", "MONTH"],
        status: "PUBLISHED",
      }),
    ).toEqual({
      adminLevel1: "MG",
      ibgeMunicipalityCode: "3170701",
      occurredYear: { gte: 1990, lte: 1999 },
      locationPrecision: { in: ["CITY_CENTROID"] },
      datePrecision: { in: ["EXACT", "MONTH"] },
      status: "PUBLISHED",
    });
  });

  it("supports an open-ended period", () => {
    expect(buildCaseWhere({ yearFrom: 1970 })).toEqual({
      occurredYear: { gte: 1970, lte: undefined },
    });
  });
});

describe("boundingBoxSchema", () => {
  it("rejects an inverted or out of range box", () => {
    expect(boundingBoxSchema.safeParse({ west: 10, south: 0, east: -10, north: 1 }).success).toBe(false);
    expect(boundingBoxSchema.safeParse({ west: 0, south: 0, east: 1, north: 91 }).success).toBe(false);
    expect(boundingBoxSchema.safeParse({ west: -51, south: -23, east: -40, north: -14 }).success).toBe(true);
  });
});

const metricsRow: MetricsCaseRow = {
  id: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
  caseCode: "1954",
  slug: "year-only-1954",
  fenomId: null,
  title: "Relato de 1954",
  status: "DRAFT",
  occurredYear: 1954,
  occurredMonth: null,
  occurredDay: null,
  occurredOn: new Date("1954-01-01T00:00:00.000Z"),
  datePrecision: "YEAR",
  countryCode: "BR",
  adminLevel1: "MG",
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: null,
  locationPrecision: "UNKNOWN",
  hynekScale: "NL",
  valleeClassification: null,
  dayPeriod: "UNKNOWN",
  timeOfDayHour: null,
  physicalEffects: [],
  environmentTags: [],
  _count: { sources: 2, mediaAssets: 3 },
};

describe("toMetricsCase", () => {
  it("accepts a draft case with a null fenom_id and omits the Markdown body", () => {
    const record = toMetricsCase(metricsRow, null);
    expect(record).toMatchObject({
      caseCode: "1954",
      fenomId: null,
      status: "DRAFT",
      sourceCount: 2,
      mediaCount: 3,
    });
    expect(record).not.toHaveProperty("obsidianMarkdown");
  });

  it("reports the case_code and field when the row is invalid", () => {
    try {
      toMetricsCase({ ...metricsRow, slug: "Year Only" }, null);
      throw new Error("expected the invalid row to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(ZodError);
      expect(metricsCaseFailures(metricsRow.caseCode, error as ZodError)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ caseCode: "1954", field: "slug" }),
        ]),
      );
    }
  });
});

describe("dates", () => {
  it("round-trips a DATE without shifting the day", () => {
    expect(toIsoDate(fromIsoDate("1977-10-20"))).toBe("1977-10-20");
  });
});
