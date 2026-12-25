"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { MetricsCase } from "@/domain";
import { physicalEffectSchema } from "@/domain";
import { useI18n } from "@/i18n/provider";
import { listFilterChips } from "@/metrics/chips";
import {
  applySelection,
  clearFilters,
  removeFilterValue,
  type FilterDimension,
} from "@/metrics/filter";
import {
  cityChipLabel,
  cityFilterMatches,
  cityMenuValue,
} from "@/metrics/place";
import { BRAZIL_REGIONS, caseUf } from "@/metrics/regions";
import {
  GEO_VIEWS,
  HYNEK_VIEWS,
  SERIES_VIEWS,
  hasActiveFilters,
  metricsHref,
  type FilterState,
  type ViewState,
} from "@/metrics/url";

function uniqueSorted(values: Array<string | null | undefined>): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) =>
    a.localeCompare(b),
  );
}

type FilterMenuProps = {
  label: string;
  options: readonly string[];
  selected: readonly string[];
  optionLabel?: (value: string) => string;
  isChecked?: (option: string) => boolean;
  onToggle: (value: string) => void;
};

function FilterMenu({
  label,
  options,
  selected,
  optionLabel = (value) => value,
  isChecked = (option) => selected.includes(option),
  onToggle,
}: FilterMenuProps) {
  if (options.length === 0) return null;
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
            checked={isChecked(option)}
            onCheckedChange={() => onToggle(option)}
            onSelect={(event) => event.preventDefault()}
          >
            {optionLabel(option)}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type ViewGroupProps<T extends string> = {
  label: string;
  options: readonly T[];
  value: T;
  labels: Record<T, string>;
  onChange: (value: T) => void;
};

function ViewGroup<T extends string>({
  label,
  options,
  value,
  labels,
  onChange,
}: ViewGroupProps<T>) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      {options.map((option) => (
        <Button
          key={option}
          type="button"
          size="sm"
          variant={value === option ? "secondary" : "outline"}
          aria-pressed={value === option}
          aria-label={`${label}: ${labels[option]}`}
          onClick={() => onChange(option)}
        >
          {labels[option]}
        </Button>
      ))}
    </div>
  );
}

export function MetricsFilters({
  cases,
  filters,
  view,
}: {
  cases: MetricsCase[];
  filters: FilterState;
  view: ViewState;
}) {
  const router = useRouter();
  const { dictionary } = useI18n();
  const copy = dictionary.metrics;
  const [query, setQuery] = useState(filters.q);
  const [queryFromUrl, setQueryFromUrl] = useState(filters.q);
  if (filters.q !== queryFromUrl) {
    setQueryFromUrl(filters.q);
    setQuery(filters.q);
  }

  const years = useMemo(
    () =>
      uniqueSorted(
        cases
          .filter((record) => Number.isInteger(record.occurredYear))
          .map((record) => String(record.occurredYear)),
      ),
    [cases],
  );
  const decades = useMemo(
    () =>
      uniqueSorted(cases.map((record) => String(Math.floor(record.occurredYear / 10) * 10))),
    [cases],
  );
  const ufs = useMemo(
    () => uniqueSorted(cases.map((record) => caseUf(record))),
    [cases],
  );
  const cities = useMemo(() => {
    const labels = new Map<string, string>();
    for (const record of cases) {
      const value = cityMenuValue(record);
      if (value === null) continue;
      const stored = record.adminLevel2?.trim() || value;
      const uf = caseUf(record);
      const label = /^\d{7}$/.test(value)
        ? stored
        : uf !== null
          ? copy.cityRankingPlace.replace("{city}", stored).replace("{uf}", uf)
          : copy.cityRankingAbroad
              .replace("{city}", stored)
              .replace("{country}", record.countryCode);
      const current = labels.get(value);
      if (current === undefined || current === value) labels.set(value, label);
    }
    return [...labels.entries()].sort((left, right) =>
      left[1].localeCompare(right[1], "pt-BR"),
    );
  }, [cases, copy.cityRankingAbroad, copy.cityRankingPlace]);
  const hynek = useMemo(
    () => uniqueSorted(cases.map((record) => record.hynekScale)),
    [cases],
  );
  const vallee = useMemo(
    () => uniqueSorted(cases.map((record) => record.valleeClassification)),
    [cases],
  );
  const periods = useMemo(
    () => uniqueSorted(cases.map((record) => record.dayPeriod)),
    [cases],
  );
  const hours = useMemo(
    () =>
      [
        ...new Set(
          cases
            .map((record) => record.timeOfDayHour)
            .filter((hour): hour is number => hour !== null),
        ),
      ]
        .sort((left, right) => left - right)
        .map(String),
    [cases],
  );
  const effects = useMemo(
    () =>
      uniqueSorted(
        cases.flatMap((record) => record.physicalEffects),
      ).filter((value) =>
        (physicalEffectSchema.options as readonly string[]).includes(value),
      ),
    [cases],
  );

  function go(nextFilters: FilterState, nextView: ViewState = view) {
    router.replace(metricsHref(nextFilters, nextView), { scroll: false });
  }

  function onSelect(dimension: FilterDimension, value: string) {
    go(applySelection(filters, { dimension, value }));
  }

  const chips = listFilterChips(filters);

  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          go({ ...filters, q: query.trim() });
        }}
      >
        <label className="flex flex-col gap-2 text-sm">
          <span>{copy.searchLabel}</span>
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchLabel}
          />
        </label>
        <div className="flex flex-wrap gap-2" aria-label={copy.filtersLabel}>
          <FilterMenu
            label={copy.decade}
            options={decades}
            selected={filters.decade.map(String)}
            onToggle={(value) => onSelect("decade", value)}
          />
          <FilterMenu
            label={copy.year}
            options={years}
            selected={filters.year.map(String)}
            onToggle={(value) => onSelect("year", value)}
          />
          <FilterMenu
            label={copy.uf}
            options={ufs}
            selected={filters.uf}
            onToggle={(value) => onSelect("uf", value)}
          />
          <FilterMenu
            label={copy.region}
            options={Object.keys(BRAZIL_REGIONS)}
            selected={filters.region}
            optionLabel={(value) =>
              copy.regions[value as keyof typeof copy.regions] ?? value
            }
            onToggle={(value) => onSelect("region", value)}
          />
          <FilterMenu
            label={copy.city}
            options={cities.map(([value]) => value)}
            selected={filters.city}
            optionLabel={(value) =>
              cities.find(([option]) => option === value)?.[1] ?? value
            }
            isChecked={(option) =>
              filters.city.some((city) => cityFilterMatches(cases, city, option))
            }
            onToggle={(value) => {
              const matched = filters.city.filter((city) =>
                cityFilterMatches(cases, city, value),
              );
              if (matched.length === 0) {
                onSelect("city", value);
                return;
              }
              go({
                ...filters,
                city: filters.city.filter(
                  (city) => !cityFilterMatches(cases, city, value),
                ),
              });
            }}
          />
          <FilterMenu
            label={copy.hynek}
            options={hynek}
            selected={filters.hynek}
            onToggle={(value) => onSelect("hynek", value)}
          />
          <FilterMenu
            label={copy.vallee}
            options={vallee}
            selected={filters.vallee}
            onToggle={(value) => onSelect("vallee", value)}
          />
          <FilterMenu
            label={copy.period}
            options={periods}
            selected={filters.period}
            optionLabel={(value) =>
              copy.periods[value as keyof typeof copy.periods] ?? value
            }
            onToggle={(value) => onSelect("period", value)}
          />
          <FilterMenu
            label={copy.hour}
            options={hours}
            selected={filters.hour.map(String)}
            onToggle={(value) => onSelect("hour", value)}
          />
          <FilterMenu
            label={copy.effect}
            options={effects}
            selected={filters.effect}
            optionLabel={(value) =>
              copy.physicalEffects[value as keyof typeof copy.physicalEffects] ??
              value
            }
            onToggle={(value) => onSelect("effect", value)}
          />
        </div>
      </form>

      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">{copy.viewLabel}</p>
        <ViewGroup
          label={copy.seriesLabel}
          options={SERIES_VIEWS}
          value={view.series}
          labels={copy.series}
          onChange={(series) => go(filters, { ...view, series })}
        />
        <ViewGroup
          label={copy.geoLabel}
          options={GEO_VIEWS}
          value={view.geo}
          labels={copy.geo}
          onChange={(geo) => go(filters, { ...view, geo })}
        />
        <ViewGroup
          label={copy.hynekViewLabel}
          options={HYNEK_VIEWS}
          value={view.hynekView}
          labels={copy.hynekView}
          onChange={(hynekView) => go(filters, { ...view, hynekView })}
        />
      </div>

      {chips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <Badge key={`${chip.dimension}:${chip.value}`} variant="secondary" asChild>
              <button
                type="button"
                onClick={() => {
                  if (chip.dimension === "q") setQuery("");
                  go(removeFilterValue(filters, chip.dimension, chip.value));
                }}
              >
                {copy.chip
                  .replace("{label}", copy.dimensions[chip.dimension])
                  .replace(
                    "{value}",
                    chip.dimension === "region"
                      ? (copy.regions[chip.value as keyof typeof copy.regions] ??
                        chip.value)
                      : chip.dimension === "period"
                        ? (copy.periods[chip.value as keyof typeof copy.periods] ??
                          chip.value)
                        : chip.dimension === "effect"
                          ? (copy.physicalEffects[
                              chip.value as keyof typeof copy.physicalEffects
                            ] ?? chip.value)
                          : chip.dimension === "city"
                            ? cityChipLabel(cases, chip.value)
                            : chip.value,
                  )}
              </button>
            </Badge>
          ))}
          {hasActiveFilters(filters) ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                go(clearFilters());
              }}
            >
              {copy.clear}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
