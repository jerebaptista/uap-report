import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DocumentaryBacking } from "@/components/documentary-backing";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { documentaryBackingMatrix } from "@/metrics/aggregate";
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

const cases = [
  metricsCase({
    slug: "sourced-media",
    occurredYear: 1954,
    sourceCount: 2,
    mediaCount: 1,
  }),
  metricsCase({
    slug: "empty",
    occurredYear: 1977,
    sourceCount: 0,
    mediaCount: 0,
  }),
];

function renderBacking() {
  return renderWithProviders(
    <TooltipProvider>
      <DocumentaryBacking
        result={documentaryBackingMatrix(cases)}
        filters={EMPTY_FILTERS}
        view={EMPTY_VIEW}
      />
    </TooltipProvider>,
    defaultLocale,
  );
}

describe("DocumentaryBacking", () => {
  it("shows the primary-source note and writes the decade into the URL from the table", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderBacking();

    expect(screen.getByText(copy.documentaryTitle)).toBeInTheDocument();
    expect(
      screen.getByText(
        `${copy.documentaryCoverage
          .replace("{withSource}", "1")
          .replace("{withMedia}", "1")
          .replace("{total}", "2")} ${copy.documentaryMediaNote} ${copy.documentarySourceClassNote}`,
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: copy.tableView }));

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.documentaryDecadeLabel
          .replace("{decade}", "1950")
          .replace("{withSource}", "1")
          .replace("{withMedia}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.documentaryDecadeLabel
          .replace("{decade}", "1970")
          .replace("{withSource}", "0")
          .replace("{withMedia}", "0"),
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: copy.documentaryDecadeLabel
          .replace("{decade}", "1950")
          .replace("{withSource}", "1")
          .replace("{withMedia}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?decade=1950", { scroll: false });
  });
});
