import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SeasonalSeries } from "@/components/seasonal-series";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { aggregateSeasonality } from "@/metrics/aggregate";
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
    slug: "january",
    datePrecision: "EXACT",
    occurredYear: 1996,
    occurredMonth: 1,
    occurredDay: 20,
  }),
  metricsCase({
    slug: "year-only",
    datePrecision: "YEAR",
    occurredYear: 1954,
    occurredMonth: null,
    occurredDay: null,
  }),
  metricsCase({
    slug: "approx",
    datePrecision: "APPROXIMATE",
    occurredYear: 1977,
    occurredMonth: 10,
    occurredDay: null,
  }),
];

function renderSeries() {
  return renderWithProviders(
    <TooltipProvider>
      <SeasonalSeries
        result={aggregateSeasonality(cases)}
        filters={EMPTY_FILTERS}
        view={EMPTY_VIEW}
      />
    </TooltipProvider>,
    defaultLocale,
  );
}

describe("SeasonalSeries", () => {
  it("shows twelve months, zeros, the exclusion badge, and writes the month into the URL", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderSeries();

    expect(screen.getByText(copy.seasonalityTitle)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.seasonalityExcluded
          .replace("{count}", "2")
          .replace(
            "{reasons}",
            `${copy.seasonalityReasons.yearOnly} 1, ${copy.seasonalityReasons.approximate} 1`,
          ),
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: copy.tableView }));

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.months["1"] })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.months["2"] })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.months["12"] })).toBeInTheDocument();
    expect(screen.getAllByText("0").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: copy.months["1"] }));
    expect(replace).toHaveBeenCalledWith("/?month=1", { scroll: false });
  });
});
