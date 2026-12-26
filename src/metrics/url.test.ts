import { describe, expect, it } from "vitest";

import {
  EMPTY_FILTERS,
  EMPTY_VIEW,
  parseMetricsSearch,
  serializeMetricsSearch,
} from "./url";

describe("parseMetricsSearch", () => {
  it("reads a shared link with filters and view mode", () => {
    const parsed = parseMetricsSearch(
      "q=varginha&decade=1990&year=1996&month=1&ym=1996-01&md=01-20&uf=MG&region=sudeste&city=Varginha&hynek=CE_I&vallee=AN&period=NIGHT&hour=21&effect=GROUND_MARKS&environment=RURAL&series=year&geo=uf&hynekView=scale",
    );

    expect(parsed.filters).toEqual({
      q: "varginha",
      decade: [1990],
      year: [1996],
      month: [1],
      ym: ["1996-01"],
      md: ["01-20"],
      uf: ["MG"],
      region: ["sudeste"],
      city: ["Varginha"],
      hynek: ["CE_I"],
      vallee: ["AN"],
      period: ["NIGHT"],
      hour: [21],
      effect: ["GROUND_MARKS"],
      environment: ["RURAL"],
    });
    expect(parsed.view).toEqual({
      series: "year",
      geo: "uf",
      hynekView: "scale",
    });
    expect(parsed.rejected).toEqual([]);
  });

  it("keeps repeated values of the same dimension as a union", () => {
    const parsed = parseMetricsSearch("uf=MG&uf=SP&year=1954&year=1957&hour=3&hour=21");
    expect(parsed.filters.uf).toEqual(["MG", "SP"]);
    expect(parsed.filters.year).toEqual([1954, 1957]);
    expect(parsed.filters.hour).toEqual([3, 21]);
  });

  it("normalizes a UF written as a full name", () => {
    expect(parseMetricsSearch("uf=Minas Gerais").filters.uf).toEqual(["MG"]);
  });

  it("accepts md=02-29 and rejects md=02-30 and md=04-31", () => {
    expect(parseMetricsSearch("md=02-29").filters.md).toEqual(["02-29"]);
    const rejected = parseMetricsSearch("md=02-30&md=04-31&year=1977");
    expect(rejected.filters.md).toEqual([]);
    expect(rejected.filters.year).toEqual([1977]);
    expect(rejected.rejected).toEqual([
      { key: "md", value: "02-30" },
      { key: "md", value: "04-31" },
    ]);
  });

  it("drops unknown view values and keeps the defaults", () => {
    const parsed = parseMetricsSearch("series=pie&geo=heat&hynekView=3d");
    expect(parsed.view).toEqual(EMPTY_VIEW);
  });

  it("rejects prototype keys in uf and region instead of keeping inherited values", () => {
    const parsed = parseMetricsSearch("uf=constructor&region=constructor&region=__proto__");
    expect(parsed.filters.uf).toEqual([]);
    expect(parsed.filters.region).toEqual([]);
    expect(parsed.rejected).toEqual([
      { key: "uf", value: "constructor" },
      { key: "region", value: "constructor" },
      { key: "region", value: "__proto__" },
    ]);
  });
});

describe("serializeMetricsSearch", () => {
  it("round-trips a shared recorte so a reload restores the same state", () => {
    const original = parseMetricsSearch(
      "q=colares&uf=PA&hynek=CE_I&period=NIGHT&hour=22&series=decade&geo=pins&hynekView=matrix",
    );
    const again = parseMetricsSearch(serializeMetricsSearch(original.filters, original.view));
    expect(again.filters).toEqual(original.filters);
    expect(again.view).toEqual(original.view);
  });

  it("omits empty filters and default view values", () => {
    expect(serializeMetricsSearch(EMPTY_FILTERS, EMPTY_VIEW)).toBe("");
  });

  it("round-trips a scoped city filter", () => {
    const parsed = parseMetricsSearch("city=BR%7CMG%7Cbom%20jesus");
    expect(parsed.filters.city).toEqual(["BR|MG|bom jesus"]);
    expect(serializeMetricsSearch(parsed.filters, parsed.view)).toBe("city=BR%7CMG%7Cbom+jesus");
  });
});
