import type { MapPoint } from "@/domain";

export type YearRange = readonly [from: number, to: number];

type TimelinePoint = Pick<MapPoint, "occurredYear" | "datePrecision">;

// The timeline works in whole years and reads `occurredYear`, never `occurredOn`. The
// anchor date of a year-only case is 01-01, and treating it as a real January date
// would be false precision. A decade-only case belongs to every year of its decade.
function yearSpan({ occurredYear, datePrecision }: TimelinePoint): YearRange {
  return datePrecision === "DECADE"
    ? [occurredYear, occurredYear + 9]
    : [occurredYear, occurredYear];
}

export function getYearBounds(points: readonly TimelinePoint[]): YearRange | null {
  if (points.length === 0) return null;
  const spans = points.map(yearSpan);
  return [
    Math.min(...spans.map(([start]) => start)),
    Math.max(...spans.map(([, end]) => end)),
  ];
}

export function filterByYearRange<T extends TimelinePoint>(
  points: readonly T[],
  [from, to]: YearRange,
): T[] {
  return points.filter((point) => {
    const [start, end] = yearSpan(point);
    return start <= to && end >= from;
  });
}
