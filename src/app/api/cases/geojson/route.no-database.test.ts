// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";

import { GET } from "./route";

afterEach(() => vi.unstubAllEnvs());

it("answers 200 with an empty feature collection when DATABASE_URL is not set", async () => {
  vi.stubEnv("DATABASE_URL", "");

  const response = await GET();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ type: "FeatureCollection", features: [] });
});
