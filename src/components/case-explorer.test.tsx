import { act, screen, waitFor } from "@testing-library/react";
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
    handlers: Array<{ type: string; handler: () => void }> = [];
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
        this.handlers.push({ type, handler });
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
  handlers: Array<{ type: string; handler: () => void }>;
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

describe("CaseExplorer without cases", () => {
  it("shows the empty state and no timeline", async () => {
    renderWithProviders(<CaseExplorer points={[]} />, "pt-BR");
    await waitFor(() => expect(maps.instances).toHaveLength(1));
    const copy = getDictionary("pt-BR");

    expect(screen.getByText(copy.map.empty.title)).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: copy.timeline.label })).not.toBeInTheDocument();
  });
});
