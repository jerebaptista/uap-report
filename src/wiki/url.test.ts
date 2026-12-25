import { describe, expect, it } from "vitest";

import { parseWikiSearch, wikiHref } from "./url";

describe("wiki URL", () => {
  it("reads search, year and month from the query", () => {
    expect(parseWikiSearch({ q: "itupeva", year: "1997", month: "4" })).toEqual({
      q: "itupeva",
      year: [1997],
      month: [4],
      tag: [],
    });
  });

  it("round-trips a filtered list link", () => {
    const filters = parseWikiSearch("q=varginha&year=1996&month=1");
    expect(wikiHref(filters)).toBe("/cases?q=varginha&year=1996&month=1");
  });
});
