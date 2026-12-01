import { describe, expect, it } from "vitest";

import {
  DOCUMENTATION_INDEX_WEIGHTS,
  calculateDocumentationIndex,
  type DocumentationIndexInput,
} from "./documentation-index";

const empty: DocumentationIndexInput = {
  sources: [],
  witnessPersonIds: [],
  evidenceKinds: [],
  locationPrecision: "UNKNOWN",
  datePrecision: "YEAR",
};

describe("calculateDocumentationIndex", () => {
  it("weights add up to 100", () => {
    const total = Object.values(DOCUMENTATION_INDEX_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(total).toBe(100);
  });

  it("scores 0 for a case with no documentation", () => {
    expect(calculateDocumentationIndex(empty)).toEqual({
      score: 0,
      breakdown: {
        independentSources: 0,
        officialRecord: 0,
        multipleWitnesses: 0,
        complementaryEvidence: 0,
        spatialPrecision: 0,
        temporalPrecision: 0,
      },
    });
  });

  it("scores 100 when every criterion is met", () => {
    const result = calculateDocumentationIndex({
      sources: [
        { kind: "OFFICIAL_RECORD", publisher: "Arquivo Nacional" },
        { kind: "ARTICLE", publisher: "Folha de S.Paulo" },
      ],
      witnessPersonIds: ["p1", "p2"],
      evidenceKinds: ["ARCHIVE_PHOTO"],
      locationPrecision: "EXACT_SITE",
      datePrecision: "EXACT",
    });
    expect(result.score).toBe(100);
  });

  describe("independent sources", () => {
    it("needs two distinct publishers", () => {
      const sources = [
        { kind: "ARTICLE", publisher: "Jornal A" },
        { kind: "BOOK", publisher: "Editora B" },
      ] as const;
      expect(calculateDocumentationIndex({ ...empty, sources }).breakdown.independentSources).toBe(20);
      expect(
        calculateDocumentationIndex({ ...empty, sources: [sources[0]] }).breakdown.independentSources,
      ).toBe(0);
    });

    it("does not count the same publisher twice, ignoring case and spaces", () => {
      const result = calculateDocumentationIndex({
        ...empty,
        sources: [
          { kind: "ARTICLE", publisher: "Jornal A" },
          { kind: "ARTICLE", publisher: " jornal a " },
        ],
      });
      expect(result.breakdown.independentSources).toBe(0);
    });

    it("never counts sources without a publisher as independent", () => {
      const result = calculateDocumentationIndex({
        ...empty,
        sources: [
          { kind: "ARTICLE", publisher: null },
          { kind: "ARTICLE", publisher: null },
        ],
      });
      expect(result.breakdown.independentSources).toBe(0);
    });
  });

  it("gives 25 points for an official record only", () => {
    const official = calculateDocumentationIndex({
      ...empty,
      sources: [{ kind: "OFFICIAL_RECORD", publisher: null }],
    });
    const article = calculateDocumentationIndex({
      ...empty,
      sources: [{ kind: "ARTICLE", publisher: null }],
    });
    expect(official.score).toBe(25);
    expect(article.score).toBe(0);
  });

  it("needs two different people for multiple witnesses", () => {
    expect(
      calculateDocumentationIndex({ ...empty, witnessPersonIds: ["p1", "p1"] }).breakdown.multipleWitnesses,
    ).toBe(0);
    expect(
      calculateDocumentationIndex({ ...empty, witnessPersonIds: ["p1", "p2"] }).breakdown.multipleWitnesses,
    ).toBe(20);
  });

  it("gives complementary evidence points for any evidence kind", () => {
    expect(
      calculateDocumentationIndex({ ...empty, evidenceKinds: ["RADAR_RECORD"] }).breakdown
        .complementaryEvidence,
    ).toBe(20);
  });

  describe("precision", () => {
    it.each(["EXACT_SITE", "NEIGHBORHOOD"] as const)("rewards %s locations", (locationPrecision) => {
      expect(calculateDocumentationIndex({ ...empty, locationPrecision }).breakdown.spatialPrecision).toBe(8);
    });

    it.each(["CITY_CENTROID", "STATE_CENTROID", "REGION_APPROX", "COUNTRY_CENTROID", "UNKNOWN"] as const)(
      "does not reward %s locations",
      (locationPrecision) => {
        expect(calculateDocumentationIndex({ ...empty, locationPrecision }).breakdown.spatialPrecision).toBe(0);
      },
    );

    it("rewards only exact dates", () => {
      expect(calculateDocumentationIndex({ ...empty, datePrecision: "EXACT" }).breakdown.temporalPrecision).toBe(7);
      expect(calculateDocumentationIndex({ ...empty, datePrecision: "MONTH" }).breakdown.temporalPrecision).toBe(0);
    });
  });
});
