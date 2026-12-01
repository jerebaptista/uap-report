import { loadMapPoints } from "@/db/map-points";
import { toCaseFeatureCollection } from "@/map/case-features";

// Shared caches may hold the payload briefly; the archive changes slowly.
const CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=600";

export async function GET() {
  const points = await loadMapPoints();
  return Response.json(toCaseFeatureCollection(points), {
    headers: {
      "Content-Type": "application/geo+json",
      "Cache-Control": CACHE_CONTROL,
    },
  });
}
