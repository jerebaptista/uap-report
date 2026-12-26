import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SiteHeader } from "@/components/site-header";
import { locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { translate } from "@/i18n/translate";
import { navigationItems } from "@/lib/navigation";
import { renderWithProviders } from "@/test-utils";

const refresh = vi.fn();
let pathname = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ refresh }),
}));

beforeEach(() => {
  pathname = "/";
  refresh.mockClear();
  document.cookie = "locale=; path=/; max-age=0";
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
});

describe("SiteHeader", () => {
  it.each(locales)("renders every translated nav link in %s", (locale) => {
    renderWithProviders(<SiteHeader />, locale);
    const dictionary = getDictionary(locale);
    const nav = screen.getByRole("navigation", {
      name: dictionary.navigation.label,
    });

    for (const item of navigationItems) {
      const link = within(nav).getByRole("link", {
        name: translate(dictionary, item.labelKey),
      });
      expect(link).toHaveAttribute("href", item.href);
    }
  });

  it("marks the current route as the active page", () => {
    pathname = "/cases";
    renderWithProviders(<SiteHeader />, "pt-BR");

    expect(screen.getByRole("link", { name: "Casos" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Métricas" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("exposes the theme toggle with a translated label", () => {
    renderWithProviders(<SiteHeader />, "pt-PT");

    expect(
      screen.getByRole("button", {
        name: getDictionary("pt-PT").theme.toggle,
      }),
    ).toBeInTheDocument();
  });

  it("stores the chosen locale in a cookie and refreshes the route", async () => {
    const user = userEvent.setup();
    renderWithProviders(<SiteHeader />, "pt-BR");

    await user.click(screen.getByRole("button", { name: "Idioma" }));
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Português (Portugal)" }),
    );

    expect(document.cookie).toContain("locale=pt-PT");
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
