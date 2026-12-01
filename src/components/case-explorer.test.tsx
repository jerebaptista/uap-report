import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CaseExplorer } from "@/components/case-explorer";
import { locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { FIXTURE_FAR, FIXTURE_NEARBY_A, FIXTURE_NEARBY_B } from "@/map/test-fixture";
import { renderWithProviders } from "@/test-utils";

type Source = { data: { features: Array<{ properties: { slug: string } }> } };

const maps = vi.hoisted(() => ({ instances: [] as unknown[] }));

vi.mock("maplibre-gl", () => {
  class FakeMap {
    sources = new Map<string, Source>();
    handlers: Array<{ type: string; layer?: string; handler: (event?: unknown) => void }> = [];
    setData = vi.fn((id: string, data: Source["data"]) => {
      this.sources.set(id, { ...this.sources.get(id), data });
    });
    constructor() {
      maps.instances.push(this);
    }
    on(type: string, layerOrHandler: unknown, handler?: () => void) {
      if (typeof layerOrHandler === "function") {
        this.handlers.push({ type, handler: layerOrHandler as () => void });
      } else if (handler) {
        this.handlers.push({ type, layer: layerOrHandler as string, handler });
      }
    }
    addControl() {}
    addLayer() {}
    addSource(id: string, source: Source) {
      this.sources.set(id, source);
    }
    getSource(id: string) {
      return { setData: (data: Source["data"]) => this.setData(id, data) };
    }
    isStyleLoaded() {
      return true;
    }
    getCanvas() {
      return document.createElement("canvas");
    }
    remove() {}
  }
  return { Map: FakeMap, NavigationControl: class {} };
});

// Synthetic cases in three distinct years; the year-only one has a January anchor date.
const early = {
  ...FIXTURE_NEARBY_A,
  occurredOn: "1990-01-01",
  datePrecision: "YEAR",
  occurredYear: 1990,
} as const;
const middle = {
  ...FIXTURE_NEARBY_B,
  occurredOn: "2000-06-10",
  datePrecision: "EXACT",
  occurredYear: 2000,
} as const;
const late = {
  ...FIXTURE_FAR,
  occurredOn: "2010-01-01",
  datePrecision: "YEAR",
  occurredYear: 2010,
} as const;

type FakeMapInstance = {
  sources: Map<string, Source>;
  handlers: Array<{ type: string; layer?: string; handler: (event?: unknown) => void }>;
};

async function renderExplorer(locale: (typeof locales)[number]) {
  renderWithProviders(<CaseExplorer points={[early, middle, late]} />, locale);
  await waitFor(() => expect(maps.instances).toHaveLength(1));
  const map = maps.instances[0] as FakeMapInstance;
  act(() => map.handlers.find((entry) => entry.type === "style.load")?.handler());
  return map;
}

const mapSlugs = (map: FakeMapInstance) =>
  map.sources.get("cases")?.data.features.map((feature) => feature.properties.slug);

beforeEach(() => {
  maps.instances.length = 0;
});

describe.each(locales)("CaseExplorer in %s", (locale) => {
  const copy = getDictionary(locale).timeline;

  it("shows every case and the full year range at first", async () => {
    const map = await renderExplorer(locale);

    expect(mapSlugs(map)).toHaveLength(3);
    expect(screen.getByRole("group", { name: copy.label })).toBeInTheDocument();
    expect(screen.getByText("1990 a 2010")).toBeInTheDocument();
    expect(screen.getByText("3 de 3 casos no período")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: copy.startYear })).toHaveAttribute(
      "aria-valuenow",
      "1990",
    );
    expect(screen.getByRole("slider", { name: copy.endYear })).toHaveAttribute(
      "aria-valuenow",
      "2010",
    );
  });

  it("filters the map by the selected years and restores it on reset", async () => {
    const user = userEvent.setup();
    const map = await renderExplorer(locale);

    const end = screen.getByRole("slider", { name: copy.endYear });
    end.focus();
    await user.keyboard("{ArrowLeft>10/}");

    expect(screen.getByText("1990 a 2000")).toBeInTheDocument();
    expect(screen.getByText("2 de 3 casos no período")).toBeInTheDocument();
    expect(mapSlugs(map)).toEqual([early.slug, middle.slug]);

    await user.click(screen.getByRole("button", { name: copy.reset }));

    expect(mapSlugs(map)).toHaveLength(3);
    expect(screen.getByText("1990 a 2010")).toBeInTheDocument();
  });

  it("keeps a year-only case when the range starts in its year", async () => {
    const user = userEvent.setup();
    const map = await renderExplorer(locale);

    const start = screen.getByRole("slider", { name: copy.startYear });
    start.focus();
    await user.keyboard("{ArrowRight>10/}");

    expect(screen.getByText("2000 a 2010")).toBeInTheDocument();
    expect(mapSlugs(map)).toEqual([middle.slug, late.slug]);
  });
});

describe("CaseExplorer search and filters", () => {
  const copy = getDictionary("pt-BR");
  const search = () => screen.getByRole("searchbox", { name: copy.search.label });

  it("searches cases by city name and shows the matching count", async () => {
    const user = userEvent.setup();
    const map = await renderExplorer("pt-BR");

    await user.type(search(), "teste BETA");

    expect(mapSlugs(map)).toEqual([middle.slug]);
    expect(screen.getByText("1 de 1 casos no período")).toBeInTheDocument();
  });

  it("shows a Portuguese empty state, not an error, when no city matches, and clears it", async () => {
    const user = userEvent.setup();
    const map = await renderExplorer("pt-BR");

    await user.type(search(), "cidade que nao existe");

    expect(mapSlugs(map)).toEqual([]);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(copy.map.noResults.title);
    expect(status).toHaveTextContent(copy.map.noResults.description);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText(copy.map.empty.title)).not.toBeInTheDocument();

    await user.click(within(status).getByRole("button", { name: copy.map.noResults.clear }));

    expect(search()).toHaveValue("");
    expect(mapSlugs(map)).toHaveLength(3);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("does not show the search empty state on a timeline-only gap and keeps the period on clear", async () => {
    const user = userEvent.setup();
    const map = await renderExplorer("pt-BR");

    const start = screen.getByRole("slider", { name: copy.timeline.startYear });
    const end = screen.getByRole("slider", { name: copy.timeline.endYear });
    start.focus();
    await user.keyboard("{ArrowRight>2/}");
    end.focus();
    await user.keyboard("{ArrowLeft>15/}");

    expect(screen.getByText("1992 a 1995")).toBeInTheDocument();
    expect(mapSlugs(map)).toEqual([]);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await user.type(search(), "alfa");
    expect(screen.getByRole("status")).toBeInTheDocument();

    await user.click(
      within(screen.getByRole("search")).getByRole("button", { name: copy.filters.clear }),
    );
    expect(search()).toHaveValue("");
    expect(screen.getByText("1992 a 1995")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("filters by state, and offers only states that have cases", async () => {
    const user = userEvent.setup();
    const map = await renderExplorer("pt-BR");

    await user.click(screen.getByRole("button", { name: copy.filters.state }));
    expect(screen.getAllByRole("menuitemradio").map((item) => item.textContent)).toEqual([
      copy.filters.allStates,
      "MG",
      "SP",
    ]);
    await user.click(screen.getByRole("menuitemradio", { name: "SP" }));

    expect(mapSlugs(map)).toEqual([middle.slug]);
    expect(screen.getByRole("button", { name: `${copy.filters.state}: SP` })).toBeInTheDocument();
  });

  it("filters by date precision and by location precision", async () => {
    const user = userEvent.setup();
    const map = await renderExplorer("pt-BR");

    await user.click(screen.getByRole("button", { name: copy.filters.datePrecision }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: copy.map.datePrecision.YEAR }));
    expect(mapSlugs(map)).toEqual([early.slug, late.slug]);
    await user.keyboard("{Escape}");

    await user.click(screen.getByRole("button", { name: `${copy.filters.datePrecision} (1)` }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: copy.map.datePrecision.YEAR }));
    await user.keyboard("{Escape}");

    await user.click(screen.getByRole("button", { name: copy.filters.locationPrecision }));
    await user.click(
      screen.getByRole("menuitemcheckbox", { name: copy.map.precision.STATE_CENTROID }),
    );
    expect(mapSlugs(map)).toEqual([late.slug]);
  });

  it("closes the drawer of a case that the search filters out", async () => {
    const user = userEvent.setup();
    const map = (await renderExplorer("pt-BR")) as FakeMapInstance;

    act(() =>
      map.handlers
        .find((entry) => entry.type === "click" && entry.layer === "case-points")
        ?.handler({ features: [{ properties: { slug: middle.slug } }] }),
    );
    expect(await screen.findByRole("dialog", { name: middle.title })).toBeInTheDocument();

    await user.type(search(), "gama");

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("offers the same controls in European Portuguese", async () => {
    await renderExplorer("pt-PT");
    const ptPT = getDictionary("pt-PT");

    expect(screen.getByRole("searchbox", { name: ptPT.search.label })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: ptPT.filters.state })).toBeInTheDocument();
  });
});

describe("CaseExplorer without cases", () => {
  it("shows the empty state and no timeline", async () => {
    renderWithProviders(<CaseExplorer points={[]} />, "pt-BR");
    await waitFor(() => expect(maps.instances).toHaveLength(1));
    const copy = getDictionary("pt-BR");

    expect(screen.getByText(copy.map.empty.title)).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: copy.timeline.label })).not.toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  });
});
