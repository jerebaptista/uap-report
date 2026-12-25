import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  casePins,
  caseWikiHref,
  colorLevel,
  pinsAtCoordinate,
  ufChoropleth,
  ufMapResult,
} from "./geo";
import { BRAZIL_UFS } from "./regions";
import { metricsCase } from "./test-fixture";

const minas = metricsCase({ slug: "minas", adminLevel1: "MG" });
const named = metricsCase({
  slug: "named-uf",
  adminLevel1: "Minas Gerais",
  ibgeMunicipalityCode: null,
});
const ibgeOnly = metricsCase({
  slug: "ibge-only",
  adminLevel1: null,
  ibgeMunicipalityCode: "3170701",
});
const noUf = metricsCase({
  slug: "alto-mar",
  caseCode: "9340",
  adminLevel1: null,
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: null,
  coordinates: null,
  locationPrecision: "UNKNOWN",
});
const abroad = metricsCase({
  slug: "abroad",
  caseCode: "1016",
  countryCode: "PY",
  adminLevel1: "Asuncion",
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: "Asuncion",
  coordinates: { latitude: -25.3, longitude: -57.63 },
});
const noPin = metricsCase({
  slug: "no-pin",
  adminLevel1: "SP",
  coordinates: null,
  locationPrecision: "UNKNOWN",
});

describe("ufChoropleth", () => {
  it("counts every Brazilian UF and never turns 1016 or PY into a UF", () => {
    const result = ufChoropleth([minas, named, ibgeOnly, noUf, abroad]);
    expect(result.buckets).toHaveLength(27);
    expect(result.buckets.map((bucket) => bucket.key)).toEqual([...BRAZIL_UFS]);
    expect(result.buckets.find((bucket) => bucket.key === "MG")?.count).toBe(3);
    expect(result.buckets.find((bucket) => bucket.key === "PY")).toBeUndefined();
    expect(result.excluded).toEqual([
      { reason: "missingUf", count: 1 },
      { reason: "outsideBrazil", count: 1 },
    ]);
    expect(result.denominator).toBe(3);
    expect(result.unknownCount).toBe(2);
  });
});

describe("casePins", () => {
  it("places only stored coordinates and keeps a case without a point off the pin map", () => {
    const result = casePins([minas, noPin, noUf, abroad]);
    expect(result.pins.map((pin) => pin.slug)).toEqual(["minas", "abroad"]);
    expect(result.pins[0]).toMatchObject({
      latitude: -21.55,
      longitude: -45.43,
    });
    expect(result.excluded).toEqual([{ reason: "missingCoordinates", count: 2 }]);
    expect(result.unknownCount).toBe(2);
  });

  it("keeps a point off the map when the stored coordinate is outside the valid range", () => {
    const badLat = metricsCase({
      slug: "bad-lat",
      coordinates: { latitude: 91, longitude: -45.43 },
    });
    const badLng = metricsCase({
      slug: "bad-lng",
      coordinates: { latitude: -21.55, longitude: 181 },
    });
    const result = casePins([minas, badLat, badLng]);
    expect(result.pins.map((pin) => pin.slug)).toEqual(["minas"]);
    expect(result.excluded).toEqual([{ reason: "missingCoordinates", count: 2 }]);
  });
});

describe("ufMapResult", () => {
  it("keeps choropleth and pin exclusions separate", () => {
    const withPinNoUf = metricsCase({
      slug: "open-sea",
      adminLevel1: null,
      adminLevel2: null,
      ibgeMunicipalityCode: null,
      placeName: null,
      locationPrecision: "UNKNOWN",
    });
    const result = ufMapResult([minas, noUf, abroad, noPin, withPinNoUf]);
    expect(result.total).toBe(5);
    expect(result.denominator + result.unknownCount).toBe(5);
    expect(result.ufExcluded).toEqual([
      { reason: "missingUf", count: 2 },
      { reason: "outsideBrazil", count: 1 },
    ]);
    expect(result.pinExcluded).toEqual([{ reason: "missingCoordinates", count: 2 }]);
    expect(result.pins.map((pin) => pin.slug)).toEqual(["minas", "abroad", "open-sea"]);
    expect(result.unknownCount).toBe(3);
    expect(result.pinUnknownCount).toBe(2);
  });
});

describe("pinsAtCoordinate", () => {
  it("returns every pin stored at the same latitude and longitude", () => {
    const stacked = metricsCase({ slug: "vizinho", title: "Caso vizinho" });
    const elsewhere = metricsCase({
      slug: "longe",
      coordinates: { latitude: -23.55, longitude: -46.63 },
    });
    const pins = casePins([minas, stacked, elsewhere]).pins;
    expect(pinsAtCoordinate(pins, -21.55, -45.43).map((pin) => pin.slug)).toEqual([
      "minas",
      "vizinho",
    ]);
    expect(pins[0]).toMatchObject({ latitude: -21.55, longitude: -45.43 });
    expect(pins[1]).toMatchObject({ latitude: -21.55, longitude: -45.43 });
  });
});

describe("caseWikiHref", () => {
  it("opens the wiki page of the case slug", () => {
    expect(caseWikiHref("caso-varginha")).toBe("/cases/caso-varginha");
  });

  it("encodes a slug before putting it in the path", () => {
    expect(caseWikiHref("caso varginha")).toBe("/cases/caso%20varginha");
    expect(caseWikiHref("caso/varginha")).toBe("/cases/caso%2Fvarginha");
  });
});

describe("colorLevel", () => {
  it("keeps empty states at zero and scales the rest into four steps", () => {
    expect(colorLevel(0, 8)).toBe(0);
    expect(colorLevel(8, 8)).toBe(4);
    expect(colorLevel(1, 8)).toBe(1);
  });
});

describe("br-uf.geojson", () => {
  it("ships the 27 IBGE states with a UF code on every feature", () => {
    const geojson = JSON.parse(
      readFileSync(join(process.cwd(), "public/geo/br-uf.geojson"), "utf8"),
    ) as {
      features: Array<{ properties: { uf: string; ibgeCode: string } }>;
    };
    expect(geojson.features).toHaveLength(27);
    expect(geojson.features.map((feature) => feature.properties.uf).sort()).toEqual(
      [...BRAZIL_UFS].sort(),
    );
  });
});
