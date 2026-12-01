"use client";

import { SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { CaseMap } from "@/components/case-map";
import { CaseTimeline } from "@/components/case-timeline";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  datePrecisionSchema,
  locationPrecisionSchema,
  type MapPoint,
} from "@/domain";
import { useI18n } from "@/i18n/provider";
import {
  applyCaseFilters,
  EMPTY_FILTERS,
  hasActiveFilters,
  listStates,
  type CaseFilterState,
} from "@/map/filters";
import { filterByYearRange, getYearBounds, type YearRange } from "@/map/timeline";

const ALL_STATES = "all";

function toggle<T>(values: readonly T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

type FilterMenuProps<T extends string> = {
  label: string;
  options: readonly T[];
  optionLabels: Record<T, string>;
  selected: readonly T[];
  onChange: (selected: T[]) => void;
};

function FilterMenu<T extends string>({
  label,
  options,
  optionLabels,
  selected,
  onChange,
}: FilterMenuProps<T>) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={selected.length > 0 ? "secondary" : "outline"} size="sm">
          {selected.length > 0 ? `${label} (${selected.length})` : label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option}
            checked={selected.includes(option)}
            onCheckedChange={() => onChange(toggle(selected, option))}
            onSelect={(event) => event.preventDefault()}
          >
            {optionLabels[option]}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Keeps the search, the filters and the selected years in one place so the toolbar,
// the timeline and the map stay in step.
export function CaseExplorer({ points }: { points: MapPoint[] }) {
  const { dictionary } = useI18n();
  const [filters, setFilters] = useState<CaseFilterState>(EMPTY_FILTERS);
  const [selection, setSelection] = useState<YearRange | null>(null);

  const bounds = useMemo(() => getYearBounds(points), [points]);
  const states = useMemo(() => listStates(points), [points]);
  const filtered = useMemo(() => applyCaseFilters(points, filters), [points, filters]);

  const range: YearRange | null = bounds && (selection ?? bounds);
  const visible = useMemo(
    () => (range ? filterByYearRange(filtered, range) : filtered),
    [filtered, range],
  );

  const update = (change: Partial<CaseFilterState>) =>
    setFilters((current) => ({ ...current, ...change }));
  const clear = () => {
    setFilters(EMPTY_FILTERS);
    setSelection(null);
  };

  const copy = dictionary.filters;
  const searchCopy = dictionary.search;
  const noResults = points.length > 0 && visible.length === 0;

  return (
    <>
      {points.length > 0 && (
        <Card size="sm" role="search" aria-label={copy.label}>
          <CardContent className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-48 flex-1">
              <SearchIcon
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                value={filters.query}
                onChange={(event) => update({ query: event.target.value })}
                placeholder={searchCopy.placeholder}
                aria-label={searchCopy.label}
                className="pl-9"
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant={filters.uf === null ? "outline" : "secondary"} size="sm">
                  {filters.uf === null ? copy.state : `${copy.state}: ${filters.uf}`}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="max-h-72">
                <DropdownMenuRadioGroup
                  value={filters.uf ?? ALL_STATES}
                  onValueChange={(value) => update({ uf: value === ALL_STATES ? null : value })}
                >
                  <DropdownMenuRadioItem value={ALL_STATES}>
                    {copy.allStates}
                  </DropdownMenuRadioItem>
                  {states.map((uf) => (
                    <DropdownMenuRadioItem key={uf} value={uf}>
                      {uf}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <FilterMenu
              label={copy.datePrecision}
              options={datePrecisionSchema.options}
              optionLabels={dictionary.map.datePrecision}
              selected={filters.datePrecisions}
              onChange={(datePrecisions) => update({ datePrecisions })}
            />
            <FilterMenu
              label={copy.locationPrecision}
              options={locationPrecisionSchema.options}
              optionLabels={dictionary.map.precision}
              selected={filters.locationPrecisions}
              onChange={(locationPrecisions) => update({ locationPrecisions })}
            />
            <Button variant="ghost" size="sm" disabled={!hasActiveFilters(filters)} onClick={clear}>
              {copy.clear}
            </Button>
          </CardContent>
        </Card>
      )}
      <CaseMap
        points={visible}
        showEmptyState={points.length === 0}
        noResults={noResults ? { onClear: clear } : undefined}
      />
      {bounds && range && (
        <CaseTimeline
          bounds={bounds}
          range={range}
          onRangeChange={setSelection}
          visibleCount={visible.length}
          totalCount={filtered.length}
        />
      )}
    </>
  );
}
