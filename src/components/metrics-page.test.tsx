import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MetricsPage } from "@/components/metrics-page";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { MetricsCaseList } from "@/db/cases";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { metricsCase } from "@/metrics/test-fixture";
import { renderWithProviders } from "@/test-utils";

let currentLocale: Locale = defaultLocale;
const loadMetricsCases = vi.fn<() => Promise<MetricsCaseList>>();
const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

vi.mock("@/db/metrics-cases", () => ({
  loadMetricsCases: () => loadMetricsCases(),
}));

vi.mock("@/i18n/server", () => ({
  getRequestDictionary: async () => ({
    locale: currentLocale,
    dictionary: getDictionary(currentLocale),
  }),
}));

beforeEach(() => {
  currentLocale = defaultLocale;
  loadMetricsCases.mockReset();
  replace.mockReset();
});

async function renderMetricsPage(
  searchParams: { [key: string]: string | string[] | undefined } = {},
) {
  renderWithProviders(
    <TooltipProvider>{await MetricsPage({ searchParams })}</TooltipProvider>,
    currentLocale,
  );
}

describe.each(locales)("MetricsPage in %s", (locale) => {
  beforeEach(() => {
    currentLocale = locale;
  });

  it("shows the coverage count from every case the reader returns", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({ slug: "one", occurredYear: 1954 }),
        metricsCase({ slug: "two", occurredYear: 1957 }),
      ],
      failures: [],
    });

    await renderMetricsPage();
    const dictionary = getDictionary(locale);

    expect(
      screen.getByRole("heading", { level: 1, name: dictionary.pages.home.title }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: dictionary.metrics.gridLabel }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(dictionary.metrics.coverageLabel).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(dictionary.metrics.coverage.replace("{count}", "2"))
        .length,
    ).toBeGreaterThan(0);
    expect(screen.getByText(dictionary.metrics.historyTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.seasonalityTitle)).toBeInTheDocument();
  });

  it("shows the year series and the missing-year badge from the URL grain", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({ slug: "one", occurredYear: 1954 }),
        {
          ...metricsCase({ slug: "two", occurredYear: 1957 }),
          occurredYear: Number.NaN,
        },
      ],
      failures: [],
    });

    await renderMetricsPage({ series: "year" });
    const copy = getDictionary(locale).metrics;

    expect(screen.getByText(copy.historyTitle)).toBeInTheDocument();
    expect(
      screen.getByText(copy.historyExcluded.replace("{count}", "1")),
    ).toBeInTheDocument();
  });

  it("keeps every month on the seasonality chart when month is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "january",
          occurredYear: 1996,
          occurredMonth: 1,
        }),
        metricsCase({
          slug: "june",
          datePrecision: "MONTH",
          occurredYear: 1960,
          occurredMonth: 6,
          occurredDay: null,
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({ month: "1" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();

    expect(screen.getByText(copy.seasonalityTitle)).toBeInTheDocument();
    const tableToggles = screen.getAllByRole("radio", { name: copy.tableView });
    await user.click(tableToggles[tableToggles.length - 1]);
    expect(screen.getByRole("button", { name: copy.months["1"] })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.months["6"] })).toBeInTheDocument();
  });

  it("shows the empty state when the reader returns no cases", async () => {
    loadMetricsCases.mockResolvedValue({ cases: [], failures: [] });

    await renderMetricsPage();
    const copy = getDictionary(locale).metrics;

    expect(screen.getByText(copy.emptyTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.emptyDescription)).toBeInTheDocument();
  });

  it("shows the read error without treating it as an empty archive", async () => {
    loadMetricsCases.mockRejectedValue(new Error("read failed"));

    await renderMetricsPage();
    const copy = getDictionary(locale).metrics;

    expect(screen.getByText(copy.errorTitle)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: copy.retry })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.queryByText(copy.emptyTitle)).not.toBeInTheDocument();
  });

  it("lists validation failures with case code and field", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [],
      failures: [
        { caseCode: "1001", field: "occurredMonth", message: "required" },
      ],
    });

    await renderMetricsPage();
    const copy = getDictionary(locale).metrics;

    expect(
      screen.getByText(copy.excluded.replace("{count}", "1")),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(copy.coverage.replace("{count}", "0")).length,
    ).toBeGreaterThan(0);
  });
});
