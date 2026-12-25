import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HynekReport } from "@/components/hynek-report";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { I18nProvider } from "@/i18n/provider";
import { hynekSeries, hynekValleeMatrix } from "@/metrics/aggregate";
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
    slug: "nl-an",
    hynekScale: "NL",
    valleeClassification: "AN",
  }),
  metricsCase({
    slug: "ce-iii-ce",
    hynekScale: "CE_III",
    valleeClassification: "CE",
  }),
  metricsCase({
    slug: "o-dia-em-que-discos-voadores-assustaram-curitiba",
    caseCode: "1475",
    hynekScale: "DD",
    valleeClassification: null,
  }),
];

function renderReport(
  records = cases,
  locale: Locale = defaultLocale,
  filters = EMPTY_FILTERS,
  hynekView: "scale" | "matrix" = "scale",
) {
  return renderWithProviders(
    <TooltipProvider>
      <HynekReport
        series={hynekSeries(records)}
        matrix={hynekValleeMatrix(records)}
        hynekView={hynekView}
        filters={filters}
        view={{ ...EMPTY_VIEW, hynekView }}
      />
    </TooltipProvider>,
    locale,
  );
}

describe("HynekReport", () => {
  it("shows the eight Hynek bars, keeps 1475 in DD, and writes hynek into the URL", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    expect(screen.getByText(copy.hynekTitle)).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: copy.tableView }));

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.hynekBarLabel
          .replace("{scale}", copy.hynekScales.NL)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.hynekBarLabel
          .replace("{scale}", copy.hynekScales.DD)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.hynekBarLabel
          .replace("{scale}", copy.hynekScales.CE_V)
          .replace("{count}", "0"),
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: copy.hynekBarLabel
          .replace("{scale}", copy.hynekScales.NL)
          .replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?hynek=NL", { scroll: false });
  });

  it("shows the Vallée matrix, badges 1475, and writes hynek and vallee", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport(cases, defaultLocale, EMPTY_FILTERS, "matrix");

    expect(screen.getByText(copy.hynekMatrixTitle)).toBeInTheDocument();
    expect(
      screen.getByText(copy.hynekMatrixExcludedSummary.replace("{count}", "1")),
    ).toBeInTheDocument();

    const cell = screen.getByRole("button", {
      name: copy.hynekMatrixCell
        .replace("{hynek}", copy.hynekScales.CE_III)
        .replace("{vallee}", copy.valleeClasses.CE)
        .replace("{count}", "1"),
    });
    await user.click(cell);
    expect(replace).toHaveBeenCalledWith("/?hynek=CE_III&vallee=CE&hynekView=matrix", {
      scroll: false,
    });
  });

  it("clears hynek and vallee when the selected matrix cell is chosen again", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport(
      cases,
      defaultLocale,
      { ...EMPTY_FILTERS, hynek: ["CE_III"], vallee: ["CE"] },
      "matrix",
    );

    await user.click(
      screen.getByRole("button", {
        name: copy.hynekMatrixCell
          .replace("{hynek}", copy.hynekScales.CE_III)
          .replace("{vallee}", copy.valleeClasses.CE)
          .replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?hynekView=matrix", { scroll: false });
  });

  it("does not mark a matrix cell pressed when hynek or vallee has more than one value", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport(
      cases,
      defaultLocale,
      { ...EMPTY_FILTERS, hynek: ["NL", "CE_III"], vallee: ["AN"] },
      "matrix",
    );

    const cell = screen.getByRole("button", {
      name: copy.hynekMatrixCell
        .replace("{hynek}", copy.hynekScales.NL)
        .replace("{vallee}", copy.valleeClasses.AN)
        .replace("{count}", "1"),
    });
    expect(cell).toHaveAttribute("aria-pressed", "false");
    await user.click(cell);
    expect(replace).toHaveBeenCalledWith("/?hynek=NL&vallee=AN&hynekView=matrix", {
      scroll: false,
    });
  });

  it("keeps the compact matrix badge and exposes the missing Vallée reason", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport(cases, defaultLocale, EMPTY_FILTERS, "matrix");

    const summary = copy.hynekMatrixExcludedSummary.replace("{count}", "1");
    const detail = copy.hynekMatrixExcluded
      .replace("{count}", "1")
      .replace("{reasons}", `${copy.hynekMatrixReasons.missingVallee} 1`);
    const badge = screen.getByText(summary);

    expect(badge).toHaveAttribute("aria-label", detail);
    await user.hover(badge);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(detail);

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.getByText(detail)).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("moves between matrix cells with the keyboard and writes both filters on Enter", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport(cases, defaultLocale, EMPTY_FILTERS, "matrix");

    const first = screen.getByRole("button", {
      name: copy.hynekMatrixCell
        .replace("{hynek}", copy.hynekScales.NL)
        .replace("{vallee}", copy.valleeClasses.AN)
        .replace("{count}", "1"),
    });
    first.focus();
    await user.keyboard("{ArrowRight}");
    expect(
      screen.getByRole("button", {
        name: copy.hynekMatrixCell
          .replace("{hynek}", copy.hynekScales.NL)
          .replace("{vallee}", copy.valleeClasses.MA)
          .replace("{count}", "0"),
      }),
    ).toHaveFocus();

    const cell = screen.getByRole("button", {
      name: copy.hynekMatrixCell
        .replace("{hynek}", copy.hynekScales.NL)
        .replace("{vallee}", copy.valleeClasses.AN)
        .replace("{count}", "1"),
    });
    cell.focus();
    await user.keyboard("{Enter}");
    expect(replace).toHaveBeenCalledWith("/?hynek=NL&vallee=AN&hynekView=matrix", {
      scroll: false,
    });
  });

  it.each(locales)("labels the Hynek report in %s", (locale) => {
    const copy = getDictionary(locale).metrics;
    renderReport(cases, locale);

    expect(screen.getByText(copy.hynekTitle)).toBeInTheDocument();
    expect(copy.hynekScales.NL).not.toBe(copy.valleeClasses.CE);
    expect(copy.valleeClasses.CE).toContain("Vallée");
  });

  it("renders the matrix in the dark theme", () => {
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark">
        <I18nProvider locale={defaultLocale} dictionary={getDictionary(defaultLocale)}>
          <TooltipProvider>
            <HynekReport
              series={hynekSeries(cases)}
              matrix={hynekValleeMatrix(cases)}
              hynekView="matrix"
              filters={EMPTY_FILTERS}
              view={{ ...EMPTY_VIEW, hynekView: "matrix" }}
            />
          </TooltipProvider>
        </I18nProvider>
      </ThemeProvider>,
      defaultLocale,
    );

    expect(screen.getByText(copy.hynekMatrixTitle)).toBeInTheDocument();
    expect(
      screen.getByRole("grid", { name: copy.hynekMatrixGridLabel }),
    ).toBeInTheDocument();
  });
});
