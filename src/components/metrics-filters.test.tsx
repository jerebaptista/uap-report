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
    expect(replace).toHaveBeenCalledWith("/analytics?series=decade", { scroll: false });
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
    expect(replace).toHaveBeenCalledWith("/analytics?uf=MG", { scroll: false });
  });
});
