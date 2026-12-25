// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";

import { loadMetricsChildren } from "./metrics-children";

afterEach(() => vi.unstubAllEnvs());

it("returns an empty children list when DATABASE_URL is not set", async () => {
  vi.stubEnv("DATABASE_URL", "");

  await expect(loadMetricsChildren()).resolves.toEqual([]);
});
