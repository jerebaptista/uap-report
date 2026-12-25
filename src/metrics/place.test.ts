import { describe, expect, it } from "vitest";

import { applyMetricsFilters } from "./filter";
import { matchesCity, scopedCityFilter } from "./place";
import { metricsCase } from "./test-fixture";
import { EMPTY_FILTERS } from "./url";

const bomJesusMg = metricsCase({
  slug: "bom-jesus-mg",
  adminLevel1: "Minas Gerais",
  adminLevel2: "Bom Jesus",
  ibgeMunicipalityCode: null,
});

const bomJesusRs = metricsCase({
  slug: "bom-jesus-rs",
  adminLevel1: "RS",
  adminLevel2: "Bom Jesus",
  ibgeMunicipalityCode: null,
});

const asuncion = metricsCase({
  slug: "asuncion",
  countryCode: "PY",
  adminLevel1: null,
  adminLevel2: "Bom Jesus",
  ibgeMunicipalityCode: null,
});

describe("matchesCity", () => {
  it("keeps an unscoped city name matching every homonym", () => {
    expect(
      applyMetricsFilters([bomJesusMg, bomJesusRs, asuncion], {
        ...EMPTY_FILTERS,
        city: ["Bom Jesus"],
      }).map((record) => record.slug),
    ).toEqual(["bom-jesus-mg", "bom-jesus-rs", "asuncion"]);
  });

  it("scopes a name-only city filter to country and UF", () => {
    const scoped = scopedCityFilter(bomJesusMg);
    expect(scoped).toBe("BR|MG|bom jesus");
    expect(matchesCity(bomJesusMg, scoped!)).toBe(true);
    expect(matchesCity(bomJesusRs, scoped!)).toBe(false);
    expect(matchesCity(asuncion, scoped!)).toBe(false);
    expect(
      applyMetricsFilters([bomJesusMg, bomJesusRs, asuncion], {
        ...EMPTY_FILTERS,
        city: [scoped!],
      }).map((record) => record.slug),
    ).toEqual(["bom-jesus-mg"]);
  });

  it("treats a blank admin_level_2 as absent", () => {
    const blank = metricsCase({
      slug: "blank",
      adminLevel2: "   ",
      ibgeMunicipalityCode: null,
      placeName: null,
    });
    expect(matchesCity(blank, "Varginha")).toBe(false);
    expect(scopedCityFilter(blank)).toBeNull();
  });
});
