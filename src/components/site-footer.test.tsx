import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SiteFooter } from "@/components/site-footer";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

let currentLocale: Locale = defaultLocale;

vi.mock("@/i18n/server", () => ({
  getRequestDictionary: async () => ({
    locale: currentLocale,
    dictionary: getDictionary(currentLocale),
  }),
}));

describe.each(locales)("SiteFooter in %s", (locale) => {
  it("links to the institutional pages with translated labels", async () => {
    currentLocale = locale;
    const dictionary = getDictionary(locale);
    render(await SiteFooter());

    const nav = screen.getByRole("navigation", {
      name: dictionary.navigation.footerLabel,
    });
    expect(
      within(nav).getByRole("link", { name: dictionary.navigation.about }),
    ).toHaveAttribute("href", "/about");
    expect(
      within(nav).getByRole("link", { name: dictionary.navigation.privacy }),
    ).toHaveAttribute("href", "/privacy");
    expect(screen.getByText(dictionary.footer.note)).toBeInTheDocument();
  });
});
