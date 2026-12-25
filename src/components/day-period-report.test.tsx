import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DayPeriodReport } from "@/components/day-period-report";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { aggregateDayPeriod } from "@/metrics/aggregate";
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

afterEach(() => {
  vi.restoreAllMocks();
});

const cases = [
  metricsCase({ slug: "dawn", dayPeriod: "DAWN" }),
  metricsCase({ slug: "night", dayPeriod: "NIGHT" }),
  metricsCase({ slug: "unknown-a", dayPeriod: "UNKNOWN" }),
  metricsCase({ slug: "unknown-b", dayPeriod: "UNKNOWN" }),
  metricsCase({ slug: "unknown-c", dayPeriod: "UNKNOWN" }),
];

function renderReport(records = cases, filters = EMPTY_FILTERS) {
  return renderWithProviders(
    <TooltipProvider>
      <DayPeriodReport
        result={aggregateDayPeriod(records)}
        filters={filters}
        view={EMPTY_VIEW}
      />
    </TooltipProvider>,
    defaultLocale,
  );
}

describe("DayPeriodReport", () => {
  it("shows the coverage note, keeps UNKNOWN out of the bars, and writes period into the URL", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    expect(screen.getByText(copy.periodTitle)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.periodCoverage.replace("{included}", "2").replace("{total}", "5"),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(copy.periodExcludedSummary.replace("{count}", "3")),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: copy.tableView }));

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.periodBarLabel
          .replace("{period}", copy.periods.DAWN)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.periodBarLabel
          .replace("{period}", copy.periods.NIGHT)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: copy.periodBarLabel
          .replace("{period}", copy.periods.UNKNOWN)
          .replace("{count}", "3"),
      }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: copy.periodBarLabel
          .replace("{period}", copy.periods.NIGHT)
          .replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?period=NIGHT", { scroll: false });
  });

  it("exposes the UNKNOWN exclusion reason on the badge and in the table", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    const summary = copy.periodExcludedSummary.replace("{count}", "3");
    const detail = copy.periodExcluded
      .replace("{count}", "3")
      .replace("{reasons}", `${copy.periodReasons.missingPeriod} 3`);
    const badge = screen.getByText(summary);

    expect(badge).toHaveAttribute("aria-label", detail);
    await user.hover(badge);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(detail);

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.getByText(detail)).toBeInTheDocument();
  });
});
