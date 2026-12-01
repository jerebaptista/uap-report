import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import HomePage from "@/app/page";
import { SectionPage } from "@/components/section-page";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import type { PageKey } from "@/lib/page-metadata";

let currentLocale: Locale = defaultLocale;

vi.mock("@/i18n/server", () => ({
  getRequestDictionary: async () => ({
    locale: currentLocale,
    dictionary: getDictionary(currentLocale),
  }),
}));

const sectionKeys: PageKey[] = [
  "cases",
  "people",
  "analytics",
  "about",
  "privacy",
];

beforeEach(() => {
  currentLocale = defaultLocale;
});

describe.each(locales)("route shells in %s", (locale) => {
  beforeEach(() => {
    currentLocale = locale;
  });

  it("renders the home map shell with translated copy", async () => {
    render(await HomePage());
    const page = getDictionary(locale).pages.home;

    expect(
      screen.getByRole("heading", { level: 1, name: page.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(page.description)).toBeInTheDocument();
    expect(screen.getByText(page.mapPlaceholder)).toBeInTheDocument();
  });

  it.each(sectionKeys)("renders the %s shell with translated copy", async (key) => {
    render(await SectionPage({ pageKey: key }));
    const dictionary = getDictionary(locale);
    const page = dictionary.pages[key];

    expect(
      screen.getByRole("heading", { level: 1, name: page.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(page.description)).toBeInTheDocument();
    expect(screen.getByText(dictionary.common.comingSoon)).toBeInTheDocument();
  });
});
