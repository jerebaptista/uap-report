import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EffectsReport } from "@/components/effects-report";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { I18nProvider } from "@/i18n/provider";
import { effectHynekMatrix, effectSeries } from "@/metrics/aggregate";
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
    slug: "marks-ce-ii",
    hynekScale: "CE_II",
    physicalEffects: ["GROUND_MARKS", "VEHICLE_FAILURE"],
  }),
  metricsCase({
    slug: "animal-nl",
    hynekScale: "NL",
    physicalEffects: ["ANIMAL_REACTION"],
  }),
  metricsCase({
    slug: "empty-effects",
    hynekScale: "DD",
    physicalEffects: [],
  }),
];

function renderReport(
  records = cases,
  locale: Locale = defaultLocale,
  filters = EMPTY_FILTERS,
) {
  return renderWithProviders(
    <TooltipProvider>
      <EffectsReport
        series={effectSeries(records)}
        matrix={effectHynekMatrix(records)}
        filters={filters}
        view={EMPTY_VIEW}
      />
    </TooltipProvider>,
    locale,
  );
}

describe("EffectsReport", () => {
  it("shows coverage, seven effect bars, and writes effect into the URL", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    expect(screen.getByText(copy.effectsTitle)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.effectsCoverage
          .replace("{included}", "2")
          .replace("{total}", "3"),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(copy.effectsShareNote)).toBeInTheDocument();

    const tableToggles = screen.getAllByRole("radio", { name: copy.tableView });
    await user.click(tableToggles[0]!);

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.effectsBarLabel
          .replace("{effect}", copy.physicalEffects.GROUND_MARKS)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.effectsBarLabel
          .replace("{effect}", copy.physicalEffects.PHYSIOLOGICAL_EFFECT)
          .replace("{count}", "0"),
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: copy.effectsBarLabel
          .replace("{effect}", copy.physicalEffects.GROUND_MARKS)
          .replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?effect=GROUND_MARKS", {
      scroll: false,
    });
  });

  it("shows the effect by Hynek matrix and writes effect and hynek", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    expect(screen.getByText(copy.effectsMatrixTitle)).toBeInTheDocument();
    expect(
      screen.getAllByText(
        copy.effectsExcludedSummary.replace("{count}", "1"),
      ).length,
    ).toBeGreaterThan(0);

    const cell = screen.getByRole("button", {
      name: copy.effectsMatrixCell
        .replace("{effect}", copy.physicalEffects.GROUND_MARKS)
        .replace("{hynek}", copy.hynekScales.CE_II)
        .replace("{count}", "1"),
    });
    await user.click(cell);
    expect(replace).toHaveBeenCalledWith(
      "/?hynek=CE_II&effect=GROUND_MARKS",
      { scroll: false },
    );
  });

  it("clears effect and hynek when the selected matrix cell is chosen again", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport(cases, defaultLocale, {
      ...EMPTY_FILTERS,
      effect: ["GROUND_MARKS"],
      hynek: ["CE_II"],
    });

    await user.click(
      screen.getByRole("button", {
        name: copy.effectsMatrixCell
          .replace("{effect}", copy.physicalEffects.GROUND_MARKS)
          .replace("{hynek}", copy.hynekScales.CE_II)
          .replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/", { scroll: false });
  });

  it("keeps the compact coverage badge and exposes the missing-effect reason", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    const summary = copy.effectsExcludedSummary.replace("{count}", "1");
    const detail = copy.effectsExcluded
      .replace("{count}", "1")
      .replace("{reasons}", `${copy.effectsReasons.missingEffect} 1`);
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
    expect(screen.getByText(copy.tableEffect)).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.effectsMatrixCell
          .replace("{effect}", copy.physicalEffects.ANIMAL_REACTION)
          .replace("{hynek}", copy.hynekScales.NL)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
  });

  it.each(locales)("labels the effects report in %s", (locale) => {
    const copy = getDictionary(locale).metrics;
    renderReport(cases, locale);

    expect(screen.getByText(copy.effectsTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.effectsMatrixTitle)).toBeInTheDocument();
    expect(copy.physicalEffects.GROUND_MARKS.length).toBeGreaterThan(0);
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
            <EffectsReport
              series={effectSeries(cases)}
              matrix={effectHynekMatrix(cases)}
              filters={EMPTY_FILTERS}
              view={EMPTY_VIEW}
            />
          </TooltipProvider>
        </I18nProvider>
      </ThemeProvider>,
      defaultLocale,
    );

    expect(screen.getByText(copy.effectsMatrixTitle)).toBeInTheDocument();
    expect(
      screen.getByRole("grid", { name: copy.effectsMatrixGridLabel }),
    ).toBeInTheDocument();
  });
});
