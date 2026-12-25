import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { YearMonthMatrix } from "@/components/year-month-matrix";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { yearMonthMatrix } from "@/metrics/aggregate";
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
    slug: "june",
    datePrecision: "MONTH",
    occurredYear: 1960,
    occurredMonth: 6,
    occurredDay: null,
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
  {
    ...metricsCase({ slug: "no-year", caseCode: "0000" }),
    occurredYear: Number.NaN,
  },
];

function renderMatrix(
  records = cases,
  locale: Locale = defaultLocale,
  filters = EMPTY_FILTERS,
) {
  return renderWithProviders(
    <TooltipProvider>
      <YearMonthMatrix
        result={yearMonthMatrix(records)}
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
  return copy.matrixExcluded
    .replace("{count}", count)
    .replace("{reasons}", reasons);
}

describe("YearMonthMatrix", () => {
  it("shows twelve month columns, exclusion reasons, and writes ym into the URL", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderMatrix();

    expect(screen.getByText(copy.matrixTitle)).toBeInTheDocument();
    expect(
      screen.getByText(copy.matrixExcludedSummary.replace("{count}", "3")),
    ).toBeInTheDocument();

    const grid = screen.getByRole("grid", { name: copy.matrixGridLabel });
    expect(grid.querySelectorAll("[role='columnheader']")).toHaveLength(13);
    expect(screen.getByText("1960")).toBeInTheDocument();
    expect(screen.getByText("1996")).toBeInTheDocument();
    expect(screen.getByText("1977")).toBeInTheDocument();

    const january = screen.getByRole("button", {
      name: copy.matrixCell
        .replace("{month}", copy.months["1"])
        .replace("{year}", "1996")
        .replace("{count}", "1"),
    });
    await user.click(january);
    expect(replace).toHaveBeenCalledWith("/?ym=1996-01", { scroll: false });
  });

  it("keeps the compact exclusion badge and exposes every reason in the tooltip and table", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderMatrix();

    const summary = copy.matrixExcludedSummary.replace("{count}", "3");
    const detail = excludedDetail(
      copy,
      "3",
      [
        `${copy.matrixReasons.missingMonth} 1`,
        `${copy.matrixReasons.approximate} 1`,
        `${copy.matrixReasons.missingYear} 1`,
      ].join(", "),
    );
    const badge = screen.getByText(summary);

    expect(badge).toHaveAttribute("aria-label", detail);

    await user.hover(badge);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(detail);

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.getByText(detail)).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("moves between cells with the keyboard and writes ym on Enter", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderMatrix();

    const first = screen.getByRole("button", {
      name: copy.matrixCell
        .replace("{month}", copy.months["1"])
        .replace("{year}", "1960")
        .replace("{count}", "0"),
    });
    first.focus();
    await user.keyboard("{ArrowRight}");
    expect(
      screen.getByRole("button", {
        name: copy.matrixCell
          .replace("{month}", copy.months["2"])
          .replace("{year}", "1960")
          .replace("{count}", "0"),
      }),
    ).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(
      screen.getByRole("button", {
        name: copy.matrixCell
          .replace("{month}", copy.months["2"])
          .replace("{year}", "1961")
          .replace("{count}", "0"),
      }),
    ).toHaveFocus();

    const june = screen.getByRole("button", {
      name: copy.matrixCell
        .replace("{month}", copy.months["6"])
        .replace("{year}", "1960")
        .replace("{count}", "1"),
    });
    june.focus();
    await user.keyboard("{Enter}");
    expect(replace).toHaveBeenCalledWith("/?ym=1960-06", { scroll: false });
  });

  it.each(locales)("labels the mesh in %s", (locale) => {
    const copy = getDictionary(locale).metrics;
    renderMatrix(cases, locale);

    expect(screen.getByText(copy.matrixTitle)).toBeInTheDocument();
    expect(
      screen.getByRole("grid", { name: copy.matrixGridLabel }),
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

  it("writes ym from the equivalent table", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderMatrix();

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    await user.click(
      screen.getByRole("button", {
        name: copy.matrixCell
          .replace("{month}", copy.months["1"])
          .replace("{year}", "1996")
          .replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?ym=1996-01", { scroll: false });
  });

  it("clears ym when the selected cell is chosen again", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderMatrix(cases, defaultLocale, { ...EMPTY_FILTERS, ym: ["1996-01"] });

    await user.click(
      screen.getByRole("button", {
        name: copy.matrixCell
          .replace("{month}", copy.months["1"])
          .replace("{year}", "1996")
          .replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/", { scroll: false });
  });
});
