import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AnalyticsPage from "@/app/analytics/page";
import HomePage from "@/app/page";
import { InstitutionalPage } from "@/components/institutional-page";
import { SectionPage } from "@/components/section-page";
import { metricsCase } from "@/metrics/test-fixture";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import type { PageKey } from "@/lib/page-metadata";
import { renderWithProviders } from "@/test-utils";

let currentLocale: Locale = defaultLocale;

vi.mock("@/db/map-points", () => ({ loadMapPoints: async () => [] }));
vi.mock("@/db/metrics-cases", () => ({
  loadMetricsCases: async () => ({
    cases: [metricsCase({ slug: "minas", adminLevel1: "MG" })],
    failures: [],
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: () => undefined }),
}));
vi.mock("maplibre-gl", () => ({
  Map: class {
    on() {}
    addControl() {}
    remove() {}
  },
  NavigationControl: class {},
}));

vi.mock("@/i18n/server", () => ({
  getRequestDictionary: async () => ({
    locale: currentLocale,
    dictionary: getDictionary(currentLocale),
  }),
}));

const sectionKeys: PageKey[] = ["cases", "people"];
const institutionalKeys = ["about", "privacy"] as const;

beforeEach(() => {
  currentLocale = defaultLocale;
});

afterEach(() => vi.unstubAllEnvs());

describe.each(locales)("route shells in %s", (locale) => {
  beforeEach(() => {
    currentLocale = locale;
  });

  it("renders the home map with its empty state when there are no cases", async () => {
    renderWithProviders(await HomePage(), locale);
    const page = getDictionary(locale).pages.home;

    expect(
      screen.getByRole("heading", { level: 1, name: page.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(page.description)).toBeInTheDocument();
    const { map } = getDictionary(locale);
    expect(screen.getByRole("region", { name: map.label })).toBeInTheDocument();
    expect(screen.getByText(map.empty.title)).toBeInTheDocument();
  });

  it("renders the analytics filters from the URL and keeps the view mode", async () => {
    renderWithProviders(
      await AnalyticsPage({
        searchParams: Promise.resolve({ uf: "MG", series: "decade" }),
      }),
      locale,
    );
    const dictionary = getDictionary(locale);
    expect(
      screen.getByRole("heading", { level: 1, name: dictionary.pages.analytics.title }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: dictionary.metrics.chip
          .replace("{label}", dictionary.metrics.dimensions.uf)
          .replace("{value}", "MG"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: `${dictionary.metrics.seriesLabel}: ${dictionary.metrics.series.decade}`,
        pressed: true,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText(dictionary.common.comingSoon)).not.toBeInTheDocument();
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

  it.each(institutionalKeys)(
    "renders the %s page with every translated section",
    async (key) => {
      render(await InstitutionalPage({ pageKey: key }));
      const dictionary = getDictionary(locale);
      const page = dictionary.pages[key];

      expect(
        screen.getByRole("heading", { level: 1, name: page.title }),
      ).toBeInTheDocument();
      for (const section of Object.values(page.sections)) {
        expect(
          screen.getByRole("heading", { level: 2, name: section.title }),
        ).toBeInTheDocument();
        expect(screen.getByText(section.body)).toBeInTheDocument();
      }
      expect(
        screen.getByRole("heading", {
          level: 2,
          name: dictionary.institutional.contact.title,
        }),
      ).toBeInTheDocument();
      expect(
        screen.queryByText(dictionary.common.comingSoon),
      ).not.toBeInTheDocument();
    },
  );

  it("shows the contact email only when it is configured", async () => {
    const { container, unmount } = render(
      await InstitutionalPage({ pageKey: "privacy" }),
    );
    const contact = getDictionary(locale).institutional.contact;
    expect(screen.getByText(contact.unavailable)).toBeInTheDocument();
    expect(container.querySelector("a[href^='mailto:']")).toBeNull();
    unmount();

    vi.stubEnv("CONTACT_EMAIL", "contact@example.org");
    render(await InstitutionalPage({ pageKey: "privacy" }));
    expect(
      screen.getByRole("link", { name: "contact@example.org" }),
    ).toHaveAttribute("href", "mailto:contact@example.org");
    expect(screen.queryByText(contact.unavailable)).not.toBeInTheDocument();
  });
});
