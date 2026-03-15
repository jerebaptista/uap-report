"use client";

import { useMemo, useState, useCallback, useRef, useEffect } from "react";
import { getCasesForMap } from "@/data/casos";
import { MapView, type MapMarker, type MapViewHandle } from "@/components/map/MapView";
import { MapCaseDrawer } from "@/components/map/MapCaseDrawer";
import { MapHeader } from "@/components/layout/MapHeader";

export default function HomePage() {
  const markers = useMemo(() => getCasesForMap(), []);
  const [selectedCase, setSelectedCase] = useState<MapMarker | null>(null);
  const mapViewRef = useRef<MapViewHandle>(null);
  const onSelectCase = useCallback((item: MapMarker) => setSelectedCase(item), []);

  useEffect(() => {
    mapViewRef.current?.updateSelectedMarker(selectedCase?.slug ?? null);
  }, [selectedCase?.slug]);

  return (
    <main className="fixed inset-0 top-0 left-0 right-0 bottom-0">
      <MapHeader />
      <MapView
        ref={mapViewRef}
        markers={markers}
        className="h-full w-full min-h-full rounded-none"
        onSelectCase={onSelectCase}
      />
      {selectedCase && (
        <MapCaseDrawer case={selectedCase} onClose={() => setSelectedCase(null)} />
      )}
    </main>
  );
}
