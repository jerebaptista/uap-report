// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";

import { loadCaseMarkdown, loadCaseWikiDetail, loadMetricsCases } from "./metrics-cases";

afterEach(() => vi.unstubAllEnvs());

it("returns an empty metrics list when DATABASE_URL is not set", async () => {
  vi.stubEnv("DATABASE_URL", "");

  await expect(loadMetricsCases()).resolves.toEqual({ cases: [], failures: [] });
});

it("returns no Markdown when DATABASE_URL is not set", async () => {
  vi.stubEnv("DATABASE_URL", "");

  await expect(loadCaseMarkdown("year-only-1954")).resolves.toBeNull();
});

it("returns no wiki detail when DATABASE_URL is not set", async () => {
  vi.stubEnv("DATABASE_URL", "");

  await expect(loadCaseWikiDetail("1954")).resolves.toBeNull();
});
