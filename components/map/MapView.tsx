"use client";

import { useEffect, useRef, useCallback, memo, forwardRef, useImperativeHandle, useState } from "react";
import "mapbox-gl/dist/mapbox-gl.css";
import { MAP_THEME_EVENT } from "@/components/map/MapThemeSync";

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
  city?: string | null;
  state?: string | null;
  dateDisplay?: string;
  timeOfDay?: number | null;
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
  /** Se informado, ao clicar no marcador chama este callback em vez de abrir o popup (permite drawer na página sem re-render do mapa). */
  onSelectCase?: (item: MapMarker) => void;
  /** Chamado ao clicar no mapa fora de um pin (deselecionar e fechar detalhes). */
  onDeselect?: () => void;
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

/** Atualiza a classe do marcador padrão (selecionado = --selected) sem re-render do React. */
function applyMarkerSelectedState(
  el: HTMLElement,
  slug: string,
  selectedSlug: string | null
): void {
  const selected = slug === selectedSlug;
  el.classList.toggle("mapboxgl-marker--selected", selected);
}

type StyleSwitcherControlOptions = {
  options: { value: MapStyleOption; label: string }[];
  getStyleUrlForOption: (option: MapStyleOption) => string;
  getMarkers: () => MapMarker[];
  addMarkersToMap: (map: import("mapbox-gl").Map, mapboxgl: unknown, list: MapMarker[], preserveCamera?: boolean) => void;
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
      this.opts.addMarkersToMap(this.map!, this.opts.mapboxgl, this.opts.getMarkers(), true);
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

export type MapViewHandle = {
  updateSelectedMarker: (slug: string | null) => void;
  /** Centraliza o mapa no caso e dispara onSelectCase (abre o preview). */
  flyToCaseAndSelect: (slug: string) => void;
};

const MapViewInner = forwardRef<MapViewHandle, MapViewProps>(function MapViewInner(
  {
    className = "",
    initialCenter = [-47.9, -15.8],
    initialZoom = 4,
    markers = [],
    mapStyle: mapStyleProp,
    onSelectCase: onSelectCaseProp,
    onDeselect: onDeselectProp,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("mapbox-gl").Map | null>(null);
  const mapboxglRef = useRef<typeof import("mapbox-gl").default | null>(null);
  const markersRef = useRef<import("mapbox-gl").Marker[]>([]);
  const markersListRef = useRef<MapMarker[]>([]);
  markersListRef.current = markers;
  const popupRef = useRef<import("mapbox-gl").Popup | null>(null);
  const hoverPopupRef = useRef<import("mapbox-gl").Popup | null>(null);
  const styleSwitcherRef = useRef<MapboxStyleSwitcherControl | null>(null);
  const mapCleanupRef = useRef<(() => void) | null>(null);
  const cancelledRef = useRef(false);
  const themeRef = useRef<string>(getMapTheme());
  const onSelectCaseRef = useRef<(item: MapMarker) => void | undefined>(onSelectCaseProp);
  onSelectCaseRef.current = onSelectCaseProp;
  const onDeselectRef = useRef<(() => void) | undefined>(onDeselectProp);
  onDeselectRef.current = onDeselectProp;
  const [mapError, setMapError] = useState<string | null>(null);

  useImperativeHandle(ref, () => ({
    updateSelectedMarker(slug: string | null) {
      markersRef.current.forEach((m) => {
        const el = m.getElement();
        if (!el) return;
        const markerSlug = el.getAttribute("data-slug");
        if (markerSlug != null) applyMarkerSelectedState(el, markerSlug, slug);
      });
    },
    flyToCaseAndSelect(slug: string) {
      const list = markersListRef.current;
      const item = list.find((m) => m.slug === slug);
      if (!item) return;
      const map = mapRef.current;
      if (!map) return;
      map.flyTo({
        center: [item.longitude, item.latitude],
        zoom: Math.max(map.getZoom(), 10),
        duration: 600,
        essential: true,
      });
      map.once("moveend", () => {
        onSelectCaseRef.current?.(item);
      });
    },
  }), []);

  const handlePinClick = useCallback((item: MapMarker) => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: [item.longitude, item.latitude],
      zoom: map.getZoom(),
      duration: 600,
      essential: true,
    });
    map.once("moveend", () => {
      const notify = onSelectCaseRef.current;
      if (notify) {
        notify(item);
      } else {
        popupRef.current?.remove();
        popupRef.current?.setHTML(buildCasePopupHTML(item));
        popupRef.current?.setLngLat([item.longitude, item.latitude]);
        popupRef.current?.addTo(map);
      }
    });
  }, []);

  const onSelectCaseRefStable = useRef(handlePinClick);
  onSelectCaseRefStable.current = handlePinClick;
  const addMarkersToMap = useCallback(
    (map: import("mapbox-gl").Map, mapboxgl: any, list: MapMarker[], preserveCamera = false) => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      if (list.length === 0) return;

      const bounds = new mapboxgl.LngLatBounds();
      list.forEach((item) => {
        const marker = new mapboxgl.Marker({ anchor: "bottom" })
          .setLngLat([item.longitude, item.latitude])
          .addTo(map);
        const el = marker.getElement();
        el.setAttribute("data-slug", item.slug);
        el.setAttribute("aria-label", `${item.title} (${item.year})`);
        el.style.cursor = "pointer";
        el.addEventListener("mouseenter", () => {
          hoverPopupRef.current?.remove();
          hoverPopupRef.current = new mapboxgl.Popup({
            closeButton: false,
            closeOnClick: false,
            className: "map-marker-hover-popup",
            offset: [0, -64],
          })
            .setHTML(
              `<div class="map-marker-hover-popup__inner"><strong>${escapeHtml(item.title)}</strong><span>${formatHoverSubtitle(item.year, item.locationName)}</span></div>`
            )
            .setLngLat([item.longitude, item.latitude])
            .addTo(map);
        });
        el.addEventListener("mouseleave", () => {
          hoverPopupRef.current?.remove();
          hoverPopupRef.current = null;
        });
        el.addEventListener("click", (e: MouseEvent) => {
          e.stopPropagation();
          e.preventDefault();
          onSelectCaseRefStable.current?.(item);
        });
        markersRef.current.push(marker);
        bounds.extend([item.longitude, item.latitude]);
      });

      if (!preserveCamera) {
        if (list.length > 1) {
          map.fitBounds(bounds, { padding: 48, maxZoom: 12 });
        } else if (list.length === 1) {
          map.flyTo({
            center: [list[0].longitude, list[0].latitude],
            zoom: 10,
          });
        }
      }
    },
    []
  );

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    const container = containerRef.current;
    setMapError(null);
    if (!token) {
      const isProd = typeof process.env.VERCEL === "string" || process.env.NODE_ENV === "production";
      setMapError(
        isProd
          ? "Token do Mapbox não definido. Configure NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN nas variáveis de ambiente do seu provedor (ex.: Vercel → Settings → Environment Variables) e faça um novo deploy."
          : "Token do Mapbox não definido. Adicione NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN no .env e reinicie o servidor (npm run dev)."
      );
      return;
    }
    if (!container) return;

    cancelledRef.current = false;
    import("mapbox-gl").then((mapboxgl) => {
      if (cancelledRef.current) return;
      const gl = mapboxgl.default;
      gl.accessToken = token;
      mapboxglRef.current = gl;

      themeRef.current = getMapTheme();
      container.setAttribute("data-theme", themeRef.current);
      const initialStyleUrl = getStyleUrl(mapStyleProp, themeRef.current, "minimalista");
      const map = new gl.Map({
        container,
        style: initialStyleUrl,
        center: initialCenter,
        zoom: initialZoom,
      });
      map.on("error", (e: { error?: { message?: string } }) => {
        const msg = e.error?.message ?? "Erro ao carregar o mapa.";
        const isProd = typeof process.env.VERCEL === "string" || process.env.NODE_ENV === "production";
        setMapError(
          isProd
            ? `Mapbox: ${msg} Verifique NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN nas variáveis de ambiente e refaça o deploy.`
            : `Mapbox: ${msg} Verifique se NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN no .env está correto e reinicie o servidor.`
        );
      });
      map.addControl(new gl.NavigationControl(), "top-right");
      mapRef.current = map;

      const onMapCanvasClick = () => {
        onDeselectRef.current?.();
      };

      const onLoad = () => {
        map.resize();
        popupRef.current = new gl.Popup({
          closeButton: true,
          closeOnClick: false,
          className: "map-case-popup",
          offset: [0, -28],
        });
        const canvas = map.getCanvas();
        canvas.addEventListener("click", onMapCanvasClick);
        const onContainerClickCapture = (e: MouseEvent) => {
          const target = e.target as HTMLElement;
          if (target.closest?.(".mapboxgl-marker")) return;
          if (target.closest?.(".mapboxgl-ctrl")) return;
          if (target === canvas || canvas.contains(target)) return;
          onDeselectRef.current?.();
        };
        container.addEventListener("click", onContainerClickCapture, true);
        addMarkersToMap(map, gl, markersListRef.current);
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
          canvas.removeEventListener("click", onMapCanvasClick);
          container.removeEventListener("click", onContainerClickCapture, true);
          window.removeEventListener(MAP_THEME_EVENT, onMapThemeChange as EventListener);
          resizeObserver.disconnect();
          if (styleSwitcherRef.current) {
            map.removeControl(styleSwitcherRef.current);
            styleSwitcherRef.current = null;
          }
          popupRef.current?.remove();
          popupRef.current = null;
          hoverPopupRef.current?.remove();
          hoverPopupRef.current = null;
          markersRef.current.forEach((m) => m.remove());
          markersRef.current = [];
          map.remove();
          mapRef.current = null;
          mapboxglRef.current = null;
          mapCleanupRef.current = null;
        };
        setTimeout(() => map.resize(), 100);
      };
      if (map.loaded()) {
        onLoad();
      } else {
        map.on("load", onLoad);
      }
    });

    return () => {
      cancelledRef.current = true;
      mapCleanupRef.current?.();
    };
  }, [initialCenter, initialZoom]);

  return (
    <div className={`relative w-full h-full min-h-[400px] ${className}`}>
      {mapError && (
        <div
          className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-muted p-6 text-center"
          role="alert"
        >
          <p className="text-sm text-muted-foreground">{mapError}</p>
        </div>
      )}
      <div
        ref={containerRef}
        className="map-container absolute inset-0 rounded-lg bg-muted"
        style={{ width: "100%", height: "100%", minHeight: "100%", visibility: mapError ? "hidden" : undefined }}
        aria-label="Mapa de casos ufológicos"
      />
    </div>
  );
});

/** Memoizado para que, ao abrir/fechar o drawer na página pai, o mapa não re-renderize. */
export const MapView = memo(MapViewInner);

function escapeHtml(s: string): string {
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}

/** Formata "ano - cidade/UF" para o popup de hover (ex.: "1968 - Lins/SP"). */
function formatHoverSubtitle(year: number, locationName: string | null | undefined): string {
  if (!locationName || !locationName.trim()) return String(year);
  const idx = locationName.lastIndexOf(" - ");
  if (idx === -1) return `${year} - ${locationName.trim()}`;
  const uf = locationName.slice(idx + 3).trim();
  const before = locationName.slice(0, idx).trim();
  const city = before.includes(",") ? before.split(",").pop()?.trim() ?? before : before;
  return `${year} - ${escapeHtml(city)}/${escapeHtml(uf)}`;
}

const POPUP_ICON_CALENDAR =
  '<svg class="map-case-popup__icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>';
const POPUP_ICON_PIN =
  '<svg class="map-case-popup__icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';

function buildCasePopupHTML(item: MapMarker): string {
  const title = escapeHtml(item.title);
  const desc = item.metaDescription ? escapeHtml(item.metaDescription) : "";
  const date = escapeHtml(item.dateDisplay ?? String(item.year));
  const location = item.locationName ? escapeHtml(item.locationName) : "";
  const slug = escapeHtml(item.slug);
  const url = `/casos/${slug}`;
  const parts: string[] = [
    `<div class="map-case-popup__inner">`,
    `<h3 class="map-case-popup__title">${title}</h3>`,
  ];
  if (desc) parts.push(`<p class="map-case-popup__desc">${desc}</p>`);
  if (date) parts.push(`<p class="map-case-popup__row">${POPUP_ICON_CALENDAR}<span>${date}</span></p>`);
  if (location) parts.push(`<p class="map-case-popup__row">${POPUP_ICON_PIN}<span>${location}</span></p>`);
  parts.push(`<a href="${url}" class="map-case-popup__link">Ler relato</a>`);
  parts.push(`</div>`);
  return parts.join("");
}
