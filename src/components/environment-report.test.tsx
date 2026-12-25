import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EnvironmentReport } from "@/components/environment-report";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { I18nProvider } from "@/i18n/provider";
import {
  environmentHynekMatrix,
  environmentSeries,
} from "@/metrics/aggregate";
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
    slug: "rural-ce-ii",
    hynekScale: "CE_II",
    environmentTags: ["RURAL", "HIGHWAY"],
  }),
  metricsCase({
    slug: "urban-nl",
    hynekScale: "NL",
    environmentTags: ["URBAN"],
  }),
  metricsCase({
    slug: "empty-environment",
    hynekScale: "DD",
    environmentTags: [],
  }),
];

function renderReport(
  records = cases,
  locale: Locale = defaultLocale,
  filters = EMPTY_FILTERS,
) {
  return renderWithProviders(
    <TooltipProvider>
      <EnvironmentReport
        series={environmentSeries(records)}
        matrix={environmentHynekMatrix(records)}
        filters={filters}
        view={EMPTY_VIEW}
      />
    </TooltipProvider>,
    locale,
  );
}

describe("EnvironmentReport", () => {
  it("shows coverage, eight environment bars, and writes environment into the URL", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    expect(screen.getByText(copy.environmentTitle)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.environmentCoverage
          .replace("{included}", "2")
          .replace("{total}", "3"),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(copy.environmentShareNote)).toBeInTheDocument();

    const tableToggles = screen.getAllByRole("radio", { name: copy.tableView });
    await user.click(tableToggles[0]!);

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.environmentBarLabel
          .replace("{environment}", copy.environmentTags.RURAL)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.environmentBarLabel
          .replace("{environment}", copy.environmentTags.AERIAL)
          .replace("{count}", "0"),
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: copy.environmentBarLabel
          .replace("{environment}", copy.environmentTags.RURAL)
          .replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?environment=RURAL", {
      scroll: false,
    });
  });

  it("shows the environment by Hynek matrix and writes environment and hynek", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    expect(screen.getByText(copy.environmentMatrixTitle)).toBeInTheDocument();
    expect(
      screen.getAllByText(
        copy.environmentExcludedSummary.replace("{count}", "1"),
      ).length,
    ).toBeGreaterThan(0);

    const cell = screen.getByRole("button", {
      name: copy.environmentMatrixCell
        .replace("{environment}", copy.environmentTags.RURAL)
        .replace("{hynek}", copy.hynekScales.CE_II)
        .replace("{count}", "1"),
    });
    await user.click(cell);
    expect(replace).toHaveBeenCalledWith(
      "/?hynek=CE_II&environment=RURAL",
      { scroll: false },
    );
  });

  it("clears environment and hynek when the selected matrix cell is chosen again", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport(cases, defaultLocale, {
      ...EMPTY_FILTERS,
      environment: ["RURAL"],
      hynek: ["CE_II"],
    });

    await user.click(
      screen.getByRole("button", {
        name: copy.environmentMatrixCell
          .replace("{environment}", copy.environmentTags.RURAL)
          .replace("{hynek}", copy.hynekScales.CE_II)
          .replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/", { scroll: false });
  });

  it("keeps the compact coverage badge and exposes the missing-environment reason", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    const summary = copy.environmentExcludedSummary.replace("{count}", "1");
    const detail = copy.environmentExcluded
      .replace("{count}", "1")
      .replace(
        "{reasons}",
        `${copy.environmentReasons.missingEnvironment} 1`,
      );
    const badges = screen.getAllByText(summary);
    const badge = badges[0]!;

    expect(badge).toHaveAttribute("aria-label", detail);
    await user.hover(badge);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(detail);

    const tableToggles = screen.getAllByRole("radio", { name: copy.tableView });
    await user.click(tableToggles[0]!);
    expect(screen.getByText(detail)).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("offers an accessible HTML table for the matrix", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    const tableToggles = screen.getAllByRole("radio", { name: copy.tableView });
    await user.click(tableToggles[1]!);

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText(copy.tableEnvironment)).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.environmentMatrixCell
          .replace("{environment}", copy.environmentTags.URBAN)
          .replace("{hynek}", copy.hynekScales.NL)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
  });

  it("shows the empty state when no case has environment", () => {
    const copy = getDictionary(defaultLocale).metrics;
    renderReport([
      metricsCase({
        slug: "no-environment",
        hynekScale: "NL",
        environmentTags: [],
      }),
    ]);

    expect(screen.getByText(copy.environmentEmpty)).toBeInTheDocument();
    expect(screen.getByText(copy.environmentMatrixEmpty)).toBeInTheDocument();
  });

  it.each(locales)("labels the environment report in %s", (locale) => {
    const copy = getDictionary(locale).metrics;
    renderReport(cases, locale);

    expect(screen.getByText(copy.environmentTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.environmentMatrixTitle)).toBeInTheDocument();
    expect(copy.environmentTags.RURAL.length).toBeGreaterThan(0);
  });

  it("renders the matrix in the dark theme", () => {
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark">
        <I18nProvider
          locale={defaultLocale}
          dictionary={getDictionary(defaultLocale)}
        >
          <TooltipProvider>
            <EnvironmentReport
              series={environmentSeries(cases)}
              matrix={environmentHynekMatrix(cases)}
              filters={EMPTY_FILTERS}
              view={EMPTY_VIEW}
            />
          </TooltipProvider>
        </I18nProvider>
      </ThemeProvider>,
      defaultLocale,
    );

    expect(screen.getByText(copy.environmentMatrixTitle)).toBeInTheDocument();
    expect(
      screen.getByRole("grid", { name: copy.environmentMatrixGridLabel }),
    ).toBeInTheDocument();
  });
});
