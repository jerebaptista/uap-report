import { existsSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getPageMetadata, pagePaths, type PageKey } from "@/lib/page-metadata";

let currentLocale: Locale = defaultLocale;

vi.mock("@/i18n/server", () => ({
  getRequestDictionary: async () => ({
    locale: currentLocale,
    dictionary: getDictionary(currentLocale),
  }),
}));

beforeEach(() => {
  currentLocale = defaultLocale;
});

const pageKeys = Object.keys(pagePaths) as PageKey[];

describe("getPageMetadata", () => {
  it.each(pageKeys)("has a route file for %s", (key) => {
    const file = path.join(process.cwd(), "src/app", pagePaths[key], "page.tsx");
    expect(existsSync(file)).toBe(true);
  });

  it.each(locales)("translates title and description in %s", async (locale) => {
    currentLocale = locale;
    const page = getDictionary(locale).pages.about;
    const metadata = await getPageMetadata("about");

    expect(metadata.title).toBe(page.title);
    expect(metadata.description).toBe(page.description);
    expect(metadata.openGraph).toMatchObject({
      title: `${page.title} | UAP Report`,
      locale: locale.replace("-", "_"),
    });
  });

  it("uses a canonical path with no language prefix", async () => {
    const metadata = await getPageMetadata("privacy");
    expect(metadata.alternates?.canonical).toBe("/privacy");
    expect(metadata.openGraph).toMatchObject({ url: "/privacy" });
  });

  it("lists the other locale as an alternate", async () => {
    const metadata = await getPageMetadata("home");
    expect(metadata.openGraph).toMatchObject({
      locale: "pt_BR",
      alternateLocale: ["pt_PT"],
    });
  });
});
