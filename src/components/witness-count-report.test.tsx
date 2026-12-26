import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WitnessCountReport } from "@/components/witness-count-report";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { I18nProvider } from "@/i18n/provider";
import { witnessCountSeries } from "@/metrics/aggregate";
import { renderWithProviders } from "@/test-utils";

const records = [
  { witnessCount: 3 },
  { witnessCount: 0 },
  { witnessCount: 0 },
];

function renderReport(
  rows = records,
  locale: Locale = defaultLocale,
) {
  return renderWithProviders(
    <TooltipProvider>
      <WitnessCountReport result={witnessCountSeries(rows)} />
    </TooltipProvider>,
    locale,
  );
}

describe("WitnessCountReport", () => {
  it("shows coverage, missing badge, and never labels absence as zero witnesses", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    expect(screen.getByText(copy.witnessesTitle)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.witnessesCoverage.replace("{included}", "1").replace("{total}", "3"),
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/zero testemunhas/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/testemunha única.*0/i)).not.toBeInTheDocument();

    expect(
      screen.getByText(copy.witnessesExcludedSummary.replace("{count}", "2")),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText(copy.witnessCountBuckets.single)).toBeInTheDocument();
    expect(screen.getByText(copy.witnessCountBuckets.multiple)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.witnessesExcluded
          .replace("{count}", "2")
          .replace("{reasons}", `${copy.witnessesReasons.missingWitnesses} 2`),
      ),
    ).toBeInTheDocument();
  });

  it.each(locales)("labels the witness count report in %s", (locale) => {
    const copy = getDictionary(locale).metrics;
    renderReport(records, locale);

    expect(screen.getByText(copy.witnessesTitle)).toBeInTheDocument();
    expect(copy.witnessesCoverage).toContain("{included}");
    expect(copy.witnessesCoverage).toContain("{total}");
    expect(copy.witnessesCoverage).toMatch(/testemunhas regist/i);
  });

  it("renders the card in the dark theme", () => {
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark">
        <I18nProvider
          locale={defaultLocale}
          dictionary={getDictionary(defaultLocale)}
        >
          <TooltipProvider>
            <WitnessCountReport result={witnessCountSeries(records)} />
          </TooltipProvider>
        </I18nProvider>
      </ThemeProvider>,
      defaultLocale,
    );

    expect(screen.getByText(copy.witnessesTitle)).toBeInTheDocument();
  });
});
