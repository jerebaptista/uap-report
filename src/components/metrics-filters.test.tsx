import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MetricsFilters } from "@/components/metrics-filters";
import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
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

describe("MetricsFilters", () => {
  it("clears filters and keeps the view mode", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <MetricsFilters
        cases={[metricsCase({ slug: "minas" })]}
        filters={{ ...EMPTY_FILTERS, uf: ["MG"] }}
        view={{ ...EMPTY_VIEW, series: "decade" }}
      />,
      defaultLocale,
    );

    await user.click(screen.getByRole("button", { name: copy.clear }));
    expect(replace).toHaveBeenCalledWith("/?series=decade", { scroll: false });
  });

  it("writes a clicked UF into the URL", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <MetricsFilters
        cases={[metricsCase({ slug: "minas", adminLevel1: "MG" })]}
        filters={EMPTY_FILTERS}
        view={EMPTY_VIEW}
      />,
      defaultLocale,
    );

    await user.click(screen.getByRole("button", { name: copy.uf, expanded: false }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: "MG" }));
    expect(replace).toHaveBeenCalledWith("/?uf=MG", { scroll: false });
  });

  it("clears the search input when filters are cleared", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <MetricsFilters
        cases={[metricsCase({ slug: "varginha" })]}
        filters={{ ...EMPTY_FILTERS, q: "varginha" }}
        view={EMPTY_VIEW}
      />,
      defaultLocale,
    );

    const search = screen.getByRole("textbox", { name: copy.searchLabel });
    expect(search).toHaveValue("varginha");

    await user.click(screen.getByRole("button", { name: copy.clear }));
    expect(search).toHaveValue("");
  });

  it("clears the search input when the q chip is removed", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <MetricsFilters
        cases={[metricsCase({ slug: "varginha" })]}
        filters={{ ...EMPTY_FILTERS, q: "varginha" }}
        view={EMPTY_VIEW}
      />,
      defaultLocale,
    );

    const search = screen.getByRole("textbox", { name: copy.searchLabel });
    expect(search).toHaveValue("varginha");

    await user.click(
      screen.getByRole("button", {
        name: copy.chip.replace("{label}", copy.dimensions.q).replace("{value}", "varginha"),
      }),
    );
    expect(search).toHaveValue("");
  });

  it("marks São Paulo as selected when the URL city is sao paulo", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <MetricsFilters
        cases={[metricsCase({ slug: "sp", adminLevel1: "SP", adminLevel2: "São Paulo" })]}
        filters={{ ...EMPTY_FILTERS, city: ["sao paulo"] }}
        view={EMPTY_VIEW}
      />,
      defaultLocale,
    );

    await user.click(screen.getByRole("button", { name: `${copy.city} (1)`, expanded: false }));
    expect(screen.getByRole("menuitemcheckbox", { name: "São Paulo" })).toBeChecked();
  });

  it("marks the IBGE city option when the URL city is the municipality code", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <MetricsFilters
        cases={[
          metricsCase({
            slug: "varginha",
            adminLevel1: "MG",
            adminLevel2: "Varginha",
            ibgeMunicipalityCode: "3170701",
          }),
        ]}
        filters={{ ...EMPTY_FILTERS, city: ["3170701"] }}
        view={EMPTY_VIEW}
      />,
      defaultLocale,
    );

    expect(
      screen.getByRole("button", {
        name: copy.chip.replace("{label}", copy.dimensions.city).replace("{value}", "Varginha"),
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: `${copy.city} (1)`, expanded: false }));
    expect(screen.getByRole("menuitemcheckbox", { name: "Varginha" })).toBeChecked();
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Varginha" }));
    expect(replace).toHaveBeenCalledWith("/", { scroll: false });
  });

  it("marks and clears a scoped city filter without selecting a homonym", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <MetricsFilters
        cases={[
          metricsCase({
            slug: "bom-jesus-mg",
            adminLevel1: "MG",
            adminLevel2: "Bom Jesus",
            ibgeMunicipalityCode: null,
          }),
          metricsCase({
            slug: "bom-jesus-rs",
            adminLevel1: "RS",
            adminLevel2: "Bom Jesus",
            ibgeMunicipalityCode: null,
          }),
        ]}
        filters={{ ...EMPTY_FILTERS, city: ["BR|MG|bom jesus"] }}
        view={EMPTY_VIEW}
      />,
      defaultLocale,
    );

    await user.click(screen.getByRole("button", { name: `${copy.city} (1)`, expanded: false }));
    expect(screen.getByRole("menuitemcheckbox", { name: "Bom Jesus (MG)" })).toBeChecked();
    expect(screen.getByRole("menuitemcheckbox", { name: "Bom Jesus (RS)" })).not.toBeChecked();
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Bom Jesus (MG)" }));
    expect(replace).toHaveBeenCalledWith("/", { scroll: false });
  });

  it("lists hour options in numeric order", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderWithProviders(
      <MetricsFilters
        cases={[
          metricsCase({ slug: "h2", timeOfDayHour: 2 }),
          metricsCase({ slug: "h10", timeOfDayHour: 10 }),
          metricsCase({ slug: "h20", timeOfDayHour: 20 }),
        ]}
        filters={EMPTY_FILTERS}
        view={EMPTY_VIEW}
      />,
      defaultLocale,
    );

    await user.click(screen.getByRole("button", { name: copy.hour, expanded: false }));
    expect(screen.getAllByRole("menuitemcheckbox").map((item) => item.textContent)).toEqual([
      "2",
      "10",
      "20",
    ]);
  });
});
