"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { useI18n } from "@/i18n/provider";
import type { YearRange } from "@/map/timeline";

type CaseTimelineProps = {
  bounds: YearRange;
  range: YearRange;
  onRangeChange: (range: YearRange) => void;
  visibleCount: number;
  totalCount: number;
};

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

export function CaseTimeline({
  bounds,
  range,
  onRangeChange,
  visibleCount,
  totalCount,
}: CaseTimelineProps) {
  const { dictionary, locale } = useI18n();
  const copy = dictionary.timeline;
  const format = new Intl.NumberFormat(locale, { useGrouping: false });
  const isFullRange = range[0] === bounds[0] && range[1] === bounds[1];

  return (
    <Card size="sm" role="group" aria-label={copy.label}>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-heading text-sm font-medium">
            {fill(copy.range, { from: format.format(range[0]), to: format.format(range[1]) })}
          </p>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {fill(copy.summary, {
              visible: new Intl.NumberFormat(locale).format(visibleCount),
              total: new Intl.NumberFormat(locale).format(totalCount),
            })}
          </p>
          <Button
            variant="ghost"
            size="sm"
            disabled={isFullRange}
            onClick={() => onRangeChange(bounds)}
          >
            {copy.reset}
          </Button>
        </div>
        <Slider
          min={bounds[0]}
          max={bounds[1]}
          step={1}
          minStepsBetweenThumbs={0}
          disabled={bounds[0] === bounds[1]}
          value={[range[0], range[1]]}
          onValueChange={([from, to]) => onRangeChange([from, to])}
          thumbLabels={[copy.startYear, copy.endYear]}
        />
      </CardContent>
    </Card>
  );
}
