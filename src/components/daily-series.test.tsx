import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DailySeries } from "@/components/daily-series";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { aggregateDailyDistribution } from "@/metrics/aggregate";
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
    slug: "leap",
    datePrecision: "EXACT",
    occurredYear: 2020,
    occurredMonth: 2,
    occurredDay: 29,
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
    slug: "month-only",
    datePrecision: "MONTH",
    occurredYear: 1960,
    occurredMonth: 6,
    occurredDay: null,
  }),
  metricsCase({
    slug: "decade-only",
    datePrecision: "DECADE",
    occurredYear: 1980,
    occurredMonth: null,
    occurredDay: null,
  }),
  metricsCase({
    slug: "missing-day",
    datePrecision: "EXACT",
    occurredYear: 1966,
    occurredMonth: 3,
    occurredDay: null,
  }),
];

function renderSeries(
  records = cases,
  locale: Locale = defaultLocale,
  filters = EMPTY_FILTERS,
) {
  return renderWithProviders(
    <TooltipProvider>
      <DailySeries
        result={aggregateDailyDistribution(records)}
        filters={filters}
        view={EMPTY_VIEW}
      />
    </TooltipProvider>,
    locale,
  );
}

function excludedDetail(
  copy: ReturnType<typeof getDictionary>["metrics"],
  count: string,
  reasons: string,
) {
  return copy.dailyExcluded.replace("{count}", count).replace("{reasons}", reasons);
}

function dayName(
  copy: ReturnType<typeof getDictionary>["metrics"],
  day: string,
  month: keyof typeof copy.months,
) {
  return copy.dailyDayLabel.replace("{day}", day).replace("{month}", copy.months[month]);
}

describe("DailySeries", () => {
  it("lists only days with cases, reports zero days, and writes md into the URL", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderSeries();

    expect(screen.getByText(copy.dailyTitle)).toBeInTheDocument();
    expect(
      screen.getByText(copy.dailyExcludedSummary.replace("{count}", "2")),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: copy.tableView }));

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: dayName(copy, "20", "1") })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: dayName(copy, "29", "2") })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: dayName(copy, "1", "1") }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(copy.dailyZeroDays.replace("{count}", "364"))).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: dayName(copy, "20", "1") }));
    expect(replace).toHaveBeenCalledWith("/?md=01-20", { scroll: false });
  });

  it("keeps the compact exclusion badge and exposes every reason in the tooltip and table", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderSeries(allExclusionCases);

    const summary = copy.dailyExcludedSummary.replace("{count}", "5");
    const detail = excludedDetail(
      copy,
      "5",
      [
        `${copy.dailyReasons.yearOnly} 1`,
        `${copy.dailyReasons.approximate} 1`,
        `${copy.dailyReasons.monthOnly} 1`,
        `${copy.dailyReasons.decadeOnly} 1`,
        `${copy.dailyReasons.missingDay} 1`,
      ].join(", "),
    );
    const badge = screen.getByText(summary);

    expect(badge).toHaveAttribute("aria-label", detail);

    await user.hover(badge);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(detail);

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.getByText(detail)).toBeInTheDocument();
  });

  it("does not write md when the selected day has no cases", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderSeries(
      [
        metricsCase({
          slug: "year-only",
          datePrecision: "YEAR",
          occurredYear: 1954,
          occurredMonth: null,
          occurredDay: null,
        }),
      ],
    );

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.getByText(copy.dailyEmpty)).toBeInTheDocument();
    expect(screen.getByText(copy.dailyZeroDays.replace("{count}", "366"))).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("clears md when the selected day is chosen again", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderSeries(cases, defaultLocale, { ...EMPTY_FILTERS, md: ["01-20"] });

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    await user.click(screen.getByRole("button", { name: dayName(copy, "20", "1") }));
    expect(replace).toHaveBeenCalledWith("/", { scroll: false });
  });

  it.each(locales)("labels the daily chart in %s", (locale) => {
    const copy = getDictionary(locale).metrics;
    renderSeries(cases, locale);

    expect(screen.getByText(copy.dailyTitle)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.dailyCoverage.replace("{included}", "2").replace("{total}", "4"),
      ),
    ).toBeInTheDocument();
  });
});
