import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HourClockReport } from "@/components/hour-clock-report";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { aggregateHourOfDay } from "@/metrics/aggregate";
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

const sparseCases = [
  metricsCase({ slug: "h1", timeOfDayHour: 1 }),
  metricsCase({ slug: "h5", timeOfDayHour: 5 }),
  metricsCase({ slug: "h12", timeOfDayHour: 12 }),
  metricsCase({ slug: "h18", timeOfDayHour: 18 }),
  metricsCase({ slug: "h22", timeOfDayHour: 22 }),
  metricsCase({ slug: "no-hour", timeOfDayHour: null }),
];

function renderReport(records = sparseCases, filters = EMPTY_FILTERS) {
  return renderWithProviders(
    <TooltipProvider>
      <HourClockReport
        result={aggregateHourOfDay(records)}
        filters={filters}
        view={EMPTY_VIEW}
      />
    </TooltipProvider>,
    defaultLocale,
  );
}

describe("HourClockReport", () => {
  it("shows low coverage, a sparse 24h clock, and writes hour into the URL", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    expect(screen.getByText(copy.hourTitle)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.hourCoverage.replace("{included}", "5").replace("{total}", "6"),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(copy.hourExcludedSummary.replace("{count}", "1")),
    ).toBeInTheDocument();
    expect(screen.getByRole("group", { name: copy.hourClockLabel })).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.hourBarLabel.replace("{hour}", "22h").replace("{count}", "1"),
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: copy.hourBarLabel.replace("{hour}", "22h").replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?hour=22", { scroll: false });
  });

  it("lets a click on the hour count write hour into the URL", async () => {
    const user = userEvent.setup();
    const { container } = renderReport();
    const count = [...container.querySelectorAll("tspan")].find(
      (node) => node.textContent === "1",
    );

    expect(count).toBeDefined();
    await user.click(count as SVGElement);
    expect(replace).toHaveBeenCalled();
    expect(String(replace.mock.calls[0]?.[0])).toMatch(/hour=\d+/);
  });

  it("keeps occupied hour counts on the light card with foreground fill", () => {
    const { container } = renderReport([
      metricsCase({ slug: "small", timeOfDayHour: 3 }),
      metricsCase({ slug: "large-a", timeOfDayHour: 14 }),
      metricsCase({ slug: "large-b", timeOfDayHour: 14 }),
      metricsCase({ slug: "large-c", timeOfDayHour: 14 }),
      metricsCase({ slug: "large-d", timeOfDayHour: 14 }),
      metricsCase({ slug: "large-e", timeOfDayHour: 14 }),
    ]);
    const smallCount = [...container.querySelectorAll("tspan")].find(
      (node) => node.textContent === "1",
    );

    expect(smallCount).toHaveClass("fill-foreground");
    expect(container.querySelector("svg")).toHaveAttribute("role", "group");
  });

  it("offers an accessible HTML table with all twenty-four hours", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    await user.click(screen.getByRole("radio", { name: copy.tableView }));

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.hourBarLabel.replace("{hour}", "00h").replace("{count}", "0"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.hourBarLabel.replace("{hour}", "12h").replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.hourBarLabel.replace("{hour}", "23h").replace("{count}", "0"),
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: copy.hourBarLabel.replace("{hour}", "12h").replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?hour=12", { scroll: false });
  });

  it("exposes the missing-hour reason on the exclusion badge", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    renderReport();

    const summary = copy.hourExcludedSummary.replace("{count}", "1");
    const detail = copy.hourExcluded
      .replace("{count}", "1")
      .replace("{reasons}", `${copy.hourReasons.missingHour} 1`);
    const badge = screen.getByText(summary);

    expect(badge).toHaveAttribute("aria-label", detail);
    await user.hover(badge);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(detail);
  });
});
