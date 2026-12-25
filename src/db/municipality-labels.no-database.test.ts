// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";

import { loadMunicipalityLabels } from "./municipality-labels";

afterEach(() => vi.unstubAllEnvs());

it("returns an empty municipality label map when DATABASE_URL is not set", async () => {
  vi.stubEnv("DATABASE_URL", "");

  await expect(loadMunicipalityLabels(["4106902", "3170701"])).resolves.toEqual(new Map());
});

it("skips the database when there are no IBGE codes", async () => {
  vi.stubEnv("DATABASE_URL", "");

  await expect(loadMunicipalityLabels([])).resolves.toEqual(new Map());
  await expect(loadMunicipalityLabels(["not-ibge"])).resolves.toEqual(new Map());
});
