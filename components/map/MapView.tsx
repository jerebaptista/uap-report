"use client";

import { useEffect, useRef, useCallback } from "react";
import "mapbox-gl/dist/mapbox-gl.css";
import { MAP_THEME_EVENT } from "@/components/map/MapThemeSync";
import { HYNEK_SCALE_LABELS } from "@/types/index";
import type { HynekScaleType } from "@/types/index";

declare global {
  interface Window {
    mapboxgl: typeof import("mapbox-gl");
  }
}

/** Estilos Mapbox prontos — o mapa usa light/dark conforme o tema da interface. */
export const MAPBOX_STYLES = {
  light: "mapbox://styles/mapbox/light-v11",
  dark: "mapbox://styles/mapbox/dark-v11",
  streets: "mapbox://styles/mapbox/streets-v12",
  outdoors: "mapbox://styles/mapbox/outdoors-v12",
  satellite: "mapbox://styles/mapbox/satellite-v9",
  satelliteStreets: "mapbox://styles/mapbox/satellite-streets-v12",
} as const;

export type MapMarker = {
  slug: string;
  title: string;
  year: number;
  latitude: number;
  longitude: number;
  locationName?: string | null;
  dateDisplay?: string;
  metaTitle?: string;
  metaDescription?: string | null;
  heroImageUrl?: string | null;
  hynekScale?: string | null;
};

/** Opções de estilo no seletor do mapa. "minimalista" segue o tema claro/escuro da interface. */
export type MapStyleOption = "minimalista" | "streets" | "outdoors" | "satellite";

type MapViewProps = {
  className?: string;
  initialCenter?: [number, number];
  initialZoom?: number;
  markers?: MapMarker[];
  /** Força um estilo (ignora seletor). Se não passar, usa o seletor na UI. */
  mapStyle?: keyof typeof MAPBOX_STYLES;
};

/**
 * Mapa Mapbox — pins de casos, slider de anos e heatmap serão integrados aqui.
 * Requer NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN no .env
 */
function getStyleUrl(
  mapStyle: keyof typeof MAPBOX_STYLES | undefined,
  resolvedTheme: string | undefined,
  styleOption: MapStyleOption
): string {
  if (mapStyle) return MAPBOX_STYLES[mapStyle];
  if (styleOption === "minimalista") {
    return resolvedTheme === "dark" ? MAPBOX_STYLES.dark : MAPBOX_STYLES.light;
  }
  return MAPBOX_STYLES[styleOption];
}

/** Lê o tema atual para o mapa (global setado pelo MapThemeSync ou fallback do document). */
function getMapTheme(): string {
  if (typeof window !== "undefined" && window.__MAP_THEME__) return window.__MAP_THEME__;
  if (typeof document !== "undefined" && document.documentElement.classList.contains("dark")) return "dark";
  return "light";
}

const STYLE_OPTIONS: { value: MapStyleOption; label: string }[] = [
  { value: "minimalista", label: "Padrão" },
  { value: "outdoors", label: "Relevo" },
  { value: "streets", label: "Estradas" },
  { value: "satellite", label: "Satélite" },
];

/** Pin em SVG: corpo (teardrop) + bolinha com cores distintas para contraste em tema claro/escuro. */
function createPinElement(pinColor: string, dotColor: string): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "map-marker-pin-custom";
  el.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="27" height="41" viewBox="0 0 27 41" role="img" aria-hidden="true">
      <path fill="${pinColor}" d="M13.5 0C6.044 0 0 6.044 0 13.5c0 9.375 13.5 27 13.5 27s13.5-17.625 13.5-27C27 6.044 20.956 0 13.5 0z"/>
      <circle fill="${dotColor}" cx="13.5" cy="13.5" r="5"/>
    </svg>
  `;
  return el;
}

type StyleSwitcherControlOptions = {
  options: { value: MapStyleOption; label: string }[];
  getStyleUrlForOption: (option: MapStyleOption) => string;
  getMarkers: () => MapMarker[];
  addMarkersToMap: (map: import("mapbox-gl").Map, mapboxgl: unknown, list: MapMarker[]) => void;
  mapboxgl: unknown;
};

/** Control nativo do Mapbox para trocar estilo do mapa — evita re-render do React. */
class MapboxStyleSwitcherControl {
  private map: import("mapbox-gl").Map | null = null;
  private container: HTMLDivElement | null = null;
  private currentOption: MapStyleOption = "minimalista";
  private opts: StyleSwitcherControlOptions;

  constructor(opts: StyleSwitcherControlOptions) {
    this.opts = opts;
  }

  onAdd(map: import("mapbox-gl").Map): HTMLDivElement {
    this.map = map;
    this.container = document.createElement("div");
    this.container.className = "mapboxgl-ctrl mapboxgl-ctrl-group map-style-switcher";
    this.container.setAttribute("aria-label", "Estilo do mapa");

    this.opts.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map-style-switcher__btn";
      btn.textContent = opt.label;
      btn.dataset.option = opt.value;
      if (opt.value === this.currentOption) btn.classList.add("map-style-switcher__btn--active");
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.setStyle(opt.value);
      });
      this.container!.appendChild(btn);
    });

    return this.container;
  }

  onRemove(): void {
    if (this.container?.parentNode) this.container.parentNode.removeChild(this.container);
    this.container = null;
    this.map = null;
  }

  setStyle(option: MapStyleOption): void {
    if (!this.map) return;
    this.currentOption = option;
    this.updateActiveButton();
    const center = this.map.getCenter();
    const zoom = this.map.getZoom();
    const url = this.opts.getStyleUrlForOption(option);
    this.map.setStyle(url);
    this.map.once("style.load", () => {
      this.map?.setCenter(center);
      this.map?.setZoom(zoom);
      this.opts.addMarkersToMap(this.map!, this.opts.mapboxgl, this.opts.getMarkers());
    });
  }

  /** Chamado quando o tema da interface muda (para atualizar "Padrão" light/dark). */
  onThemeChange(): void {
    if (this.currentOption !== "minimalista") return;
    this.setStyle("minimalista");
  }

  private updateActiveButton(): void {
    this.container?.querySelectorAll(".map-style-switcher__btn").forEach((btn) => {
      const el = btn as HTMLButtonElement;
      el.classList.toggle("map-style-switcher__btn--active", el.dataset.option === this.currentOption);
    });
  }
}

export function MapView({
  className = "",
  initialCenter = [-47.9, -15.8],
  initialZoom = 4,
  markers = [],
  mapStyle: mapStyleProp,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("mapbox-gl").Map | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapboxglRef = useRef<any>(null);
  const markersRef = useRef<import("mapbox-gl").Marker[]>([]);
  const markersListRef = useRef<MapMarker[]>([]);
  markersListRef.current = markers;
  const popupRef = useRef<import("mapbox-gl").Popup | null>(null);
  const styleSwitcherRef = useRef<MapboxStyleSwitcherControl | null>(null);
  const mapCleanupRef = useRef<(() => void) | null>(null);
  const cancelledRef = useRef(false);
  const themeRef = useRef<string>(getMapTheme());

  const onSelectCaseRef = useRef<(item: MapMarker) => void>(() => {});
  onSelectCaseRef.current = (item: MapMarker) => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: [item.longitude, item.latitude],
      zoom: map.getZoom(),
      duration: 600,
      essential: true,
    });
    map.once("moveend", () => {
      popupRef.current?.remove();
      popupRef.current?.setHTML(buildCasePopupHTML(item));
      popupRef.current?.setLngLat([item.longitude, item.latitude]);
      popupRef.current?.addTo(map);
    });
  };
  const addMarkersToMap = useCallback(
    (map: import("mapbox-gl").Map, mapboxgl: any, list: MapMarker[]) => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      if (list.length === 0) return;

      const isDark = themeRef.current === "dark";
      const pinColor = isDark ? "#ffffff" : "#000000";
      const dotColor = isDark ? "#000000" : "#ffffff";
      const bounds = new mapboxgl.LngLatBounds();
      list.forEach((item) => {
        const pinEl = createPinElement(pinColor, dotColor);
        const marker = new mapboxgl.Marker({ element: pinEl, anchor: "bottom" })
          .setLngLat([item.longitude, item.latitude])
          .addTo(map);
        const el = marker.getElement();
        el.setAttribute("aria-label", `${item.title} (${item.year})`);
        el.style.cursor = "pointer";
        el.addEventListener("click", (e: MouseEvent) => {
          e.stopPropagation();
          e.preventDefault();
          onSelectCaseRef.current?.(item);
        });
        markersRef.current.push(marker);
        bounds.extend([item.longitude, item.latitude]);
      });

      if (list.length > 1) {
        map.fitBounds(bounds, { padding: 48, maxZoom: 12 });
      } else if (list.length === 1) {
        map.flyTo({
          center: [list[0].longitude, list[0].latitude],
          zoom: 10,
        });
      }
    },
    []
  );

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    const container = containerRef.current;
    if (!token || !container) return;

    cancelledRef.current = false;
    import("mapbox-gl").then((mapboxgl) => {
      if (cancelledRef.current) return;
      const gl = mapboxgl.default;
      gl.accessToken = token;
      mapboxglRef.current = gl;

      themeRef.current = getMapTheme();
      const initialStyleUrl = getStyleUrl(mapStyleProp, themeRef.current, "minimalista");
      const map = new gl.Map({
        container,
        style: initialStyleUrl,
        center: initialCenter,
        zoom: initialZoom,
      });
      map.addControl(new gl.NavigationControl(), "top-right");
      mapRef.current = map;

      const onLoad = () => {
        map.resize();
        popupRef.current = new gl.Popup({
          closeButton: true,
          closeOnClick: false,
          className: "map-case-popup",
        });
        addMarkersToMap(map, gl, markers);
        if (!mapStyleProp) {
          const styleSwitcher = new MapboxStyleSwitcherControl({
            options: STYLE_OPTIONS,
            getStyleUrlForOption: (option) => getStyleUrl(undefined, themeRef.current, option),
            getMarkers: () => markersListRef.current,
            addMarkersToMap,
            mapboxgl: gl,
          });
          styleSwitcherRef.current = styleSwitcher;
          map.addControl(styleSwitcher, "bottom-left");
        }
        setTimeout(() => map.resize(), 100);
      };
      if (map.loaded()) {
        onLoad();
      } else {
        map.on("load", onLoad);
      }

      let lastWidth = 0;
      let lastHeight = 0;
      const resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const { width, height } = entry.contentRect;
        if (width !== lastWidth || height !== lastHeight) {
          lastWidth = width;
          lastHeight = height;
          map.resize();
        }
      });
      resizeObserver.observe(container);

      const onMapThemeChange = (e: CustomEvent<string>) => {
        themeRef.current = e.detail;
        containerRef.current?.setAttribute("data-theme", e.detail);
        styleSwitcherRef.current?.onThemeChange?.();
      };
      window.addEventListener(MAP_THEME_EVENT, onMapThemeChange as EventListener);

      mapCleanupRef.current = () => {
        window.removeEventListener(MAP_THEME_EVENT, onMapThemeChange as EventListener);
        resizeObserver.disconnect();
        if (styleSwitcherRef.current) {
          map.removeControl(styleSwitcherRef.current);
          styleSwitcherRef.current = null;
        }
        popupRef.current?.remove();
        popupRef.current = null;
        markersRef.current.forEach((m) => m.remove());
        markersRef.current = [];
        map.remove();
        mapRef.current = null;
        mapboxglRef.current = null;
        mapCleanupRef.current = null;
      };
    });

    return () => {
      cancelledRef.current = true;
      mapCleanupRef.current?.();
    };
  }, [initialCenter, initialZoom]);

  return (
    <div className={`relative w-full h-full min-h-[400px] ${className}`}>
      <div
        ref={containerRef}
        className="map-container absolute inset-0 rounded-lg bg-muted"
        data-theme={typeof window !== "undefined" ? getMapTheme() : "light"}
        style={{ width: "100%", height: "100%", minHeight: "100%" }}
        aria-label="Mapa de casos ufológicos"
      />
    </div>
  );
}

function escapeHtml(s: string): string {
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}

function buildCasePopupHTML(item: MapMarker): string {
  const title = escapeHtml(item.metaTitle ?? item.title);
  const desc = item.metaDescription ? escapeHtml(item.metaDescription) : "";
  const date = escapeHtml(item.dateDisplay ?? String(item.year));
  const location = item.locationName ? escapeHtml(item.locationName) : "";
  const hynek = item.hynekScale && HYNEK_SCALE_LABELS[item.hynekScale as HynekScaleType]
    ? escapeHtml(HYNEK_SCALE_LABELS[item.hynekScale as HynekScaleType])
    : "";
  const slug = escapeHtml(item.slug);
  const url = `/casos/${slug}`;
  const parts: string[] = [
    `<div class="map-case-popup__inner">`,
    `<h3 class="map-case-popup__title">${title}</h3>`,
  ];
  if (desc) parts.push(`<p class="map-case-popup__desc">${desc}</p>`);
  if (hynek) parts.push(`<p class="map-case-popup__meta">${hynek}</p>`);
  if (date) parts.push(`<p class="map-case-popup__meta">${date}</p>`);
  if (location) parts.push(`<p class="map-case-popup__meta">${location}</p>`);
  parts.push(`<a href="${url}" class="map-case-popup__link">Ler relato →</a>`);
  parts.push(`</div>`);
  return parts.join("");
}
