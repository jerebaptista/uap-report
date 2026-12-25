import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MetricsLoading } from "@/components/metrics-loading";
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
const refresh = vi.fn();

vi.mock("@/db/metrics-cases", () => ({
  loadMetricsCases: () => loadMetricsCases(),
}));

vi.mock("@/i18n/server", () => ({
  getRequestDictionary: async () => ({
    locale: currentLocale,
    dictionary: getDictionary(currentLocale),
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh }),
}));

beforeEach(() => {
  currentLocale = defaultLocale;
  loadMetricsCases.mockReset();
  replace.mockReset();
  refresh.mockReset();
});

async function renderMetricsPage(
  searchParams: { [key: string]: string | string[] | undefined } = {},
) {
  renderWithProviders(
    <TooltipProvider>{await MetricsPage({ searchParams })}</TooltipProvider>,
    currentLocale,
  );
}

describe("MetricsLoading", () => {
  it("renders the metrics loading skeleton", () => {
    const { container } = render(<MetricsLoading />);

    expect(container.querySelector("[aria-busy='true']")).toBeInTheDocument();
    expect(
      container.querySelectorAll("[data-slot='skeleton']").length,
    ).toBeGreaterThan(0);
  });
});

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
    expect(screen.getByText(dictionary.metrics.matrixTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.dailyTitle)).toBeInTheDocument();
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
    const seasonalityCard = screen
      .getByText(copy.seasonalityTitle)
      .closest("[data-slot='card']");
    expect(seasonalityCard).not.toBeNull();
    await user.click(
      seasonalityCard!.querySelector(
        `[aria-label='${copy.tableView}']`,
      ) as HTMLElement,
    );
    expect(screen.getByRole("button", { name: copy.months["1"] })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.months["6"] })).toBeInTheDocument();
  });

  it("keeps every year-month cell when ym is already in the URL", async () => {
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

    await renderMetricsPage({ ym: "1996-01" });
    const copy = getDictionary(locale).metrics;

    expect(screen.getByText(copy.matrixTitle)).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.matrixCell
          .replace("{month}", copy.months["1"])
          .replace("{year}", "1996")
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.matrixCell
          .replace("{month}", copy.months["6"])
          .replace("{year}", "1960")
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
  });

  it("keeps every occupied day on the daily chart when md is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "january",
          occurredYear: 1996,
          occurredMonth: 1,
          occurredDay: 20,
        }),
        metricsCase({
          slug: "june",
          occurredYear: 1960,
          occurredMonth: 6,
          occurredDay: 12,
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({ md: "01-20" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();

    expect(screen.getByText(copy.dailyTitle)).toBeInTheDocument();
    const dailyCard = screen.getByText(copy.dailyTitle).closest("[data-slot='card']");
    expect(dailyCard).not.toBeNull();
    await user.click(
      dailyCard!.querySelector(`[aria-label='${copy.tableView}']`) as HTMLElement,
    );
    expect(
      screen.getByRole("button", {
        name: copy.dailyDayLabel
          .replace("{day}", "20")
          .replace("{month}", copy.months["1"]),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.dailyDayLabel
          .replace("{day}", "12")
          .replace("{month}", copy.months["6"]),
      }),
    ).toBeInTheDocument();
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
    expect(screen.getByRole("button", { name: copy.retry })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: copy.retry })).not.toBeInTheDocument();
    expect(screen.queryByText(copy.emptyTitle)).not.toBeInTheDocument();
  });

  it("refreshes the route when retry is clicked after a read error", async () => {
    const user = userEvent.setup();
    loadMetricsCases.mockRejectedValue(new Error("read failed"));

    await renderMetricsPage();
    const copy = getDictionary(locale).metrics;

    await user.click(screen.getByRole("button", { name: copy.retry }));

    expect(refresh).toHaveBeenCalledTimes(1);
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

  it("counts uncoded failures separately and coded failures once", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [],
      failures: [
        { caseCode: null, field: "occurredMonth", message: "required" },
        { caseCode: null, field: "occurredMonth", message: "required" },
        { caseCode: "", field: "slug", message: "required" },
        { caseCode: "1001", field: "occurredMonth", message: "required" },
        { caseCode: "1001", field: "slug", message: "required" },
      ],
    });

    await renderMetricsPage();
    const copy = getDictionary(locale).metrics;

    expect(
      screen.getByText(copy.excluded.replace("{count}", "4")),
    ).toBeInTheDocument();
  });
});
