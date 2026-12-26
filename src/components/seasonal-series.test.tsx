import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

afterEach(() => {
  vi.restoreAllMocks();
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

const allExclusionCases = [
  ...cases,
  metricsCase({
    slug: "decade-only",
    datePrecision: "DECADE",
    occurredYear: 1980,
    occurredMonth: null,
    occurredDay: null,
  }),
  metricsCase({
    slug: "missing-month",
    datePrecision: "EXACT",
    occurredYear: 1966,
    occurredMonth: null,
    occurredDay: null,
  }),
];

function renderSeries(records = cases) {
  return renderWithProviders(
    <TooltipProvider>
      <SeasonalSeries
        result={aggregateSeasonality(records)}
        filters={EMPTY_FILTERS}
        view={EMPTY_VIEW}
      />
    </TooltipProvider>,
    defaultLocale,
  );
}

function excludedDetail(
  copy: ReturnType<typeof getDictionary>["metrics"],
  count: string,
  reasons: string,
) {
  return copy.seasonalityExcluded
    .replace("{count}", count)
    .replace("{reasons}", reasons);
}

function mockChartSize() {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    width: 640,
    height: 320,
    top: 0,
    left: 0,
    bottom: 320,
    right: 640,
    x: 0,
    y: 0,
    toJSON() {
      return {};
    },
  });
}

describe("SeasonalSeries", () => {
  it("shows twelve months, zeros, the exclusion badge, and writes the month into the URL", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderSeries();

    expect(screen.getByText(copy.seasonalityTitle)).toBeInTheDocument();
    expect(
      screen.getByText(copy.seasonalityExcludedSummary.replace("{count}", "2")),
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

  it("keeps the compact exclusion badge and exposes every reason in the tooltip and table", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderSeries(allExclusionCases);

    const summary = copy.seasonalityExcludedSummary.replace("{count}", "4");
    const detail = excludedDetail(
      copy,
      "4",
      [
        `${copy.seasonalityReasons.yearOnly} 1`,
        `${copy.seasonalityReasons.approximate} 1`,
        `${copy.seasonalityReasons.decadeOnly} 1`,
        `${copy.seasonalityReasons.missingMonth} 1`,
      ].join(", "),
    );
    const badge = screen.getByText(summary);

    expect(badge).toHaveClass("whitespace-normal", "max-w-full", "h-auto");
    expect(badge).toHaveAttribute("aria-label", detail);
    expect(screen.queryByText(detail)).not.toBeInTheDocument();

    await user.hover(badge);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(detail);

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.getByText(detail)).toBeInTheDocument();
  });

  it("shows the month name in the bar tooltip", async () => {
    mockChartSize();
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    const { container } = renderSeries();
    const surface = container.querySelector(".recharts-surface");

    expect(surface).not.toBeNull();
    (surface as SVGElement).focus();
    await user.keyboard("{ArrowRight}");

    const tooltip = container.querySelector(".recharts-tooltip-wrapper");
    const monthNames = Object.values(copy.months);

    expect(tooltip).not.toBeNull();
    expect(
      monthNames.some((name) => tooltip?.textContent?.includes(name)),
    ).toBe(true);
    expect(tooltip?.textContent).not.toMatch(/\b(?:0[1-9]|1[0-2])\b/);
  });
});
