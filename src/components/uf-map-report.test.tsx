import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UfMapReport } from "@/components/uf-map-report";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { ufMapResult } from "@/metrics/geo";
import { metricsCase } from "@/metrics/test-fixture";
import { EMPTY_FILTERS, EMPTY_VIEW } from "@/metrics/url";
import { renderWithProviders } from "@/test-utils";

type Handler = (event: unknown) => unknown;

const maps = vi.hoisted(() => ({ instances: [] as unknown[] }));
const replace = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
}));

vi.mock("maplibre-gl", () => {
  class FakeMap {
    options: Record<string, unknown>;
    sources = new Map<string, Record<string, unknown>>();
    layers: Array<Record<string, unknown>> = [];
    handlers: Array<{ type: string; layer?: string; handler: Handler }> = [];
    removed = false;
    addControl = vi.fn();
    setStyle = vi.fn();
    setPaintProperty = vi.fn();
    setLayoutProperty = vi.fn();
    getCanvas = () => document.createElement("canvas");
    isStyleLoaded = () => true;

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
        id,
        setData: vi.fn(),
      };
    }

    queryRenderedFeatures() {
      return [];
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

const geojson = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { uf: "MG", ibgeCode: "31", name: "Minas Gerais" },
      geometry: { type: "Polygon", coordinates: [] },
    },
  ],
};

const cases = [
  metricsCase({ slug: "minas", title: "Caso de Minas", adminLevel1: "MG" }),
  metricsCase({
    slug: "alto-mar",
    caseCode: "9340",
    adminLevel1: null,
    adminLevel2: null,
    ibgeMunicipalityCode: null,
    placeName: null,
    coordinates: null,
    locationPrecision: "UNKNOWN",
  }),
  metricsCase({
    slug: "abroad",
    caseCode: "1016",
    countryCode: "PY",
    adminLevel1: "Asuncion",
    ibgeMunicipalityCode: null,
    coordinates: { latitude: -25.3, longitude: -57.63 },
  }),
];

beforeEach(() => {
  maps.instances.length = 0;
  replace.mockReset();
  push.mockReset();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: true,
      json: async () => geojson,
    })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function renderReport(
  locale: Locale = defaultLocale,
  view = EMPTY_VIEW,
  filters = EMPTY_FILTERS,
) {
  renderWithProviders(
    <TooltipProvider>
      <UfMapReport cases={cases} filters={filters} view={view} />
    </TooltipProvider>,
    locale,
  );
  await waitFor(() => expect(maps.instances).toHaveLength(1));
}

describe.each(locales)("UfMapReport in %s", (locale) => {
  it("shows UF counts, exclusion buckets and the table filter", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(locale).metrics;
    await renderReport(locale);
    const result = ufMapResult(cases);

    expect(screen.getByText(copy.mapTitle)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.mapCoverage
          .replace("{included}", String(result.denominator))
          .replace("{total}", String(result.total)),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/sem UF 1/)).toBeInTheDocument();
    expect(screen.getByText(/fora do Brasil 1/)).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    await user.click(
      screen.getByRole("button", {
        name: copy.mapUfLabel.replace("{uf}", "MG").replace("{count}", "1"),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?uf=MG", { scroll: false });
  });

  it("writes a region click into the URL", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(locale).metrics;
    await renderReport(locale);

    await user.click(
      screen.getByRole("button", {
        name: copy.mapRegionLabel.replace("{region}", copy.regions.sudeste),
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?region=sudeste", { scroll: false });
  });
});

describe("UfMapReport map interactions", () => {
  it("filters by UF when the polygon is clicked", async () => {
    await renderReport();
    const map = maps.instances[0] as {
      fire: (type: string, layer?: string, event?: unknown) => void;
    };
    map.fire("style.load");
    map.fire("click", "uf-fill", {
      features: [{ properties: { uf: "SP" } }],
    });
    expect(replace).toHaveBeenCalledWith("/?uf=SP", { scroll: false });
  });

  it("opens the case wiki when a pin is clicked", async () => {
    await renderReport(defaultLocale, { ...EMPTY_VIEW, geo: "pins" });
    const map = maps.instances[0] as {
      fire: (type: string, layer?: string, event?: unknown) => void;
    };
    map.fire("style.load");
    map.fire("click", "case-pins", {
      features: [{ properties: { slug: "minas" } }],
    });
    expect(push).toHaveBeenCalledWith("/cases/minas");
  });

  it("opens the case wiki from a pin while the choropleth is showing", async () => {
    await renderReport();
    const map = maps.instances[0] as {
      fire: (type: string, layer?: string, event?: unknown) => void;
    };
    map.fire("style.load");
    map.fire("click", "case-pins", {
      features: [{ properties: { slug: "minas" } }],
    });
    expect(push).toHaveBeenCalledWith("/cases/minas");
  });
});
