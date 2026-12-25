import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CityRanking } from "@/components/city-ranking";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { cityRanking } from "@/metrics/city-ranking";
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

const ranked = [
  metricsCase({
    slug: "curitiba-a",
    adminLevel1: "PR",
    adminLevel2: null,
    ibgeMunicipalityCode: "4106902",
    placeName: "Bairro Batel, Curitiba (PR)",
  }),
  metricsCase({
    slug: "curitiba-b",
    adminLevel1: "PR",
    adminLevel2: null,
    ibgeMunicipalityCode: "4106902",
    placeName: "Centro, Curitiba",
  }),
  metricsCase({
    slug: "varginha",
    adminLevel1: "MG",
    adminLevel2: "Varginha",
    ibgeMunicipalityCode: "3170701",
  }),
  metricsCase({
    slug: "abroad",
    caseCode: "1016",
    countryCode: "PY",
    adminLevel1: null,
    adminLevel2: null,
    ibgeMunicipalityCode: null,
    placeName: "Assumpção",
  }),
];

function renderRanking(locale: Locale = defaultLocale, cases = ranked) {
  return renderWithProviders(
    <TooltipProvider>
      <CityRanking
        result={cityRanking(cases)}
        filters={EMPTY_FILTERS}
        view={EMPTY_VIEW}
      />
    </TooltipProvider>,
    locale,
  );
}

describe.each(locales)("CityRanking in %s", (locale) => {
  it("ranks by IBGE, shows the exclusion badge, and writes city with the IBGE code", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(locale).metrics;
    renderRanking(locale);

    expect(screen.getByText(copy.cityRankingTitle)).toBeInTheDocument();
    expect(
      screen.getByText(copy.cityRankingExcludedSummary.replace("{count}", "1")),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(
      screen.getByRole("button", {
        name: copy.cityRankingCityLabel
          .replace("{city}", copy.cityRankingPlace.replace("{city}", "4106902").replace("{uf}", "PR"))
          .replace("{count}", "2"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.cityRankingCityLabel
          .replace(
            "{city}",
            copy.cityRankingPlace.replace("{city}", "Varginha").replace("{uf}", "MG"),
          )
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: copy.cityRankingCityLabel
          .replace("{city}", copy.cityRankingPlace.replace("{city}", "4106902").replace("{uf}", "PR"))
          .replace("{count}", "2"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?city=4106902", { scroll: false });
  });

  it("writes a scoped city filter when the ranked city has no IBGE code", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(locale).metrics;
    renderRanking(locale, [
      metricsCase({
        slug: "asuncion",
        countryCode: "PY",
        adminLevel1: null,
        adminLevel2: "Asunción",
        ibgeMunicipalityCode: null,
      }),
    ]);

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    await user.click(
      screen.getByRole("button", {
        name: copy.cityRankingCityLabel
          .replace(
            "{city}",
            copy.cityRankingAbroad.replace("{city}", "Asunción").replace("{country}", "PY"),
          )
          .replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?city=PY%7C%7Casuncion", { scroll: false });
  });

  it("shows every ranked city after choosing to show all", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(locale).metrics;
    const many = Array.from({ length: 12 }, (_, index) =>
      metricsCase({
        slug: `city-${index}`,
        adminLevel1: "SP",
        adminLevel2: `Cidade ${String(index).padStart(2, "0")}`,
        ibgeMunicipalityCode: `35${String(index).padStart(5, "0")}`,
      }),
    );
    renderRanking(locale, many);

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.getAllByRole("button", { name: /: / })).toHaveLength(10);

    await user.click(screen.getByRole("button", { name: copy.cityRankingShowAll }));
    expect(screen.getAllByRole("button", { name: /: / })).toHaveLength(12);
  });
});
