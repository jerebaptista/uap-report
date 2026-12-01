import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  footerNavigationItems,
  isActivePath,
  navigationItems,
} from "@/lib/navigation";

describe("navigation", () => {
  it("exposes the English header routes without a language prefix", () => {
    expect(navigationItems.map((item) => item.href)).toEqual([
      "/",
      "/cases",
      "/people",
      "/analytics",
      "/about",
    ]);
  });

  it("exposes the institutional routes in the footer", () => {
    expect(footerNavigationItems.map((item) => item.href)).toEqual([
      "/about",
      "/privacy",
    ]);
  });

  it("has a page file for every navigation item", () => {
    for (const { href } of [...navigationItems, ...footerNavigationItems]) {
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
