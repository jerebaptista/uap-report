"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { MapPinIcon, SearchXIcon, XIcon } from "lucide-react";
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  MapLayerMouseEvent,
} from "maplibre-gl";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { MapPoint } from "@/domain";
import { useI18n } from "@/i18n/provider";
import {
  CLUSTER_MAX_ZOOM,
  CLUSTER_RADIUS_PX,
  formatUncertaintyRadius,
  shareExactPosition,
  toCaseFeatureCollection,
  toUncertaintyFeatureCollection,
} from "@/map/case-features";
import { formatCaseDate, formatCasePlace } from "@/map/case-preview";

type MapTheme = "light" | "dark";

const STYLE_URLS: Record<MapTheme, string> = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

// Initial frame over Brazil; the base map itself is global.
const INITIAL_CENTER: [number, number] = [-52, -14.5];
const INITIAL_ZOOM = 4;
const UNCERTAINTY_MIN_ZOOM = 5;

const CASES_SOURCE = "cases";
const UNCERTAINTY_SOURCE = "uncertainty";
const SELECTED_SOURCE = "selected-uncertainty";

// MapLibre paints on a canvas and cannot read CSS variables, so the zen palette is
// repeated here as plain hex values for each theme.
const COLORS: Record<
  MapTheme,
  { primary: string; surface: string; text: string; halo: string; uncertainty: string }
> = {
  light: {
    primary: "#3e7960",
    surface: "#ffffff",
    text: "#ffffff",
    halo: "#ffffff",
    uncertainty: "#b98731",
  },
  dark: {
    primary: "#80c6aa",
    surface: "#171e26",
    text: "#0f1419",
    halo: "#171e26",
    uncertainty: "#e0b95c",
  },
};

const PRECISE_LOCATIONS = ["EXACT_SITE", "NEIGHBORHOOD"];

function installCaseLayers(
  map: MapLibreMap,
  points: MapPoint[],
  selected: MapPoint[],
  theme: MapTheme,
) {
  const colors = COLORS[theme];

  map.addSource(CASES_SOURCE, {
    type: "geojson",
    data: toCaseFeatureCollection(points),
    cluster: true,
    clusterRadius: CLUSTER_RADIUS_PX,
    clusterMaxZoom: CLUSTER_MAX_ZOOM,
  });
  map.addSource(UNCERTAINTY_SOURCE, {
    type: "geojson",
    data: toUncertaintyFeatureCollection(points),
  });
  map.addSource(SELECTED_SOURCE, {
    type: "geojson",
    data: toUncertaintyFeatureCollection(selected),
  });

  map.addLayer({
    id: "uncertainty-fill",
    type: "fill",
    source: UNCERTAINTY_SOURCE,
    minzoom: UNCERTAINTY_MIN_ZOOM,
    paint: { "fill-color": colors.uncertainty, "fill-opacity": 0.14 },
  });
  map.addLayer({
    id: "uncertainty-outline",
    type: "line",
    source: UNCERTAINTY_SOURCE,
    minzoom: UNCERTAINTY_MIN_ZOOM,
    paint: {
      "line-color": colors.uncertainty,
      "line-width": 1,
      "line-opacity": 0.7,
      "line-dasharray": [2, 2],
    },
  });
  map.addLayer({
    id: "selected-fill",
    type: "fill",
    source: SELECTED_SOURCE,
    paint: { "fill-color": colors.uncertainty, "fill-opacity": 0.28 },
  });
  map.addLayer({
    id: "selected-outline",
    type: "line",
    source: SELECTED_SOURCE,
    paint: { "line-color": colors.uncertainty, "line-width": 2 },
  });
  map.addLayer({
    id: "clusters",
    type: "circle",
    source: CASES_SOURCE,
    filter: ["has", "point_count"],
    paint: {
      "circle-color": colors.primary,
      "circle-opacity": 0.9,
      "circle-radius": ["step", ["get", "point_count"], 16, 10, 20, 50, 26],
      "circle-stroke-width": 3,
      "circle-stroke-color": colors.halo,
    },
  });
  map.addLayer({
    id: "cluster-count",
    type: "symbol",
    source: CASES_SOURCE,
    filter: ["has", "point_count"],
    layout: {
      "text-field": ["get", "point_count_abbreviated"],
      "text-font": ["Noto Sans Regular"],
      "text-size": 13,
      "text-allow-overlap": true,
    },
    paint: { "text-color": colors.text },
  });
  // Exact and neighborhood locations are solid dots. Anything coarser is a hollow ring,
  // so a municipality or state centroid never reads as a precise spot.
  map.addLayer({
    id: "case-points",
    type: "circle",
    source: CASES_SOURCE,
    filter: ["!", ["has", "point_count"]],
    paint: {
      "circle-radius": 7,
      "circle-color": [
        "case",
        ["in", ["get", "locationPrecision"], ["literal", PRECISE_LOCATIONS]],
        colors.primary,
        colors.surface,
      ],
      "circle-stroke-width": 2.5,
      "circle-stroke-color": colors.primary,
    },
  });
}

function toMapTheme(resolvedTheme: string | undefined): MapTheme {
  return resolvedTheme === "dark" ? "dark" : "light";
}

function CasePreview({ point, showTitle }: { point: MapPoint; showTitle: boolean }) {
  const { dictionary, locale } = useI18n();
  const copy = dictionary.map;
  const place = formatCasePlace(point);

  return (
    <div className="flex flex-col gap-3">
      {showTitle && <p className="font-heading text-base font-medium">{point.title}</p>}
      <dl className="flex flex-col gap-3 text-sm">
        <div className="flex flex-col gap-1">
          <dt className="text-muted-foreground">{copy.selection.date}</dt>
          <dd className="flex flex-wrap items-center gap-2">
            <span>{formatCaseDate(point, locale, copy.selection)}</span>
            <Badge variant="secondary">{copy.datePrecision[point.datePrecision]}</Badge>
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-muted-foreground">{copy.selection.place}</dt>
          <dd>{place ?? copy.selection.noPlace}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-muted-foreground">{copy.selection.precision}</dt>
          <dd>
            <Badge variant="secondary">{copy.precision[point.locationPrecision]}</Badge>
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-muted-foreground">{copy.selection.uncertainty}</dt>
          <dd>
            {point.uncertaintyRadiusM === null
              ? copy.selection.noRadius
              : formatUncertaintyRadius(point.uncertaintyRadiusM, locale)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

type CaseMapProps = {
  points: MapPoint[];
  // Hidden when the points are only filtered out, since the archive itself is not empty.
  showEmptyState?: boolean;
  // Shown when a search or filter leaves no case, with a way back to the full archive.
  noResults?: { onClear: () => void };
};

export function CaseMap({
  points,
  showEmptyState = points.length === 0,
  noResults,
}: CaseMapProps) {
  const { dictionary } = useI18n();
  const { resolvedTheme } = useTheme();
  const theme = toMapTheme(resolvedTheme);

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const appliedTheme = useRef<MapTheme>(theme);
  const [chosen, setChosen] = useState<MapPoint[]>([]);
  // A case the timeline filtered out can no longer stay selected.
  const selected = useMemo(() => {
    const slugs = new Set(points.map((point) => point.slug));
    return chosen.filter((point) => slugs.has(point.slug));
  }, [chosen, points]);

  const latest = useRef({ points, selected, theme });
  useEffect(() => {
    latest.current = { points, selected, theme };
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let map: MapLibreMap | undefined;
    const controls = dictionary.map.controls;

    import("maplibre-gl").then(({ Map: MapConstructor, NavigationControl }) => {
      if (cancelled) return;

      const initialTheme = latest.current.theme;
      appliedTheme.current = initialTheme;
      const created = new MapConstructor({
        container,
        style: STYLE_URLS[initialTheme],
        center: INITIAL_CENTER,
        zoom: INITIAL_ZOOM,
        locale: {
          "NavigationControl.ZoomIn": controls.zoomIn,
          "NavigationControl.ZoomOut": controls.zoomOut,
          "NavigationControl.ResetBearing": controls.resetBearing,
          "AttributionControl.ToggleAttribution": controls.toggleAttribution,
          "AttributionControl.MapFeedback": controls.mapFeedback,
        },
      });
      map = created;
      mapRef.current = created;
      created.addControl(new NavigationControl({ showCompass: false }), "top-right");

      // setStyle drops custom sources and layers, so they are rebuilt on every style load.
      created.on("style.load", () => {
        const { points: current, selected: currentSelected, theme: active } = latest.current;
        installCaseLayers(created, current, currentSelected, active);
      });

      const pointsBySlug = () =>
        new Map<string, MapPoint>(latest.current.points.map((point) => [point.slug, point]));

      // Features stacked on one pixel (same centroid, past the clustering zoom) are all
      // returned by the click, so none of them is hidden behind the top one.
      created.on("click", "case-points", (event: MapLayerMouseEvent) => {
        const lookup = pointsBySlug();
        const slugs = new Set((event.features ?? []).map((feature) => feature.properties?.slug as string));
        const clicked = [...slugs]
          .map((slug) => lookup.get(slug))
          .filter((point): point is MapPoint => point !== undefined);
        if (clicked.length > 0) setChosen(clicked);
      });

      created.on("click", "clusters", async (event: MapLayerMouseEvent) => {
        const feature = event.features?.[0];
        if (!feature || feature.geometry.type !== "Point") return;
        const clusterId = feature.properties.cluster_id as number;
        const pointCount = feature.properties.point_count as number;
        const source = created.getSource(CASES_SOURCE) as GeoJSONSource;

        const lookup = pointsBySlug();
        const leaves = (await source.getClusterLeaves(clusterId, pointCount, 0))
          .map((leaf) => lookup.get(leaf.properties?.slug as string))
          .filter((point): point is MapPoint => point !== undefined);

        if (shareExactPosition(leaves)) {
          setChosen(leaves);
          return;
        }
        const zoom = await source.getClusterExpansionZoom(clusterId);
        created.easeTo({
          center: feature.geometry.coordinates as [number, number],
          zoom,
        });
      });

      for (const layer of ["clusters", "case-points"]) {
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
    // The map is created once; later prop and theme changes are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || appliedTheme.current === theme) return;
    appliedTheme.current = theme;
    map.setStyle(STYLE_URLS[theme]);
  }, [theme]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map?.isStyleLoaded()) return;
    const casesSource = map.getSource(CASES_SOURCE) as GeoJSONSource | undefined;
    casesSource?.setData(toCaseFeatureCollection(points));
    const uncertaintySource = map.getSource(UNCERTAINTY_SOURCE) as GeoJSONSource | undefined;
    uncertaintySource?.setData(toUncertaintyFeatureCollection(points));
  }, [points]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map?.isStyleLoaded()) return;
    const selectedSource = map.getSource(SELECTED_SOURCE) as GeoJSONSource | undefined;
    selectedSource?.setData(toUncertaintyFeatureCollection(selected));
  }, [selected]);

  const copy = dictionary.map;

  return (
    <Card
      className="relative min-h-[28rem] flex-1 gap-0 py-0"
      role="region"
      aria-label={copy.label}
    >
      <div ref={containerRef} className="absolute inset-0" />

      {noResults ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
          <Card
            role="status"
            className="pointer-events-auto max-w-sm bg-card/95 shadow-lg"
          >
            <CardContent className="flex flex-col items-center gap-3 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-sage/25 text-primary">
                <SearchXIcon className="size-6" />
              </span>
              <p className="font-heading text-base font-medium">{copy.noResults.title}</p>
              <p className="text-sm text-muted-foreground">{copy.noResults.description}</p>
              <Button variant="outline" size="sm" onClick={noResults.onClear}>
                {copy.noResults.clear}
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : (
        showEmptyState && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <Card className="pointer-events-auto max-w-sm bg-card/95 shadow-lg">
              <CardContent className="flex flex-col items-center gap-3 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-sage/25 text-primary">
                  <MapPinIcon className="size-6" />
                </span>
                <p className="font-heading text-base font-medium">{copy.empty.title}</p>
                <p className="text-sm text-muted-foreground">{copy.empty.description}</p>
              </CardContent>
            </Card>
          </div>
        )
      )}

      <Sheet
        open={selected.length > 0}
        modal={false}
        onOpenChange={(open) => {
          if (!open) setChosen([]);
        }}
      >
        <SheetContent
          side="left"
          showCloseButton={false}
          showOverlay={false}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onPointerDownOutside={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <SheetHeader className="pr-14">
            <SheetTitle>
              {selected.length > 1 ? copy.selection.sameLocation : selected[0]?.title}
            </SheetTitle>
            <SheetDescription>{copy.selection.preview}</SheetDescription>
            <SheetClose asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute top-4 right-4"
                aria-label={copy.selection.close}
              >
                <XIcon />
              </Button>
            </SheetClose>
          </SheetHeader>
          <ul className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 pb-6">
            {selected.map((point) => (
              <li key={point.slug}>
                <CasePreview point={point} showTitle={selected.length > 1} />
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>
    </Card>
  );
}
