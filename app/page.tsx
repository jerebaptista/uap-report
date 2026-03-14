import { useMemo } from "react";
import { getCasesForMap } from "./casos/[slug]/data";
import { MapView } from "@/components/map/MapView";

export default function HomePage() {
  const markers = useMemo(() => getCasesForMap(), []);
  return (
    <main className="fixed inset-0 top-0 left-0 right-0 bottom-0">
      <MapView
        markers={markers}
        className="h-full w-full min-h-full rounded-none"
      />
    </main>
  );
}
