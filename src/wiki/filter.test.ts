import { describe, expect, it } from "vitest";

import { applyWikiFilters, buildWikiTagIndex, wikiFilterYears, wikiHasTagData } from "./filter";
import { wikiCase } from "./test-fixture";
import { EMPTY_WIKI_FILTERS } from "./url";

const yearOnly = wikiCase({
  slug: "year-only",
  caseCode: "1954",
  title: "Relato de 1954",
  datePrecision: "YEAR",
  occurredYear: 1954,
  occurredMonth: null,
  occurredDay: null,
});

const january = wikiCase({
  slug: "varginha",
  caseCode: "4430",
  title: "Caso Varginha",
  occurredYear: 1996,
  occurredMonth: 1,
  occurredDay: 20,
});

describe("wikiFilterYears", () => {
  it("lists unique years and skips decade-only cases", () => {
    const decade = wikiCase({
      slug: "decade-1970",
      title: "Relato da década",
      datePrecision: "DECADE",
      occurredYear: 1970,
      occurredMonth: null,
      occurredDay: null,
    });
    expect(wikiFilterYears([yearOnly, january, decade, january])).toEqual(["1954", "1996"]);
  });
});

describe("applyWikiFilters", () => {
  it("keeps every listed case when no filter is set", () => {
    expect(applyWikiFilters([yearOnly, january], EMPTY_WIKI_FILTERS)).toHaveLength(2);
  });

  it("searches title, code, slug and place", () => {
    expect(
      applyWikiFilters([yearOnly, january], { ...EMPTY_WIKI_FILTERS, q: "4430" }).map(
        (record) => record.slug,
      ),
    ).toEqual(["varginha"]);
    expect(
      applyWikiFilters([yearOnly, january], { ...EMPTY_WIKI_FILTERS, q: "year-only" }).map(
        (record) => record.slug,
      ),
    ).toEqual(["year-only"]);
  });

  it("filters by year", () => {
    expect(
      applyWikiFilters([yearOnly, january], { ...EMPTY_WIKI_FILTERS, year: [1996] }).map(
        (record) => record.slug,
      ),
    ).toEqual(["varginha"]);
  });

  it("keeps a year-only case out of a month list", () => {
    expect(
      applyWikiFilters([yearOnly, january], { ...EMPTY_WIKI_FILTERS, month: [1] }).map(
        (record) => record.slug,
      ),
    ).toEqual(["varginha"]);
  });

  it("does not apply a tag filter when tag data is missing", () => {
    const empty = { tags: [], tagsBySlug: {} };
    expect(wikiHasTagData(empty)).toBe(false);
    expect(
      applyWikiFilters([january], { ...EMPTY_WIKI_FILTERS, tag: ["noite"] }, empty),
    ).toHaveLength(1);
  });

  it("filters by tag when assignments exist", () => {
    const tags = {
      tags: [{ slug: "noite", labelPtBr: "Noite", labelPtPt: "Noite" }],
      tagsBySlug: { varginha: ["noite"] },
    };
    expect(wikiHasTagData(tags)).toBe(true);
    expect(
      applyWikiFilters([yearOnly, january], { ...EMPTY_WIKI_FILTERS, tag: ["noite"] }, tags).map(
        (record) => record.slug,
      ),
    ).toEqual(["varginha"]);
  });

  it("keeps tags with the same slug in different namespaces apart", () => {
    const tags = buildWikiTagIndex([
      {
        caseSlug: "varginha",
        namespace: "tema",
        slug: "noite",
        labelPtBr: "Noite",
        labelPtPt: "Noite",
      },
      {
        caseSlug: "year-only",
        namespace: "fenomeno",
        slug: "noite",
        labelPtBr: "Noite lunar",
        labelPtPt: null,
      },
    ]);
    expect(tags.tags.map((tag) => tag.slug)).toEqual(["fenomeno:noite", "tema:noite"]);
    expect(tags.tagsBySlug).toEqual({
      varginha: ["tema:noite"],
      "year-only": ["fenomeno:noite"],
    });
    expect(
      applyWikiFilters(
        [yearOnly, january],
        { ...EMPTY_WIKI_FILTERS, tag: ["tema:noite"] },
        tags,
      ).map((record) => record.slug),
    ).toEqual(["varginha"]);
  });
});
