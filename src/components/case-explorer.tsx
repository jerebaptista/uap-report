"use client";

import { useMemo, useState } from "react";

import { CaseMap } from "@/components/case-map";
import { CaseTimeline } from "@/components/case-timeline";
import type { MapPoint } from "@/domain";
import { filterByYearRange, getYearBounds, type YearRange } from "@/map/timeline";

// Keeps the selected years in one place so the timeline and the map stay in step.
export function CaseExplorer({ points }: { points: MapPoint[] }) {
  const bounds = useMemo(() => getYearBounds(points), [points]);
  const [selection, setSelection] = useState<YearRange | null>(null);

  const range: YearRange | null = bounds && (selection ?? bounds);
  const visible = useMemo(
    () => (range ? filterByYearRange(points, range) : points),
    [points, range],
  );

  return (
    <>
      <CaseMap points={visible} showEmptyState={points.length === 0} />
      {bounds && range && (
        <CaseTimeline
          bounds={bounds}
          range={range}
          onRangeChange={setSelection}
          visibleCount={visible.length}
          totalCount={points.length}
        />
      )}
    </>
  );
}
