import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WitnessProfileReport } from "@/components/witness-profile-report";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { I18nProvider } from "@/i18n/provider";
import {
  witnessAgeSeries,
  witnessOccupationSeries,
  witnessSexSeries,
  type WitnessProfileCoverage,
  type WitnessProfileRecord,
} from "@/metrics/aggregate";
import { renderWithProviders } from "@/test-utils";

const records: WitnessProfileRecord[] = [
  {
    sex: "MALE",
    personSex: "MALE",
    ageYears: 24,
    ageBracket: null,
    occupation: "Role One",
    redactedAt: null,
    personRedactedAt: null,
  },
  {
    sex: "MALE",
    personSex: "MALE",
    ageYears: null,
    ageBracket: null,
    occupation: null,
    redactedAt: null,
    personRedactedAt: null,
  },
  {
    sex: "MALE",
    personSex: "MALE",
    ageYears: null,
    ageBracket: null,
    occupation: null,
    redactedAt: null,
    personRedactedAt: null,
  },
];

const coverage: WitnessProfileCoverage = {
  witnesses: 3,
  cases: 1,
  total: 3,
};

function renderReport(
  rows = records,
  locale: Locale = defaultLocale,
  sliceCoverage = coverage,
) {
  return renderWithProviders(
    <TooltipProvider>
      <WitnessProfileReport
        sex={witnessSexSeries(rows)}
        age={witnessAgeSeries(rows)}
        occupation={witnessOccupationSeries(rows)}
        coverage={sliceCoverage}
      />
    </TooltipProvider>,
    locale,
  );
}

describe("WitnessProfileReport", () => {
  it("shows the unit, low-coverage note, and unknown badges on three cards", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    expect(screen.getByText(copy.witnessSexTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.witnessAgeTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.witnessOccupationTitle)).toBeInTheDocument();
    expect(screen.getAllByText(copy.witnessProfileUnit).length).toBe(3);
    expect(
      screen.getAllByText(
        copy.witnessProfileCoverage
          .replace("{witnesses}", "3")
          .replace("{cases}", "1")
          .replace("{total}", "3"),
      ).length,
    ).toBe(3);

    expect(
      screen.getAllByText(
        copy.witnessProfileExcludedSummary.replace("{count}", "2"),
      ).length,
    ).toBe(2);

    const tableToggles = screen.getAllByRole("radio", { name: copy.tableView });
    await user.click(tableToggles[0]!);
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText(copy.witnessSexBuckets.male)).toBeInTheDocument();
    expect(screen.getByText(copy.witnessSexBuckets.female)).toBeInTheDocument();
  });

  it("shows the empty state when the slice has no structured witnesses", () => {
    const copy = getDictionary(defaultLocale).metrics;
    renderReport([], defaultLocale, { witnesses: 0, cases: 0, total: 2 });

    expect(screen.getAllByText(copy.witnessProfileEmpty).length).toBe(3);
  });

  it("keeps recorded witnesses visible when every row is missing a field", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    const missing: WitnessProfileRecord[] = [
      {
        sex: "UNKNOWN",
        personSex: "UNKNOWN",
        ageYears: null,
        ageBracket: null,
        occupation: null,
        redactedAt: null,
        personRedactedAt: null,
      },
      {
        sex: "MALE",
        personSex: "MALE",
        ageYears: null,
        ageBracket: null,
        occupation: null,
        redactedAt: new Date("2020-01-01T00:00:00.000Z"),
        personRedactedAt: null,
      },
    ];
    renderReport(missing, defaultLocale, {
      witnesses: 2,
      cases: 1,
      total: 2,
    });

    expect(screen.queryByText(copy.witnessProfileEmpty)).not.toBeInTheDocument();
    expect(
      screen.getAllByText(
        copy.witnessProfileCoverage
          .replace("{witnesses}", "2")
          .replace("{cases}", "1")
          .replace("{total}", "2"),
      ).length,
    ).toBe(3);

    const tableToggles = screen.getAllByRole("radio", { name: copy.tableView });
    await user.click(tableToggles[1]!);
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.witnessProfileExcluded
          .replace("{count}", "2")
          .replace(
            "{reasons}",
            `${copy.witnessProfileReasons.missingAge} 1, ${copy.witnessProfileReasons.redactedWitness} 1`,
          ),
      ),
    ).toBeInTheDocument();
  });

  it("renders only aggregated buckets and never a witness name or slug", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    const { container } = renderReport();

    const tableToggles = screen.getAllByRole("radio", { name: copy.tableView });
    await user.click(tableToggles[2]!);
    const html = container.innerHTML;

    expect(html).not.toContain("Fixture Witness");
    expect(html).not.toContain("fixture-witness");
    expect(html).toContain("Role One");
  });

  it.each(locales)("labels the witness profile report in %s", (locale) => {
    const copy = getDictionary(locale).metrics;
    renderReport(records, locale);

    expect(screen.getByText(copy.witnessSexTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.witnessAgeTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.witnessOccupationTitle)).toBeInTheDocument();
    expect(copy.witnessProfileCoverage).toContain("{witnesses}");
    expect(copy.witnessProfileCoverage).toContain("{cases}");
    expect(copy.witnessProfileCoverage).toContain("{total}");
    expect(copy.witnessProfileUnit).toMatch(/testemunhas/i);
  });

  it("renders the three cards in the dark theme", () => {
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark">
        <I18nProvider
          locale={defaultLocale}
          dictionary={getDictionary(defaultLocale)}
        >
          <TooltipProvider>
            <WitnessProfileReport
              sex={witnessSexSeries(records)}
              age={witnessAgeSeries(records)}
              occupation={witnessOccupationSeries(records)}
              coverage={coverage}
            />
          </TooltipProvider>
        </I18nProvider>
      </ThemeProvider>,
      defaultLocale,
    );

    expect(screen.getByText(copy.witnessSexTitle)).toBeInTheDocument();
  });
});
