import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ObjectsBeingsReport } from "@/components/objects-beings-report";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { I18nProvider } from "@/i18n/provider";
import { beingsSeries, objectCountSeries } from "@/metrics/aggregate";
import { renderWithProviders } from "@/test-utils";

const records = [
  { objectCount: 1, beingCount: 2 },
  { objectCount: 0, beingCount: 0 },
  { objectCount: 0, beingCount: 0 },
];

function renderReport(
  rows = records,
  locale: Locale = defaultLocale,
) {
  return renderWithProviders(
    <TooltipProvider>
      <ObjectsBeingsReport
        objects={objectCountSeries(rows)}
        beings={beingsSeries(rows)}
      />
    </TooltipProvider>,
    locale,
  );
}

describe("ObjectsBeingsReport", () => {
  it("shows coverage, missing badges, and never labels absence as zero", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    expect(screen.getByText(copy.objectsTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.beingsTitle)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.objectsCoverage.replace("{included}", "1").replace("{total}", "3"),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.beingsCoverage.replace("{included}", "1").replace("{total}", "3"),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(copy.beingsProportion.replace("{count}", "1").replace("{total}", "3")),
    ).toBeInTheDocument();
    expect(screen.getByText(copy.beingsProportionNote)).toBeInTheDocument();
    expect(screen.queryByText(/zero objetos/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sem seres/i)).not.toBeInTheDocument();

    const badges = screen.getAllByText(
      copy.objectsExcludedSummary.replace("{count}", "2"),
    );
    expect(badges.length).toBeGreaterThan(0);

    const tableToggles = screen.getAllByRole("radio", { name: copy.tableView });
    await user.click(tableToggles[0]!);
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText(copy.objectCountBuckets.single)).toBeInTheDocument();
    expect(screen.getByText(copy.objectCountBuckets.multiple)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.objectsExcluded
          .replace("{count}", "2")
          .replace("{reasons}", `${copy.objectsReasons.missingObjects} 2`),
      ),
    ).toBeInTheDocument();
  });

  it("offers an HTML table for the beings proportion of the slice", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    const tableToggles = screen.getAllByRole("radio", { name: copy.tableView });
    await user.click(tableToggles[1]!);

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText(copy.beingsWithBeings)).toBeInTheDocument();
    expect(
      screen.getAllByText(
        copy.beingsProportion.replace("{count}", "1").replace("{total}", "3"),
      ).length,
    ).toBeGreaterThan(0);
  });

  it.each(locales)("labels the objects and beings report in %s", (locale) => {
    const copy = getDictionary(locale).metrics;
    renderReport(records, locale);

    expect(screen.getByText(copy.objectsTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.beingsTitle)).toBeInTheDocument();
    expect(copy.objectsCoverage).toContain("{included}");
    expect(copy.beingsCoverage).toContain("{included}");
  });

  it("renders both cards in the dark theme", () => {
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark">
        <I18nProvider
          locale={defaultLocale}
          dictionary={getDictionary(defaultLocale)}
        >
          <TooltipProvider>
            <ObjectsBeingsReport
              objects={objectCountSeries(records)}
              beings={beingsSeries(records)}
            />
          </TooltipProvider>
        </I18nProvider>
      </ThemeProvider>,
      defaultLocale,
    );

    expect(screen.getByText(copy.objectsTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.beingsTitle)).toBeInTheDocument();
  });
});
