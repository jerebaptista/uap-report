// @vitest-environment node
import { describe, expect, it } from "vitest";

import { fetchIbgeGazetteer, type FetchJson } from "./ibge-source";

const municipalityBase = {
  "regiao-imediata": { "regiao-intermediaria": { UF: { sigla: "SP" } } },
};

const responses: Record<string, unknown> = {
  "/v1/localidades/estados": [{ id: 35, sigla: "SP", nome: "São Paulo" }],
  "/v1/localidades/municipios": [
    { id: 3550308, nome: "São Paulo", ...municipalityBase },
    { id: 3509502, nome: "Campinas", ...municipalityBase },
  ],
  "/v3/malhas/estados/35/metadados": [{ centroide: { latitude: -22.2635, longitude: -48.734 } }],
  "/v3/malhas/municipios/3550308/metadados": [
    { centroide: { latitude: -23.6501, longitude: -46.6481 } },
  ],
};

const fetchJson: FetchJson = async (url) => {
  const key = url.replace("https://servicodados.ibge.gov.br/api", "");
  if (!(key in responses)) throw new Error(`HTTP 500 for ${url}`);
  return responses[key];
};

describe("fetchIbgeGazetteer", () => {
  it("maps IBGE responses and reports municipalities without an official centroid", async () => {
    const result = await fetchIbgeGazetteer(fetchJson, 2);
    expect(result.states).toEqual([
      {
        ibgeCode: "35",
        abbreviation: "SP",
        name: "São Paulo",
        nameNormalized: "sao paulo",
        latitude: -22.2635,
        longitude: -48.734,
      },
    ]);
    expect(result.municipalities).toEqual([
      {
        ibgeCode: "3550308",
        name: "São Paulo",
        nameNormalized: "sao paulo",
        uf: "SP",
        latitude: -23.6501,
        longitude: -46.6481,
      },
    ]);
    expect(result.skipped).toEqual([
      expect.objectContaining({ ibgeCode: "3509502", name: "Campinas" }),
    ]);
  });
});
