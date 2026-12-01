import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { isActivePath, navigationItems } from "@/lib/navigation";

describe("navigation", () => {
  it("exposes the six English routes without a language prefix", () => {
    expect(navigationItems.map((item) => item.href)).toEqual([
      "/",
      "/cases",
      "/people",
      "/analytics",
      "/about",
      "/privacy",
    ]);
  });

  it("has a page file for every navigation item", () => {
    for (const { href } of navigationItems) {
      const file = path.join(process.cwd(), "src/app", href, "page.tsx");
      expect(existsSync(file), `missing ${file}`).toBe(true);
    }
  });

  it("matches active paths exactly or by segment", () => {
    expect(isActivePath("/", "/")).toBe(true);
    expect(isActivePath("/cases", "/")).toBe(false);
    expect(isActivePath("/cases", "/cases")).toBe(true);
    expect(isActivePath("/cases/some-case", "/cases")).toBe(true);
    expect(isActivePath("/casesx", "/cases")).toBe(false);
  });
});
