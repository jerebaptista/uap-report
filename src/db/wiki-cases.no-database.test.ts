// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";

import { loadWikiCasePage, loadWikiList } from "./wiki-cases";

afterEach(() => vi.unstubAllEnvs());

it("returns an empty wiki list when DATABASE_URL is not set", async () => {
  vi.stubEnv("DATABASE_URL", "");
  await expect(loadWikiList()).resolves.toEqual({
    cases: [],
    failures: [],
    tags: { tags: [], tagsBySlug: {} },
    articleSlugs: [],
  });
});

it("returns no case page when DATABASE_URL is not set", async () => {
  vi.stubEnv("DATABASE_URL", "");
  await expect(loadWikiCasePage("caso-itupeva")).resolves.toBeNull();
});
