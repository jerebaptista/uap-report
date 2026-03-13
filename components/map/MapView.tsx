"use client";

import { useEffect, useRef } from "react";
import "mapbox-gl/dist/mapbox-gl.css";

declare global {
  interface Window {
    mapboxgl: typeof import("mapbox-gl");
  }
}

type MapViewProps = {
  className?: string;
  initialCenter?: [number, number];
  initialZoom?: number;
};

/**
 * Mapa Mapbox — pins de casos, slider de anos e heatmap serão integrados aqui.
 * Requer NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN no .env
 */
export function MapView({
  className = "",
  initialCenter = [-47.9, -15.8],
  initialZoom = 4,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!token || !containerRef.current) return;

    import("mapbox-gl").then((mapboxgl) => {
      mapboxgl.default.accessToken = token;
      const map = new mapboxgl.default.Map({
        container: containerRef.current!,
        style: "mapbox://styles/mapbox/dark-v11",
        center: initialCenter,
        zoom: initialZoom,
      });
      map.addControl(new mapboxgl.default.NavigationControl(), "top-right");
      return () => map.remove();
    });
  }, [initialCenter, initialZoom]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full min-h-[400px] rounded-lg bg-muted ${className}`}
      aria-label="Mapa de casos ufológicos"
    />
  );
}
