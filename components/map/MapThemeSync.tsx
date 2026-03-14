"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";

export const MAP_THEME_EVENT = "map-theme-change";

declare global {
  interface Window {
    __MAP_THEME__?: string;
  }
  interface DocumentEventMap {
    [MAP_THEME_EVENT]: CustomEvent<string>;
  }
}

/**
 * Componente invisível que sincroniza o tema da interface com o mapa.
 * Ao mudar o tema (toggle claro/escuro), dispara um evento nativo que o
 * MapView escuta e repassa ao control do Mapbox — sem re-render do mapa.
 */
export function MapThemeSync() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (!resolvedTheme) return;
    if (typeof window === "undefined") return;
    window.__MAP_THEME__ = resolvedTheme;
    window.dispatchEvent(new CustomEvent(MAP_THEME_EVENT, { detail: resolvedTheme }));
  }, [resolvedTheme]);

  return null;
}
