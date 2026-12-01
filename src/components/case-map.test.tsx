import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CaseMap } from "@/components/case-map";
import { ThemeToggle } from "@/components/theme-toggle";
import { locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import {
  CLUSTER_MAX_ZOOM,
  CLUSTER_RADIUS_PX,
} from "@/map/case-features";
import {
  FIXTURE_FAR,
  FIXTURE_NO_RADIUS,
  FIXTURE_POINTS,
  FIXTURE_SHARED_A,
  FIXTURE_SHARED_B,
} from "@/map/test-fixture";
import { renderWithProviders } from "@/test-utils";

type Handler = (event: unknown) => unknown;

const maps = vi.hoisted(() => ({ instances: [] as unknown[] }));

vi.mock("maplibre-gl", () => {
  class FakeMap {
    options: Record<string, unknown>;
    sources = new Map<string, Record<string, unknown>>();
    layers: Array<Record<string, unknown>> = [];
    handlers: Array<{ type: string; layer?: string; handler: Handler }> = [];
    removed = false;
    setStyle = vi.fn();
    easeTo = vi.fn();
    addControl = vi.fn();
    getCanvas = () => document.createElement("canvas");
    isStyleLoaded = () => true;
    getClusterLeaves = vi.fn();
    getClusterExpansionZoom = vi.fn();

    constructor(options: Record<string, unknown>) {
      this.options = options;
      maps.instances.push(this);
    }

    on(type: string, layerOrHandler: string | Handler, handler?: Handler) {
      this.handlers.push(
        typeof layerOrHandler === "string"
          ? { type, layer: layerOrHandler, handler: handler! }
          : { type, handler: layerOrHandler },
      );
    }

    addSource(id: string, source: Record<string, unknown>) {
      this.sources.set(id, source);
    }

    addLayer(layer: Record<string, unknown>) {
      this.layers.push(layer);
    }

    getSource(id: string) {
      return {
        setData: vi.fn(),
        getClusterLeaves: this.getClusterLeaves,
        getClusterExpansionZoom: this.getClusterExpansionZoom,
        id,
      };
    }

    remove() {
      this.removed = true;
    }

    fire(type: string, layer?: string, event?: unknown) {
      for (const entry of this.handlers) {
        if (entry.type === type && entry.layer === layer) entry.handler(event);
      }
    }
  }

  class NavigationControl {}

  return { Map: FakeMap, NavigationControl };
});

type FakeMapInstance = InstanceType<
  Awaited<typeof import("maplibre-gl")>["Map"]
> & {
  options: Record<string, unknown>;
  sources: Map<string, { data: { features: unknown[] }; cluster?: boolean } & Record<string, unknown>>;
  layers: Array<Record<string, unknown>>;
  removed: boolean;
  fire: (type: string, layer?: string, event?: unknown) => void;
  getClusterLeaves: ReturnType<typeof vi.fn>;
  getClusterExpansionZoom: ReturnType<typeof vi.fn>;
  easeTo: ReturnType<typeof vi.fn>;
};

async function renderMap(points = FIXTURE_POINTS, locale: (typeof locales)[number] = "pt-BR") {
  const view = renderWithProviders(<CaseMap points={points} />, locale);
  await waitFor(() => expect(maps.instances).toHaveLength(1));
  const map = maps.instances[0] as FakeMapInstance;
  act(() => map.fire("style.load"));
  return { ...view, map };
}

beforeEach(() => {
  maps.instances.length = 0;
  localStorage.clear();
});

describe.each(locales)("CaseMap in %s", (locale) => {
  const copy = getDictionary(locale).map;

  it("shows the empty state, and still creates the map, when there are no cases", async () => {
    const { map } = await renderMap([], locale);

    expect(screen.getByText(copy.empty.title)).toBeInTheDocument();
    expect(screen.getByText(copy.empty.description)).toBeInTheDocument();
    expect(map.sources.get("cases")?.data.features).toEqual([]);
  });

  it("hides the empty state when cases exist", async () => {
    await renderMap(FIXTURE_POINTS, locale);

    expect(screen.queryByText(copy.empty.title)).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: copy.label })).toBeInTheDocument();
  });
});

describe("CaseMap layers", () => {
  it("clusters the case source with the shared clustering options", async () => {
    const { map } = await renderMap();

    expect(map.sources.get("cases")).toMatchObject({
      type: "geojson",
      cluster: true,
      clusterRadius: CLUSTER_RADIUS_PX,
      clusterMaxZoom: CLUSTER_MAX_ZOOM,
    });
    expect(map.sources.get("cases")?.data.features).toHaveLength(FIXTURE_POINTS.length);
  });

  it("feeds the uncertainty source one circle per case that has a radius", async () => {
    const { map } = await renderMap();

    expect(map.sources.get("uncertainty")?.data.features).toHaveLength(
      FIXTURE_POINTS.length - 1,
    );
    const layerIds = map.layers.map((layer) => layer.id);
    expect(layerIds).toEqual(
      expect.arrayContaining(["uncertainty-fill", "clusters", "cluster-count", "case-points"]),
    );
  });

  it("translates the map controls and loads the light OpenFreeMap style", async () => {
    const { map } = await renderMap();

    expect(map.options.style).toBe("https://tiles.openfreemap.org/styles/positron");
    expect(map.options.locale).toMatchObject({
      "NavigationControl.ZoomIn": getDictionary("pt-BR").map.controls.zoomIn,
    });
  });

  it("removes the map when the component unmounts", async () => {
    const { map, unmount } = await renderMap();
    unmount();
    expect(map.removed).toBe(true);
  });

  it("restyles the map to light when mounted in dark theme and toggled", async () => {
    localStorage.setItem("theme", "dark");
    renderWithProviders(
      <>
        <ThemeToggle />
        <CaseMap points={FIXTURE_POINTS} />
      </>,
      "pt-BR",
    );
    await waitFor(() => expect(maps.instances).toHaveLength(1));
    const map = maps.instances[0] as FakeMapInstance & { setStyle: ReturnType<typeof vi.fn> };
    expect(map.options.style).toBe("https://tiles.openfreemap.org/styles/dark");

    await userEvent.click(screen.getByRole("button", { name: getDictionary("pt-BR").theme.toggle }));

    expect(map.setStyle).toHaveBeenCalledWith("https://tiles.openfreemap.org/styles/positron");
  });
});

const clickCase = (map: FakeMapInstance, slug: string) =>
  act(() => map.fire("click", "case-points", { features: [{ properties: { slug } }] }));

describe("CaseMap selection", () => {
  const copy = getDictionary("pt-BR").map;

  it("opens a drawer with the case preview and closes on request", async () => {
    const { map } = await renderMap();

    clickCase(map, FIXTURE_FAR.slug);

    const drawer = await screen.findByRole("dialog", { name: FIXTURE_FAR.title });
    expect(within(drawer).getByText(copy.selection.preview)).toBeInTheDocument();
    expect(within(drawer).getByText(copy.precision.STATE_CENTROID)).toBeInTheDocument();
    expect(within(drawer).getByText("250 km")).toBeInTheDocument();
    expect(within(drawer).getByText("Minas Gerais")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: copy.selection.close }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("stays open when interacting with the map outside the drawer", async () => {
    const { map } = await renderMap();

    clickCase(map, FIXTURE_FAR.slug);
    expect(await screen.findByRole("dialog", { name: FIXTURE_FAR.title })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("region", { name: copy.label }));
    expect(screen.getByRole("dialog", { name: FIXTURE_FAR.title })).toBeInTheDocument();
  });

  it("shows a year-only case as the year, never as January", async () => {
    const { map } = await renderMap();

    clickCase(map, FIXTURE_FAR.slug);

    const drawer = await screen.findByRole("dialog");
    expect(within(drawer).getByText("2000")).toBeInTheDocument();
    expect(within(drawer).getByText(copy.datePrecision.YEAR)).toBeInTheDocument();
    expect(drawer).not.toHaveTextContent(/janeiro/i);
  });

  it("shows the full date of an exact-date case", async () => {
    const exact = {
      ...FIXTURE_FAR,
      occurredOn: "2005-07-14",
      datePrecision: "EXACT",
      occurredYear: 2005,
    } as const;
    const { map } = await renderMap([exact]);

    clickCase(map, exact.slug);

    const drawer = await screen.findByRole("dialog");
    expect(within(drawer).getByText("14 de julho de 2005")).toBeInTheDocument();
    expect(within(drawer).getByText(copy.datePrecision.EXACT)).toBeInTheDocument();
  });

  it("says when a case has no radius or place", async () => {
    const { map } = await renderMap();

    clickCase(map, FIXTURE_NO_RADIUS.slug);

    const drawer = await screen.findByRole("dialog");
    expect(within(drawer).getAllByText(copy.selection.noRadius)).toHaveLength(2);
  });

  it("lists the cases of a cluster that cannot split instead of zooming", async () => {
    const { map } = await renderMap();
    map.getClusterLeaves.mockResolvedValue([
      { properties: { slug: FIXTURE_SHARED_A.slug } },
      { properties: { slug: FIXTURE_SHARED_B.slug } },
    ]);

    await act(async () =>
      map.fire("click", "clusters", {
        features: [
          {
            geometry: { type: "Point", coordinates: [-5, -5] },
            properties: { cluster_id: 7, point_count: 2 },
          },
        ],
      }),
    );

    await waitFor(() =>
      expect(screen.getByText(copy.selection.sameLocation)).toBeInTheDocument(),
    );
    expect(screen.getByText(FIXTURE_SHARED_A.title)).toBeInTheDocument();
    expect(screen.getByText(FIXTURE_SHARED_B.title)).toBeInTheDocument();
    expect(map.easeTo).not.toHaveBeenCalled();
  });

  it("zooms into a cluster whose cases are in different places", async () => {
    const { map } = await renderMap();
    map.getClusterLeaves.mockResolvedValue([
      { properties: { slug: FIXTURE_FAR.slug } },
      { properties: { slug: FIXTURE_SHARED_A.slug } },
    ]);
    map.getClusterExpansionZoom.mockResolvedValue(9);

    await act(async () =>
      map.fire("click", "clusters", {
        features: [
          {
            geometry: { type: "Point", coordinates: [5, 5] },
            properties: { cluster_id: 3, point_count: 2 },
          },
        ],
      }),
    );

    await waitFor(() =>
      expect(map.easeTo).toHaveBeenCalledWith({ center: [5, 5], zoom: 9 }),
    );
  });
});
