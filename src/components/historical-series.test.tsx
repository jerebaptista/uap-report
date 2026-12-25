import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HistoricalSeries } from "@/components/historical-series";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { aggregateByYearOrDecade } from "@/metrics/aggregate";
import { metricsCase } from "@/metrics/test-fixture";
import { EMPTY_FILTERS, EMPTY_VIEW } from "@/metrics/url";
import { renderWithProviders } from "@/test-utils";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

beforeEach(() => {
  replace.mockReset();
});

const cases = [
  metricsCase({
    slug: "year-only",
    datePrecision: "YEAR",
    occurredYear: 1954,
    occurredMonth: null,
    occurredDay: null,
  }),
  metricsCase({
    slug: "later",
    occurredYear: 1957,
  }),
];

function renderSeries(
  grain: "year" | "decade" = "year",
  series: "year" | "decade" | "month" | "day" = grain,
) {
  const result = aggregateByYearOrDecade(cases, grain);
  return renderWithProviders(
    <TooltipProvider>
      <HistoricalSeries
        grain={grain}
        result={result}
        filters={EMPTY_FILTERS}
        view={{ ...EMPTY_VIEW, series }}
      />
    </TooltipProvider>,
    defaultLocale,
  );
}

describe("HistoricalSeries", () => {
  it("shows a continuous table with zeros in the year gaps and writes the year into the URL", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderSeries("year");

    await user.click(screen.getByRole("radio", { name: copy.tableView }));

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1955" })).toBeInTheDocument();
    expect(screen.getAllByText("0").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "1954" }));
    expect(replace).toHaveBeenCalledWith("/?year=1954", { scroll: false });
  });

  it("writes the decade into the URL from the decade table", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderSeries("decade");

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    await user.click(screen.getByRole("button", { name: "1950" }));
    expect(replace).toHaveBeenCalledWith("/?decade=1950&series=decade", {
      scroll: false,
    });
  });

  it("returns a month series URL to the year view when Ano is chosen", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderSeries("year", "month");

    expect(
      screen.getByRole("radio", { name: copy.series.year }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("radio", { name: copy.series.decade }),
    ).not.toBeChecked();

    await user.click(screen.getByRole("radio", { name: copy.series.year }));
    expect(replace).toHaveBeenCalledWith("/", { scroll: false });

    replace.mockReset();
    await user.click(screen.getByRole("radio", { name: copy.series.decade }));
    expect(replace).toHaveBeenCalledWith("/?series=decade", { scroll: false });
  });
});
