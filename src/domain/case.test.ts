import { describe, expect, it } from "vitest";

import { caseInputSchema } from "./case";

const exactCase = {
  slug: "colares-1977",
  title: "Colares",
  occurredOn: "1977-10-20",
  datePrecision: "EXACT",
  occurredYear: 1977,
  occurredMonth: 10,
  occurredDay: 20,
  coordinates: { latitude: -0.9356, longitude: -48.2886 },
  locationPrecision: "CITY_CENTROID",
};

function issueMessages(input: unknown) {
  const result = caseInputSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe("caseInputSchema", () => {
  it("accepts an exact case and fills defaults", () => {
    const result = caseInputSchema.parse(exactCase);
    expect(result.status).toBe("DRAFT");
    expect(result.countryCode).toBe("BR");
    expect(result.timePrecision).toBe("UNKNOWN");
    expect(result.physicalEffects).toEqual([]);
  });

  describe("January bias invariant", () => {
    const yearCase = {
      ...exactCase,
      occurredOn: "1977-01-01",
      datePrecision: "YEAR",
      occurredMonth: null,
      occurredDay: null,
    };

    it.each(["YEAR", "DECADE"])(
      "accepts a null occurredMonth when datePrecision is %s",
      (datePrecision) => {
        const occurredYear = datePrecision === "DECADE" ? 1970 : 1977;
        const result = caseInputSchema.safeParse({
          ...yearCase,
          datePrecision,
          occurredYear,
          occurredOn: `${occurredYear}-01-01`,
        });
        expect(result.success).toBe(true);
      },
    );

    it.each(["YEAR", "DECADE"])(
      "rejects occurredMonth 1 when datePrecision is %s",
      (datePrecision) => {
        const occurredYear = datePrecision === "DECADE" ? 1970 : 1977;
        expect(
          issueMessages({
            ...yearCase,
            datePrecision,
            occurredYear,
            occurredOn: `${occurredYear}-01-01`,
            occurredMonth: 1,
          }),
        ).toContain("case.occurredMonth.mustBeNull");
      },
    );

    it("requires occurredMonth for EXACT and MONTH", () => {
      expect(issueMessages({ ...exactCase, occurredMonth: null })).toContain(
        "case.occurredMonth.required",
      );
      expect(
        issueMessages({
          ...exactCase,
          datePrecision: "MONTH",
          occurredMonth: null,
          occurredDay: null,
          occurredOn: "1977-01-01",
        }),
      ).toContain("case.occurredMonth.required");
    });

    it("allows a null month for APPROXIMATE dates anchored on January", () => {
      expect(
        caseInputSchema.safeParse({
          ...yearCase,
          datePrecision: "APPROXIMATE",
        }).success,
      ).toBe(true);
    });
  });

  describe("date anchor", () => {
    it("requires the day only for EXACT", () => {
      expect(issueMessages({ ...exactCase, occurredDay: null })).toContain(
        "case.occurredDay.required",
      );
      expect(
        issueMessages({
          ...exactCase,
          datePrecision: "MONTH",
          occurredOn: "1977-10-01",
        }),
      ).toContain("case.occurredDay.mustBeNull");
    });

    it("keeps occurredOn consistent with year, month and day", () => {
      expect(issueMessages({ ...exactCase, occurredYear: 1978 })).toContain(
        "case.occurredOn.yearMismatch",
      );
      expect(issueMessages({ ...exactCase, occurredOn: "1977-11-20" })).toContain(
        "case.occurredOn.monthMismatch",
      );
      expect(issueMessages({ ...exactCase, occurredOn: "1977-10-21" })).toContain(
        "case.occurredOn.dayMismatch",
      );
    });

    it("anchors month precision on day 01", () => {
      expect(
        caseInputSchema.safeParse({
          ...exactCase,
          datePrecision: "MONTH",
          occurredDay: null,
          occurredOn: "1977-10-01",
        }).success,
      ).toBe(true);
    });

    it("anchors a null month on January", () => {
      expect(
        issueMessages({
          ...exactCase,
          datePrecision: "YEAR",
          occurredMonth: null,
          occurredDay: null,
          occurredOn: "1977-06-01",
        }),
      ).toContain("case.occurredOn.monthMismatch");
    });

    it("requires a decade to start on a multiple of ten", () => {
      expect(
        issueMessages({
          ...exactCase,
          datePrecision: "DECADE",
          occurredMonth: null,
          occurredDay: null,
          occurredOn: "1977-01-01",
        }),
      ).toContain("case.occurredYear.decadeStart");
    });

    it("rejects impossible calendar dates", () => {
      expect(caseInputSchema.safeParse({ ...exactCase, occurredOn: "1977-02-30" }).success).toBe(false);
    });
  });

  describe("time of day", () => {
    it("requires an hour for EXACT and APPROXIMATE precision", () => {
      expect(issueMessages({ ...exactCase, timePrecision: "EXACT" })).toContain(
        "case.timePrecision.needsHour",
      );
    });

    it("rejects an hour with PERIOD_ONLY or UNKNOWN precision", () => {
      expect(issueMessages({ ...exactCase, timeOfDayHour: 21 })).toContain(
        "case.timePrecision.hourNeedsPrecision",
      );
      expect(
        caseInputSchema.safeParse({
          ...exactCase,
          timeOfDayHour: 21,
          timePrecision: "EXACT",
        }).success,
      ).toBe(true);
    });

    it("limits the hour to 0..23", () => {
      expect(
        caseInputSchema.safeParse({ ...exactCase, timeOfDayHour: 24, timePrecision: "EXACT" }).success,
      ).toBe(false);
    });
  });

  describe("coordinates", () => {
    it("rejects a spatial precision without coordinates", () => {
      expect(issueMessages({ ...exactCase, coordinates: null })).toContain(
        "case.coordinates.requiredForPrecision",
      );
    });

    it("accepts a case without coordinates and with unknown precision", () => {
      expect(
        caseInputSchema.safeParse({
          ...exactCase,
          coordinates: null,
          locationPrecision: "UNKNOWN",
        }).success,
      ).toBe(true);
    });

    it("rejects coordinates out of range", () => {
      expect(
        caseInputSchema.safeParse({
          ...exactCase,
          coordinates: { latitude: 91, longitude: 0 },
        }).success,
      ).toBe(false);
    });
  });

  it("rejects an invalid slug and country code", () => {
    expect(caseInputSchema.safeParse({ ...exactCase, slug: "Colares 1977" }).success).toBe(false);
    expect(caseInputSchema.safeParse({ ...exactCase, countryCode: "br" }).success).toBe(false);
  });
});
