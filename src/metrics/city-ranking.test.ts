import { describe, expect, it } from "vitest";

import { cityRanking, topCityRanking } from "./city-ranking";
import { metricsCase } from "./test-fixture";

const varginha = metricsCase({
  slug: "varginha",
  caseCode: "4430",
  adminLevel1: "Minas Gerais",
  adminLevel2: "Varginha",
  ibgeMunicipalityCode: "3170701",
});

const curitibaA = metricsCase({
  slug: "curitiba-a",
  caseCode: "4101",
  adminLevel1: "Paraná",
  adminLevel2: null,
  ibgeMunicipalityCode: "4106902",
  placeName: "Bairro Batel, Curitiba (PR)",
});

const curitibaB = metricsCase({
  slug: "curitiba-b",
  caseCode: "4102",
  adminLevel1: "Paraná",
  adminLevel2: null,
  ibgeMunicipalityCode: "4106902",
  placeName: "Centro, Curitiba, PR",
});

const rioNamed = metricsCase({
  slug: "rio-named",
  caseCode: "4390",
  adminLevel1: "Rio de Janeiro",
  adminLevel2: "Rio de Janeiro",
  ibgeMunicipalityCode: "3304557",
});

const rioUnnamed = metricsCase({
  slug: "rio-unnamed",
  caseCode: "3301",
  adminLevel1: "Rio de Janeiro",
  adminLevel2: null,
  ibgeMunicipalityCode: "3304557",
  placeName: "Barra da Tijuca (trecho costeiro)",
});

const abroad = metricsCase({
  slug: "caso-augusto-leverger",
  caseCode: "1016",
  countryCode: "PY",
  adminLevel1: null,
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName:
    "Expedição de canhoneiras de Cuyabá a Assumpção; fenômeno calculado a 3 léguas de Assumpção.",
});

const abroadNamed = metricsCase({
  slug: "asuncion",
  caseCode: "1017",
  countryCode: "PY",
  adminLevel1: null,
  adminLevel2: "Asunción",
  ibgeMunicipalityCode: null,
  placeName: "Asunción",
});

const trindade = metricsCase({
  slug: "trindade",
  caseCode: "1517",
  adminLevel1: "Espírito Santo",
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: "Ilha de Trindade (ES)",
});

const acre = metricsCase({
  slug: "acre",
  caseCode: "1201",
  adminLevel1: "AC",
  adminLevel2: "Rio Branco",
  ibgeMunicipalityCode: "1200401",
});

const agua = metricsCase({
  slug: "agua",
  caseCode: "3501",
  adminLevel1: "SP",
  adminLevel2: "Águas da Prata",
  ibgeMunicipalityCode: "3500402",
});

describe("cityRanking", () => {
  it("groups Brazilian cases by IBGE code and ignores place-name spelling", () => {
    const result = cityRanking([curitibaA, curitibaB, varginha]);

    expect(result.buckets.map((bucket) => bucket.key)).toEqual(["4106902", "3170701"]);
    expect(result.buckets[0]).toMatchObject({
      key: "4106902",
      filterValue: "4106902",
      municipality: null,
      uf: "PR",
      count: 2,
    });
    expect(result.buckets[1]).toMatchObject({
      key: "3170701",
      municipality: "Varginha",
      uf: "MG",
      count: 1,
    });
    expect(result.denominator).toBe(3);
    expect(result.unknownCount).toBe(0);
  });

  it("resolves Brazilian labels from geo_municipalities_br even without admin_level_2", () => {
    const labels = new Map([
      ["4106902", { name: "Curitiba", uf: "PR" }],
      ["3170701", { name: "Varginha", uf: "MG" }],
    ]);
    const result = cityRanking([curitibaA, curitibaB, varginha], labels);

    expect(result.buckets[0]).toMatchObject({
      key: "4106902",
      filterValue: "4106902",
      municipality: "Curitiba",
      uf: "PR",
      count: 2,
    });
    expect(result.buckets[1]).toMatchObject({
      key: "3170701",
      municipality: "Varginha",
      uf: "MG",
      count: 1,
    });
  });

  it("falls back to admin_level_2 when the IBGE code is absent from geo_municipalities_br", () => {
    const result = cityRanking([varginha], new Map());

    expect(result.buckets[0]).toMatchObject({
      key: "3170701",
      municipality: "Varginha",
      uf: "MG",
    });
  });

  it("falls back to the IBGE code when geo and admin_level_2 are both missing", () => {
    const result = cityRanking([curitibaA, curitibaB], new Map());

    expect(result.buckets[0]).toMatchObject({
      key: "4106902",
      municipality: null,
      uf: "PR",
      count: 2,
    });
  });

  it("uses a municipality name already stored on another case with the same IBGE code", () => {
    const result = cityRanking([rioUnnamed, rioNamed]);

    expect(result.buckets).toHaveLength(1);
    expect(result.buckets[0]).toMatchObject({
      key: "3304557",
      municipality: "Rio de Janeiro",
      uf: "RJ",
      count: 2,
    });
  });

  it("keeps cases without a usable city out of the ranking", () => {
    const result = cityRanking([varginha, abroad, trindade]);

    expect(result.buckets.map((bucket) => bucket.key)).toEqual(["3170701"]);
    expect(result.unknownCount).toBe(2);
    expect(result.excluded).toEqual([
      { reason: "outsideBrazil", count: 1 },
      { reason: "missingCity", count: 1 },
    ]);
    expect(result.denominator + result.unknownCount).toBe(result.total);
  });

  it("shows an international city from admin_level_2 and country without inventing IBGE", () => {
    const result = cityRanking([abroadNamed, varginha]);
    const international = result.buckets.find((bucket) => bucket.countryCode === "PY");

    expect(international).toMatchObject({
      municipality: "Asunción",
      uf: null,
      countryCode: "PY",
      filterValue: "PY||asuncion",
      count: 1,
    });
    expect(international?.key).toBe("place:PY::asuncion");
    expect(result.unknownCount).toBe(0);
  });

  it("groups name-only cities by normalized spelling and keeps homonyms in different UFs apart", () => {
    const accented = metricsCase({
      slug: "asuncion-accent",
      caseCode: "1018",
      countryCode: "PY",
      adminLevel1: null,
      adminLevel2: "  Asunción  ",
      ibgeMunicipalityCode: null,
    });
    const plain = metricsCase({
      slug: "asuncion-plain",
      caseCode: "1019",
      countryCode: "PY",
      adminLevel1: null,
      adminLevel2: "asuncion",
      ibgeMunicipalityCode: null,
    });
    const emptyName = metricsCase({
      slug: "empty-city",
      caseCode: "1020",
      countryCode: "PY",
      adminLevel1: null,
      adminLevel2: "   ",
      ibgeMunicipalityCode: null,
    });
    const bomJesusMg = metricsCase({
      slug: "bom-jesus-mg",
      caseCode: "2001",
      adminLevel1: "MG",
      adminLevel2: "Bom Jesus",
      ibgeMunicipalityCode: null,
    });
    const bomJesusRs = metricsCase({
      slug: "bom-jesus-rs",
      caseCode: "2002",
      adminLevel1: "RS",
      adminLevel2: "Bom Jesus",
      ibgeMunicipalityCode: null,
    });
    const result = cityRanking([
      abroadNamed,
      accented,
      plain,
      emptyName,
      bomJesusMg,
      bomJesusRs,
    ]);

    expect(result.buckets.map((bucket) => bucket.key).sort()).toEqual([
      "place:BR:MG:bom jesus",
      "place:BR:RS:bom jesus",
      "place:PY::asuncion",
    ]);
    expect(result.buckets.find((bucket) => bucket.key === "place:PY::asuncion")?.count).toBe(3);
    expect(result.excluded).toEqual([{ reason: "outsideBrazil", count: 1 }]);
  });

  it("breaks ties with a pt-BR collator", () => {
    const result = cityRanking([acre, agua, varginha]);

    expect(result.buckets.map((bucket) => bucket.municipality)).toEqual([
      "Águas da Prata",
      "Rio Branco",
      "Varginha",
    ]);
  });

  it("keeps the top 10 unless the full list is requested", () => {
    const many = Array.from({ length: 12 }, (_, index) =>
      metricsCase({
        slug: `city-${index}`,
        adminLevel2: `Cidade ${String(index).padStart(2, "0")}`,
        ibgeMunicipalityCode: `35${String(index).padStart(5, "0")}`,
        adminLevel1: "SP",
      }),
    );
    const result = cityRanking(many);

    expect(result.buckets).toHaveLength(12);
    expect(topCityRanking(result.buckets, false)).toHaveLength(10);
    expect(topCityRanking(result.buckets, true)).toHaveLength(12);
  });
});
