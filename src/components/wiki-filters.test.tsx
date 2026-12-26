import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WikiFilters } from "@/components/wiki-filters";
import { getDictionary } from "@/i18n/dictionaries";
import { renderWithProviders } from "@/test-utils";
import { EMPTY_WIKI_FILTERS } from "@/wiki/url";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

beforeEach(() => {
  replace.mockReset();
});

const years = ["1997"];

describe("WikiFilters", () => {
  it("keeps the typed query when a year chip is removed", async () => {
    const user = userEvent.setup();
    const copy = getDictionary("pt-BR").wiki;
    renderWithProviders(
      <WikiFilters
        years={years}
        filters={{ ...EMPTY_WIKI_FILTERS, year: [1997] }}
        tags={{ tags: [], tagsBySlug: {} }}
      />,
      "pt-BR",
    );

    await user.type(screen.getByRole("textbox", { name: copy.searchLabel }), "  itapeva  ");
    await user.click(screen.getByRole("button", { name: "Ano: 1997" }));

    expect(replace).toHaveBeenCalledWith("/cases?q=itapeva", { scroll: false });
  });

  it("keeps the typed query when a year is toggled", async () => {
    const user = userEvent.setup();
    const copy = getDictionary("pt-BR").wiki;
    renderWithProviders(
      <WikiFilters years={years} filters={EMPTY_WIKI_FILTERS} tags={{ tags: [], tagsBySlug: {} }} />,
      "pt-BR",
    );

    await user.type(screen.getByRole("textbox", { name: copy.searchLabel }), "varginha");
    await user.click(screen.getByRole("button", { name: copy.year }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: "1997" }));

    expect(replace).toHaveBeenCalledWith("/cases?q=varginha&year=1997", { scroll: false });
  });
});
