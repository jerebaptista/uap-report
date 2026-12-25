"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import type { FeatureCollection } from "geojson";
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  MapLayerMouseEvent,
} from "maplibre-gl";
import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

import { useI18n } from "@/i18n/provider";
import type { SeriesBucket } from "@/metrics/aggregate";
import { colorLevel, type MapPin, UF_GEOJSON_PATH } from "@/metrics/geo";
import type { GeoView } from "@/metrics/url";

type MapTheme = "light" | "dark";

const BRAZIL_BOUNDS: [[number, number], [number, number]] = [
  [-74.0, -33.8],
  [-34.7, 5.3],
];

const UF_SOURCE = "ufs";
const PIN_SOURCE = "pins";
const UF_FILL = "uf-fill";
const UF_LINE = "uf-line";
const PIN_LAYER = "case-pins";

const COLORS: Record<
  MapTheme,
  {
    background: string;
    line: string;
    pin: string;
    halo: string;
    fills: [string, string, string, string, string];
  }
> = {
  light: {
    background: "#faf9f6",
    line: "#202732",
    pin: "#3e7960",
    halo: "#ffffff",
    fills: ["#e9e7e2", "#c4ded3", "#93c8b1", "#5bae8a", "#3b7d60"],
  },
  dark: {
    background: "#0f1419",
    line: "#eeece7",
    pin: "#80c6aa",
    halo: "#171e26",
    fills: ["#2f3741", "#3c5d4f", "#49836a", "#57a888", "#80c6aa"],
  },
};

function toMapTheme(resolvedTheme: string | undefined): MapTheme {
  return resolvedTheme === "dark" ? "dark" : "light";
}

function blankStyle(theme: MapTheme) {
  return {
    version: 8 as const,
    sources: {},
    layers: [
      {
        id: "background",
        type: "background" as const,
        paint: { "background-color": COLORS[theme].background },
      },
    ],
  };
}

function ufCollection(
  geojson: FeatureCollection,
  buckets: SeriesBucket[],
): FeatureCollection {
  const counts = new Map(buckets.map((bucket) => [bucket.key, bucket.count]));
  const maxCount = buckets.reduce((max, bucket) => Math.max(max, bucket.count), 0);
  return {
    type: "FeatureCollection",
    features: geojson.features.map((feature) => {
      const uf = String(feature.properties?.uf ?? "");
      const count = counts.get(uf) ?? 0;
      return {
        ...feature,
        properties: {
          ...feature.properties,
          uf,
          count,
          level: colorLevel(count, maxCount),
        },
      };
    }),
  };
}

function pinCollection(pins: MapPin[]): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: pins.map((pin) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [pin.longitude, pin.latitude] },
      properties: { slug: pin.slug, title: pin.title },
    })),
  };
}

function fillColor(theme: MapTheme, geo: GeoView) {
  if (geo === "pins") return COLORS[theme].fills[0];
  return [
    "match",
    ["get", "level"],
    1,
    COLORS[theme].fills[1],
    2,
    COLORS[theme].fills[2],
    3,
    COLORS[theme].fills[3],
    4,
    COLORS[theme].fills[4],
    COLORS[theme].fills[0],
  ];
}

export function BrazilUfMap({
  buckets,
  pins,
  geo,
  selectedUfs,
  onSelectUf,
  onOpenCase,
}: {
  buckets: SeriesBucket[];
  pins: MapPin[];
  geo: GeoView;
  selectedUfs: readonly string[];
  onSelectUf: (uf: string) => void;
  onOpenCase: (slug: string) => void;
}) {
  const { dictionary } = useI18n();
  const { resolvedTheme } = useTheme();
  const theme = toMapTheme(resolvedTheme);
  const copy = dictionary.metrics;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const geojsonRef = useRef<FeatureCollection | null>(null);
  const latest = useRef({
    buckets,
    pins,
    geo,
    selectedUfs,
    theme,
    onSelectUf,
    onOpenCase,
  });

  useEffect(() => {
    latest.current = {
      buckets,
      pins,
      geo,
      selectedUfs,
      theme,
      onSelectUf,
      onOpenCase,
    };
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let map: MapLibreMap | undefined;

    Promise.all([
      import("maplibre-gl"),
      fetch(UF_GEOJSON_PATH).then((response) => {
        if (!response.ok) throw new Error("uf geojson");
        return response.json() as Promise<FeatureCollection>;
      }),
    ]).then(([{ Map: MapConstructor, NavigationControl }, geojson]) => {
      if (cancelled) return;
      geojsonRef.current = geojson;
      const initial = latest.current;
      const created = new MapConstructor({
        container,
        style: blankStyle(initial.theme),
        bounds: BRAZIL_BOUNDS,
        fitBoundsOptions: { padding: 16 },
        attributionControl: false,
      });
      map = created;
      mapRef.current = created;
      created.addControl(new NavigationControl({ showCompass: false }), "top-right");

      const paint = () => {
        const current = latest.current;
        const sourceGeojson = geojsonRef.current;
        if (!sourceGeojson) return;
        const colors = COLORS[current.theme];
        if (!created.getSource(UF_SOURCE)) {
          created.addSource(UF_SOURCE, {
            type: "geojson",
            data: ufCollection(sourceGeojson, current.buckets),
          });
          created.addSource(PIN_SOURCE, {
            type: "geojson",
            data: pinCollection(current.pins),
          });
          created.addLayer({
            id: UF_FILL,
            type: "fill",
            source: UF_SOURCE,
            paint: {
              "fill-color": fillColor(current.theme, current.geo) as never,
              "fill-opacity": 0.92,
            },
          });
          created.addLayer({
            id: UF_LINE,
            type: "line",
            source: UF_SOURCE,
            paint: {
              "line-color": colors.line,
              "line-width": [
                "case",
                ["in", ["get", "uf"], ["literal", [...current.selectedUfs]]],
                2.5,
                0.8,
              ],
            },
          });
          created.addLayer({
            id: PIN_LAYER,
            type: "circle",
            source: PIN_SOURCE,
            layout: { visibility: "visible" },
            paint: {
              "circle-radius": 6,
              "circle-color": colors.pin,
              "circle-stroke-width": 2,
              "circle-stroke-color": colors.halo,
            },
          });
          return;
        }
        (created.getSource(UF_SOURCE) as GeoJSONSource).setData(
          ufCollection(sourceGeojson, current.buckets),
        );
        (created.getSource(PIN_SOURCE) as GeoJSONSource).setData(
          pinCollection(current.pins),
        );
        created.setPaintProperty(
          UF_FILL,
          "fill-color",
          fillColor(current.theme, current.geo) as never,
        );
        created.setPaintProperty(UF_LINE, "line-color", colors.line);
        created.setPaintProperty(UF_LINE, "line-width", [
          "case",
          ["in", ["get", "uf"], ["literal", [...current.selectedUfs]]],
          2.5,
          0.8,
        ]);
        created.setLayoutProperty(PIN_LAYER, "visibility", "visible");
        created.setPaintProperty(PIN_LAYER, "circle-color", colors.pin);
        created.setPaintProperty(PIN_LAYER, "circle-stroke-color", colors.halo);
        created.setPaintProperty("background", "background-color", colors.background);
      };

      created.on("style.load", paint);

      created.on("click", UF_FILL, (event: MapLayerMouseEvent) => {
        if (latest.current.geo !== "uf") return;
        const pinHits = created.queryRenderedFeatures(event.point, { layers: [PIN_LAYER] });
        if (pinHits.length > 0) return;
        const uf = event.features?.[0]?.properties?.uf;
        if (typeof uf === "string" && uf !== "") latest.current.onSelectUf(uf);
      });
      created.on("click", PIN_LAYER, (event: MapLayerMouseEvent) => {
        const slug = event.features?.[0]?.properties?.slug;
        if (typeof slug === "string" && slug !== "") latest.current.onOpenCase(slug);
      });
      for (const layer of [UF_FILL, PIN_LAYER]) {
        created.on("mouseenter", layer, () => {
          created.getCanvas().style.cursor = "pointer";
        });
        created.on("mouseleave", layer, () => {
          created.getCanvas().style.cursor = "";
        });
      }
    });

    return () => {
      cancelled = true;
      mapRef.current = null;
      map?.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const geojson = geojsonRef.current;
    if (!map || !geojson || !map.isStyleLoaded()) return;
    map.setStyle(blankStyle(theme));
  }, [theme]);

  useEffect(() => {
    const map = mapRef.current;
    const geojson = geojsonRef.current;
    if (!map || !geojson || !map.isStyleLoaded()) return;
    const ufSource = map.getSource(UF_SOURCE) as GeoJSONSource | undefined;
    const pinSource = map.getSource(PIN_SOURCE) as GeoJSONSource | undefined;
    ufSource?.setData(ufCollection(geojson, buckets));
    pinSource?.setData(pinCollection(pins));
    map.setPaintProperty(UF_FILL, "fill-color", fillColor(theme, geo) as never);
    map.setLayoutProperty(PIN_LAYER, "visibility", "visible");
    map.setPaintProperty(UF_LINE, "line-width", [
      "case",
      ["in", ["get", "uf"], ["literal", [...selectedUfs]]],
      2.5,
      0.8,
    ]);
  }, [buckets, pins, geo, selectedUfs, theme]);

  return (
    <div
      ref={containerRef}
      className="relative min-h-[28rem] w-full overflow-hidden rounded-2xl"
      role="region"
      aria-label={geo === "pins" ? copy.mapPinLabel : copy.mapCanvasLabel}
    />
  );
}
