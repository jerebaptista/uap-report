import type { Feature, FeatureCollection, Point, Polygon } from "geojson";

import type { MapPoint } from "@/domain";

export type CasePointProperties = Pick<
  MapPoint,
  "slug" | "title" | "occurredYear" | "locationPrecision" | "uncertaintyRadiusM"
>;

export type UncertaintyProperties = Pick<MapPoint, "slug" | "locationPrecision"> & {
  uncertaintyRadiusM: number;
};

export const CLUSTER_RADIUS_PX = 50;
export const CLUSTER_MAX_ZOOM = 14;

const EARTH_RADIUS_M = 6_371_008.8;
const DEFAULT_CIRCLE_STEPS = 64;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

// The ring is a geodesic circle on a sphere: every vertex sits `radiusM` meters from the
// center, so the polygon keeps its real size at any latitude instead of stretching with
// the Web Mercator projection.
export function uncertaintyCircle(
  center: Pick<MapPoint, "latitude" | "longitude">,
  radiusM: number,
  steps: number = DEFAULT_CIRCLE_STEPS,
): Polygon {
  const angularDistance = radiusM / EARTH_RADIUS_M;
  const latitude = toRadians(center.latitude);
  const longitude = toRadians(center.longitude);

  const ring: [number, number][] = [];
  for (let step = 0; step < steps; step += 1) {
    const bearing = (2 * Math.PI * step) / steps;
    const vertexLatitude = Math.asin(
      Math.sin(latitude) * Math.cos(angularDistance) +
        Math.cos(latitude) * Math.sin(angularDistance) * Math.cos(bearing),
    );
    const vertexLongitude =
      longitude +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(latitude),
        Math.cos(angularDistance) - Math.sin(latitude) * Math.sin(vertexLatitude),
      );
    ring.push([toDegrees(vertexLongitude), toDegrees(vertexLatitude)]);
  }
  ring.push(ring[0]);

  return { type: "Polygon", coordinates: [ring] };
}

export function toCaseFeatureCollection(
  points: MapPoint[],
): FeatureCollection<Point, CasePointProperties> {
  return {
    type: "FeatureCollection",
    features: points.map(
      ({ latitude, longitude, ...properties }): Feature<Point, CasePointProperties> => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [longitude, latitude] },
        properties,
      }),
    ),
  };
}

// Cases without a radius have nothing to draw. The circle is derived on the fly and
// never stored, so the database keeps the true center of each case.
export function toUncertaintyFeatureCollection(
  points: MapPoint[],
): FeatureCollection<Polygon, UncertaintyProperties> {
  const features: Feature<Polygon, UncertaintyProperties>[] = [];
  for (const point of points) {
    const radius = point.uncertaintyRadiusM;
    if (radius === null || radius <= 0) continue;
    features.push({
      type: "Feature",
      geometry: uncertaintyCircle(point, radius),
      properties: {
        slug: point.slug,
        locationPrecision: point.locationPrecision,
        uncertaintyRadiusM: radius,
      },
    });
  }
  return { type: "FeatureCollection", features };
}

// Cases geocoded to the same municipality or state centroid share one coordinate, so
// zooming never splits their cluster. The map lists them instead.
export function shareExactPosition(
  points: Pick<MapPoint, "latitude" | "longitude">[],
): boolean {
  if (points.length < 2) return false;
  const [first, ...rest] = points;
  return rest.every(
    ({ latitude, longitude }) =>
      latitude === first.latitude && longitude === first.longitude,
  );
}

export function formatUncertaintyRadius(radiusM: number, locale: string): string {
  if (radiusM < 1000) {
    return `${new Intl.NumberFormat(locale).format(Math.round(radiusM))} m`;
  }
  const kilometers = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
    radiusM / 1000,
  );
  return `${kilometers} km`;
}
