import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MetricsPage } from "@/components/metrics-page";
import type { MetricsCaseList } from "@/db/cases";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

let currentLocale: Locale = defaultLocale;
const loadMetricsCases = vi.fn<() => Promise<MetricsCaseList>>();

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
});

describe.each(locales)("MetricsPage in %s", (locale) => {
  beforeEach(() => {
    currentLocale = locale;
  });

  it("shows the coverage count from every case the reader returns", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [{ slug: "one" }, { slug: "two" }] as MetricsCaseList["cases"],
      failures: [],
    });

    render(await MetricsPage());
    const dictionary = getDictionary(locale);

    expect(
      screen.getByRole("heading", { level: 1, name: dictionary.pages.home.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.coverageLabel)).toBeInTheDocument();
    expect(
      screen.getByText(
        dictionary.metrics.coverage.replace("{count}", "2"),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("shows the empty state when the reader returns no cases", async () => {
    loadMetricsCases.mockResolvedValue({ cases: [], failures: [] });

    render(await MetricsPage());
    const copy = getDictionary(locale).metrics;

    expect(screen.getByText(copy.emptyTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.emptyDescription)).toBeInTheDocument();
  });

  it("shows the read error without treating it as an empty archive", async () => {
    loadMetricsCases.mockRejectedValue(new Error("read failed"));

    render(await MetricsPage());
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

    render(await MetricsPage());
    const copy = getDictionary(locale).metrics;

    expect(screen.getByText(copy.failuresTitle)).toBeInTheDocument();
    expect(screen.getByText("1001: occurredMonth")).toBeInTheDocument();
    expect(
      screen.getByText(copy.coverage.replace("{count}", "0")),
    ).toBeInTheDocument();
  });
});
