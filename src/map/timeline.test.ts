import { describe, expect, it } from "vitest";

import { FIXTURE_FAR, FIXTURE_NEARBY_A, FIXTURE_NEARBY_B } from "./test-fixture";
import { filterByYearRange, getYearBounds } from "./timeline";

// Synthetic cases, spread over distinct years. Only the date fields matter here.
const yearOnly1998 = {
  ...FIXTURE_NEARBY_A,
  occurredOn: "1998-01-01",
  datePrecision: "YEAR",
  occurredYear: 1998,
} as const;
const exact2005 = {
  ...FIXTURE_NEARBY_B,
  occurredOn: "2005-07-14",
  datePrecision: "EXACT",
  occurredYear: 2005,
} as const;
const decade1970s = {
  ...FIXTURE_FAR,
  occurredOn: "1970-01-01",
  datePrecision: "DECADE",
  occurredYear: 1970,
} as const;
const points = [decade1970s, yearOnly1998, exact2005];

describe("getYearBounds", () => {
  it("returns null without cases", () => {
    expect(getYearBounds([])).toBeNull();
  });

  it("spans the earliest to the latest occurred year", () => {
    expect(getYearBounds(points)).toEqual([1970, 2005]);
  });

  it("extends the upper bound through the end of a trailing decade case", () => {
    expect(getYearBounds([decade1970s])).toEqual([1970, 1979]);
  });
});

describe("filterByYearRange", () => {
  const slugs = (range: [number, number]) =>
    filterByYearRange(points, range).map((point) => point.slug);

  it("keeps every case when the range covers all years", () => {
    expect(slugs([1970, 2005])).toHaveLength(3);
  });

  it("includes year-only cases in the whole of their year, not as January", () => {
    expect(slugs([1998, 1998])).toEqual([yearOnly1998.slug]);
    expect(slugs([1990, 1998])).toContain(yearOnly1998.slug);
    expect(slugs([1999, 2004])).toEqual([]);
  });

  it("matches a decade-only case across its ten years", () => {
    expect(slugs([1975, 1979])).toEqual([decade1970s.slug]);
    expect(slugs([1980, 1990])).toEqual([]);
  });

  it("matches an exact date by its year", () => {
    expect(slugs([2005, 2005])).toEqual([exact2005.slug]);
    expect(slugs([2006, 2010])).toEqual([]);
  });
});
