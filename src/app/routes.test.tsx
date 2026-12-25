import { Suspense } from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AnalyticsPage from "@/app/analytics/page";
import HomePage from "@/app/page";
import CasesPage from "@/app/cases/page";
import { InstitutionalPage } from "@/components/institutional-page";
import { MetricsLoading } from "@/components/metrics-loading";
import { MetricsPage } from "@/components/metrics-page";
import { SectionPage } from "@/components/section-page";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import type { PageKey } from "@/lib/page-metadata";
import { renderWithProviders } from "@/test-utils";

let currentLocale: Locale = defaultLocale;
const loadMetricsCases = vi.fn();
const loadWikiList = vi.fn();
const replace = vi.fn();
const redirect = vi.fn();

vi.mock("@/db/metrics-cases", () => ({
  loadMetricsCases: () => loadMetricsCases(),
}));

vi.mock("@/db/metrics-children", () => ({
  loadMetricsChildren: async () => [],
}));

vi.mock("@/db/wiki-cases", () => ({
  loadWikiList: () => loadWikiList(),
}));

vi.mock("@/i18n/server", () => ({
  getRequestDictionary: async () => ({
    locale: currentLocale,
    dictionary: getDictionary(currentLocale),
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  redirect: (...args: unknown[]) => redirect(...args),
}));

const sectionKeys: PageKey[] = ["people"];
const institutionalKeys = ["about", "privacy"] as const;

beforeEach(() => {
  currentLocale = defaultLocale;
  loadMetricsCases.mockReset();
  loadMetricsCases.mockResolvedValue({ cases: [], failures: [] });
  loadWikiList.mockReset();
  loadWikiList.mockResolvedValue({
    cases: [],
    failures: [],
    tags: { tags: [], tagsBySlug: {} },
    articleSlugs: [],
  });
  replace.mockReset();
  redirect.mockReset();
});

afterEach(() => vi.unstubAllEnvs());

describe.each(locales)("route shells in %s", (locale) => {
  beforeEach(() => {
    currentLocale = locale;
  });

  it("renders the metrics landing page with its empty state", async () => {
    const home = HomePage();
    expect(home.type).toBe(Suspense);
    expect(home.props.fallback.type).toBe(MetricsLoading);

    renderWithProviders(
      <TooltipProvider>{await MetricsPage()}</TooltipProvider>,
      locale,
    );
    const dictionary = getDictionary(locale);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: dictionary.pages.home.title,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(dictionary.pages.home.description)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.emptyTitle)).toBeInTheDocument();
  });

  it("renders the case list with translated copy", async () => {
    renderWithProviders(await CasesPage(), locale);
    const dictionary = getDictionary(locale);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: dictionary.pages.cases.title,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(dictionary.pages.cases.description)).toBeInTheDocument();
    expect(screen.getByText(dictionary.wiki.emptyTitle)).toBeInTheDocument();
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

describe("analytics redirect", () => {
  it("redirects /analytics to /", async () => {
    await AnalyticsPage({ searchParams: Promise.resolve({}) });

    expect(redirect).toHaveBeenCalledWith("/");
  });
});
