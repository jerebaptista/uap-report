import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BrazilUfMap } from "@/components/brazil-uf-map";
import { ThemeProvider } from "@/components/theme-provider";
import { UfMapReport } from "@/components/uf-map-report";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { I18nProvider } from "@/i18n/provider";
import { ufMapResult } from "@/metrics/geo";
import { metricsCase } from "@/metrics/test-fixture";
import { EMPTY_FILTERS, EMPTY_VIEW } from "@/metrics/url";
import { renderWithProviders } from "@/test-utils";

type Handler = (event: unknown) => unknown;

const maps = vi.hoisted(() => ({ instances: [] as unknown[] }));
const themeState = vi.hoisted(() => ({ resolvedTheme: "light" }));
const replace = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
}));

vi.mock("next-themes", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next-themes")>();
  return {
    ...actual,
    useTheme: () => ({
      resolvedTheme: themeState.resolvedTheme,
      setTheme: (next: string) => {
        themeState.resolvedTheme = next;
      },
    }),
  };
});

vi.mock("maplibre-gl", () => {
  class FakeMap {
    options: Record<string, unknown>;
    sources = new Map<string, Record<string, unknown>>();
    layers: Array<Record<string, unknown>> = [];
    handlers: Array<{ type: string; layer?: string; handler: Handler; once?: boolean }> = [];
    removed = false;
    styleLoaded = true;
    renderedFeatures: unknown[] = [];
    addControl = vi.fn();
    setPaintProperty = vi.fn();
    setLayoutProperty = vi.fn();
    getCanvas = () => document.createElement("canvas");
    isStyleLoaded = () => this.styleLoaded;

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

    once(type: string, handler: Handler) {
      this.handlers.push({ type, handler, once: true });
    }

    setStyle = vi.fn((style: Record<string, unknown>) => {
      this.options.style = style;
      this.sources.clear();
      this.layers = [];
      this.styleLoaded = false;
    });

    addSource(id: string, source: Record<string, unknown>) {
      this.sources.set(id, { ...source });
    }

    addLayer(layer: Record<string, unknown>) {
      this.layers.push(layer);
    }

    getSource(id: string) {
      const source = this.sources.get(id);
      if (!source) return undefined;
      return {
        id,
        setData: (data: unknown) => {
          source.data = data;
        },
      };
    }

    getLayer(id: string) {
      return this.layers.find((layer) => layer.id === id);
    }

    queryRenderedFeatures() {
      return this.renderedFeatures;
    }

    remove() {
      this.removed = true;
    }

    fire(type: string, layer?: string, event?: unknown) {
      const pending = [...this.handlers];
      for (const entry of pending) {
        if (entry.type !== type) continue;
        if (layer !== undefined && entry.layer !== layer) continue;
        if (layer === undefined && entry.layer !== undefined) continue;
        entry.handler(event);
        if (entry.once) {
          this.handlers = this.handlers.filter((item) => item !== entry);
        }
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

const minas = metricsCase({ slug: "minas", title: "Caso de Minas", adminLevel1: "MG" });
const neighbor = metricsCase({
  slug: "vizinho",
  title: "Caso vizinho",
  adminLevel1: "MG",
});
const noUf = metricsCase({
  slug: "alto-mar",
  caseCode: "9340",
  adminLevel1: null,
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: null,
  coordinates: null,
  locationPrecision: "UNKNOWN",
});
const abroad = metricsCase({
  slug: "abroad",
  caseCode: "1016",
  countryCode: "PY",
  adminLevel1: "Asuncion",
  ibgeMunicipalityCode: null,
  coordinates: { latitude: -25.3, longitude: -57.63 },
});
const noPin = metricsCase({
  slug: "no-pin",
  title: "Caso sem ponto",
  adminLevel1: "SP",
  coordinates: null,
  locationPrecision: "UNKNOWN",
});
const pinWithoutUf = metricsCase({
  slug: "open-sea",
  title: "Caso no mar",
  adminLevel1: null,
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: null,
  locationPrecision: "UNKNOWN",
});

const cases = [minas, noUf, abroad];
const mixedCases = [minas, neighbor, noUf, abroad, noPin, pinWithoutUf];

beforeEach(() => {
  maps.instances.length = 0;
  themeState.resolvedTheme = "light";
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
  reportCases = cases,
) {
  const rendered = renderWithProviders(
    <TooltipProvider>
      <UfMapReport cases={reportCases} filters={filters} view={view} />
    </TooltipProvider>,
    locale,
  );
  await waitFor(() => expect(maps.instances).toHaveLength(1));
  return rendered;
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
    expect(screen.queryByText(/sem coordenada/)).not.toBeInTheDocument();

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

  it("keeps a counted case out of the active exclusion summary", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(locale).metrics;
    await renderReport(locale, EMPTY_VIEW, EMPTY_FILTERS, mixedCases);

    expect(screen.getByText(/sem UF 2/)).toBeInTheDocument();
    expect(screen.getByText(/fora do Brasil 1/)).toBeInTheDocument();
    expect(screen.queryByText(/sem coordenada/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.getByText(/3 de fora: sem UF 2, fora do Brasil 1/)).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: copy.geo.pins }));
    expect(replace).toHaveBeenCalledWith("/?geo=pins", { scroll: false });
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

  it("writes uf when a state is clicked in pins mode", async () => {
    await renderReport(defaultLocale, { ...EMPTY_VIEW, geo: "pins" });
    const map = maps.instances[0] as {
      fire: (type: string, layer?: string, event?: unknown) => void;
    };
    map.fire("style.load");
    map.fire("click", "uf-fill", {
      features: [{ properties: { uf: "MG" } }],
    });
    expect(replace).toHaveBeenCalledWith("/?uf=MG&geo=pins", { scroll: false });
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

  it("lists every case stacked on the same coordinate", async () => {
    const copy = getDictionary(defaultLocale).metrics;
    await renderReport(defaultLocale, { ...EMPTY_VIEW, geo: "pins" }, EMPTY_FILTERS, [
      minas,
      neighbor,
    ]);
    const map = maps.instances[0] as {
      fire: (type: string, layer?: string, event?: unknown) => void;
      renderedFeatures: unknown[];
    };
    map.fire("style.load");
    map.renderedFeatures = [
      { properties: { slug: "minas" } },
      { properties: { slug: "vizinho" } },
    ];
    act(() => {
      map.fire("click", "case-pins", {
        features: [{ properties: { slug: "minas" } }],
      });
    });
    expect(push).not.toHaveBeenCalled();
    expect(await screen.findByRole("dialog", { name: copy.mapStackedTitle })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Caso de Minas" })).toHaveAttribute(
      "href",
      "/cases/minas",
    );
    expect(screen.getByRole("link", { name: "Caso vizinho" })).toHaveAttribute(
      "href",
      "/cases/vizinho",
    );
  });

  it("lists every case at the clicked coordinate when only the top pin is returned", async () => {
    const copy = getDictionary(defaultLocale).metrics;
    const elsewhere = metricsCase({
      slug: "longe",
      title: "Caso longe",
      coordinates: { latitude: -23.55, longitude: -46.63 },
    });
    await renderReport(defaultLocale, { ...EMPTY_VIEW, geo: "pins" }, EMPTY_FILTERS, [
      minas,
      neighbor,
      elsewhere,
    ]);
    const map = maps.instances[0] as {
      fire: (type: string, layer?: string, event?: unknown) => void;
      sources: Map<
        string,
        { data?: { features: Array<{ geometry: { coordinates: number[] }; properties: { slug?: string } }> } }
      >;
    };
    map.fire("style.load");
    act(() => {
      map.fire("click", "case-pins", {
        point: { x: 120, y: 80 },
        features: [{ properties: { slug: "minas" } }],
      });
    });
    expect(push).not.toHaveBeenCalled();
    expect(await screen.findByRole("dialog", { name: copy.mapStackedTitle })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Caso de Minas" })).toHaveAttribute(
      "href",
      "/cases/minas",
    );
    expect(screen.getByRole("link", { name: "Caso vizinho" })).toHaveAttribute(
      "href",
      "/cases/vizinho",
    );
    expect(screen.queryByRole("link", { name: "Caso longe" })).not.toBeInTheDocument();
    expect(
      map.sources.get("pins")?.data?.features.map((feature) => feature.geometry.coordinates),
    ).toEqual([
      [-45.43, -21.55],
      [-45.43, -21.55],
      [-46.63, -23.55],
    ]);
  });

  it.each(locales)("lists stacked cases in %s", async (locale) => {
    const copy = getDictionary(locale).metrics;
    await renderReport(locale, { ...EMPTY_VIEW, geo: "pins" }, EMPTY_FILTERS, [minas, neighbor]);
    const map = maps.instances[0] as {
      fire: (type: string, layer?: string, event?: unknown) => void;
    };
    map.fire("style.load");
    act(() => {
      map.fire("click", "case-pins", {
        features: [{ properties: { slug: "minas" } }],
      });
    });
    expect(await screen.findByRole("dialog", { name: copy.mapStackedTitle })).toBeInTheDocument();
    expect(screen.getByText(copy.mapStackedDescription)).toBeInTheDocument();
  });

  it("returns focus to the map after the stacked list closes", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    await renderReport(defaultLocale, { ...EMPTY_VIEW, geo: "pins" }, EMPTY_FILTERS, [
      minas,
      neighbor,
    ]);
    const map = maps.instances[0] as {
      fire: (type: string, layer?: string, event?: unknown) => void;
    };
    map.fire("style.load");
    act(() => {
      map.fire("click", "case-pins", {
        features: [{ properties: { slug: "minas" } }],
      });
    });
    expect(await screen.findByRole("dialog", { name: copy.mapStackedTitle })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: copy.mapCloseStacked }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: copy.mapStackedTitle })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("region", { name: copy.mapPinLabel })).toHaveFocus();
  });

  it("closes the stacked list when the map moves", async () => {
    const copy = getDictionary(defaultLocale).metrics;
    await renderReport(defaultLocale, { ...EMPTY_VIEW, geo: "pins" }, EMPTY_FILTERS, [
      minas,
      neighbor,
    ]);
    const map = maps.instances[0] as {
      fire: (type: string, layer?: string, event?: unknown) => void;
    };
    map.fire("style.load");
    act(() => {
      map.fire("click", "case-pins", {
        features: [{ properties: { slug: "minas" } }],
      });
    });
    expect(await screen.findByRole("dialog", { name: copy.mapStackedTitle })).toBeInTheDocument();
    act(() => {
      map.fire("move");
    });
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: copy.mapStackedTitle })).not.toBeInTheDocument(),
    );
  });

  it("does not reopen the stacked list after switching to the table and back", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    await renderReport(defaultLocale, { ...EMPTY_VIEW, geo: "pins" }, EMPTY_FILTERS, [
      minas,
      neighbor,
    ]);
    const map = maps.instances[0] as {
      fire: (type: string, layer?: string, event?: unknown) => void;
    };
    map.fire("style.load");
    act(() => {
      map.fire("click", "case-pins", {
        features: [{ properties: { slug: "minas" } }],
      });
    });
    expect(await screen.findByRole("dialog", { name: copy.mapStackedTitle })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.queryByRole("dialog", { name: copy.mapStackedTitle })).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: copy.chartView }));
    expect(screen.queryByRole("dialog", { name: copy.mapStackedTitle })).not.toBeInTheDocument();
  });
});

describe("UfMapReport mode exclusions", () => {
  it("matches exclusion counts and reasons to UF mode and pin mode", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    const slice = [minas, noPin, abroad];
    const rendered = await renderReport(
      defaultLocale,
      EMPTY_VIEW,
      EMPTY_FILTERS,
      slice,
    );

    expect(screen.getByText(/fora do Brasil 1/)).toBeInTheDocument();
    expect(screen.queryByText(/sem coordenada/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.getByText("1 de fora: fora do Brasil 1")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.mapUfLabel.replace("{uf}", "SP").replace("{count}", "1"),
      }),
    ).toBeInTheDocument();

    rendered.rerender(
      <ThemeProvider attribute="class" defaultTheme="light">
        <I18nProvider locale={defaultLocale} dictionary={getDictionary(defaultLocale)}>
          <TooltipProvider>
            <UfMapReport
              cases={slice}
              filters={EMPTY_FILTERS}
              view={{ ...EMPTY_VIEW, geo: "pins" }}
            />
          </TooltipProvider>
        </I18nProvider>
      </ThemeProvider>,
    );

    expect(screen.getByText(/sem coordenada 1/)).toBeInTheDocument();
    expect(screen.queryByText(/fora do Brasil/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.getByText("1 de fora: sem coordenada 1")).toBeInTheDocument();
  });
});

describe("UfMapReport pin exclusions", () => {
  it("uses pin reasons and keeps a located case without UF on the pin map", async () => {
    const user = userEvent.setup();
    const copy = getDictionary(defaultLocale).metrics;
    await renderReport(defaultLocale, { ...EMPTY_VIEW, geo: "pins" }, EMPTY_FILTERS, mixedCases);

    expect(screen.getByText(/sem coordenada 2/)).toBeInTheDocument();
    expect(screen.queryByText(/sem UF/)).not.toBeInTheDocument();
    expect(screen.queryByText(/fora do Brasil/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: copy.tableView }));
    expect(screen.getByText("2 de fora: sem coordenada 2")).toBeInTheDocument();
  });
});

describe("UfMapReport map load error", () => {
  it("shows a table hint when the UF mesh fails to load", async () => {
    const copy = getDictionary(defaultLocale).metrics;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network");
      }),
    );
    renderWithProviders(
      <TooltipProvider>
        <UfMapReport cases={cases} filters={EMPTY_FILTERS} view={EMPTY_VIEW} />
      </TooltipProvider>,
      defaultLocale,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(copy.mapLoadError);
    expect(maps.instances).toHaveLength(0);
  });
});

describe("BrazilUfMap style load", () => {
  it("applies a theme change after the style finishes loading", async () => {
    const result = ufMapResult(cases);
    const rendered = renderWithProviders(
      <BrazilUfMap
        buckets={result.buckets}
        pins={result.pins}
        geo="uf"
        selectedUfs={[]}
        onSelectUf={() => {}}
        onOpenPins={() => {}}
      />,
      defaultLocale,
    );
    await waitFor(() => expect(maps.instances).toHaveLength(1));
    const map = maps.instances[0] as {
      styleLoaded: boolean;
      setStyle: ReturnType<typeof vi.fn>;
      setPaintProperty: ReturnType<typeof vi.fn>;
      fire: (type: string) => void;
    };
    map.styleLoaded = false;
    themeState.resolvedTheme = "dark";
    rendered.rerender(
      <ThemeProvider attribute="class" defaultTheme="light">
        <I18nProvider locale={defaultLocale} dictionary={getDictionary(defaultLocale)}>
          <BrazilUfMap
            buckets={result.buckets}
            pins={result.pins}
            geo="uf"
            selectedUfs={[]}
            onSelectUf={() => {}}
            onOpenPins={() => {}}
          />
        </I18nProvider>
      </ThemeProvider>,
    );

    expect(map.setStyle).toHaveBeenCalled();
    map.styleLoaded = true;
    map.fire("style.load");
    expect(map.setPaintProperty).toHaveBeenCalledWith("case-pins", "circle-color", "#80c6aa");
  });

  it("reapplies the latest filter and view when the style finishes loading", async () => {
    const initial = ufMapResult(cases);
    const nextCases = [minas, neighbor];
    const next = ufMapResult(nextCases);
    const rendered = renderWithProviders(
      <BrazilUfMap
        buckets={initial.buckets}
        pins={initial.pins}
        geo="uf"
        selectedUfs={[]}
        onSelectUf={() => {}}
        onOpenPins={() => {}}
      />,
      defaultLocale,
    );
    await waitFor(() => expect(maps.instances).toHaveLength(1));
    const map = maps.instances[0] as {
      styleLoaded: boolean;
      sources: Map<string, { data?: { features: Array<{ properties: { uf?: string; count?: number; slug?: string } }> } }>;
      setPaintProperty: ReturnType<typeof vi.fn>;
      fire: (type: string) => void;
    };
    map.styleLoaded = false;
    rendered.rerender(
      <ThemeProvider attribute="class" defaultTheme="light">
        <I18nProvider locale={defaultLocale} dictionary={getDictionary(defaultLocale)}>
          <BrazilUfMap
            buckets={next.buckets}
            pins={next.pins}
            geo="pins"
            selectedUfs={["MG"]}
            onSelectUf={() => {}}
            onOpenPins={() => {}}
          />
        </I18nProvider>
      </ThemeProvider>,
    );

    map.styleLoaded = true;
    map.fire("style.load");
    const ufData = map.sources.get("ufs")?.data;
    expect(ufData?.features[0]?.properties.count).toBe(2);
    expect(map.sources.get("pins")?.data?.features.map((feature) => feature.properties.slug)).toEqual([
      "minas",
      "vizinho",
    ]);
    expect(map.setPaintProperty).toHaveBeenCalledWith("uf-fill", "fill-color", "#e9e7e2");
  });
});
