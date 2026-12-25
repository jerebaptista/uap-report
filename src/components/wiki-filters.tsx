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
import { useI18n } from "@/i18n/provider";
import { toggleWikiValue, wikiHasTagData, type WikiTagIndex } from "@/wiki/filter";
import {
  EMPTY_WIKI_FILTERS,
  hasActiveWikiFilters,
  wikiHref,
  type WikiFilterState,
} from "@/wiki/url";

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
  onToggle: (value: string) => void;
};

function FilterMenu({
  label,
  options,
  selected,
  optionLabel = (value) => value,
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
            checked={selected.includes(option)}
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

export function WikiFilters({
  cases,
  filters,
  tags,
}: {
  cases: MetricsCase[];
  filters: WikiFilterState;
  tags: WikiTagIndex;
}) {
  const router = useRouter();
  const { locale, dictionary } = useI18n();
  const copy = dictionary.wiki;
  const [query, setQuery] = useState(filters.q);
  const showTags = wikiHasTagData(tags);

  const years = useMemo(
    () =>
      uniqueSorted(
        cases
          .filter((record) => record.datePrecision !== "DECADE")
          .map((record) => String(record.occurredYear)),
      ),
    [cases],
  );
  const months = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

  function go(next: WikiFilterState) {
    router.replace(wikiHref(showTags ? next : { ...next, tag: [] }), { scroll: false });
  }

  function goKeepingQuery(next: Omit<WikiFilterState, "q">) {
    go({ ...next, q: query.trim() });
  }

  const chips: Array<{ key: string; label: string; clear: () => void }> = [];
  if (filters.q !== "") {
    chips.push({
      key: "q",
      label: copy.chip.replace("{label}", copy.searchLabel).replace("{value}", filters.q),
      clear: () => go({ ...filters, q: "" }),
    });
  }
  for (const year of filters.year) {
    chips.push({
      key: `year:${year}`,
      label: copy.chip.replace("{label}", copy.year).replace("{value}", String(year)),
      clear: () =>
        goKeepingQuery({ ...filters, year: filters.year.filter((item) => item !== year) }),
    });
  }
  for (const month of filters.month) {
    chips.push({
      key: `month:${month}`,
      label: copy.chip
        .replace("{label}", copy.month)
        .replace("{value}", copy.months[String(month) as keyof typeof copy.months]),
      clear: () =>
        goKeepingQuery({ ...filters, month: filters.month.filter((item) => item !== month) }),
    });
  }
  if (showTags) {
    for (const tag of filters.tag) {
      const record = tags.tags.find((item) => item.slug === tag);
      const value =
        locale === "pt-PT" ? (record?.labelPtPt ?? record?.labelPtBr ?? tag) : (record?.labelPtBr ?? tag);
      chips.push({
        key: `tag:${tag}`,
        label: copy.chip.replace("{label}", copy.tag).replace("{value}", value),
        clear: () =>
          goKeepingQuery({ ...filters, tag: filters.tag.filter((item) => item !== tag) }),
      });
    }
  }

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
            label={copy.year}
            options={years}
            selected={filters.year.map(String)}
            onToggle={(value) =>
              goKeepingQuery({ ...filters, year: toggleWikiValue(filters.year, Number(value)) })
            }
          />
          <FilterMenu
            label={copy.month}
            options={months}
            selected={filters.month.map(String)}
            optionLabel={(value) => copy.months[value as keyof typeof copy.months]}
            onToggle={(value) =>
              goKeepingQuery({
                ...filters,
                month: toggleWikiValue(filters.month, Number(value)),
              })
            }
          />
          {showTags ? (
            <FilterMenu
              label={copy.tag}
              options={tags.tags.map((item) => item.slug)}
              selected={filters.tag}
              optionLabel={(value) => {
                const record = tags.tags.find((item) => item.slug === value);
                if (locale === "pt-PT") return record?.labelPtPt ?? record?.labelPtBr ?? value;
                return record?.labelPtBr ?? value;
              }}
              onToggle={(value) =>
                goKeepingQuery({ ...filters, tag: toggleWikiValue(filters.tag, value) })
              }
            />
          ) : null}
        </div>
      </form>

      {chips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <Badge key={chip.key} variant="secondary" asChild>
              <button type="button" onClick={chip.clear}>
                {chip.label}
              </button>
            </Badge>
          ))}
          {hasActiveWikiFilters(filters) ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => go(EMPTY_WIKI_FILTERS)}>
              {copy.clear}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
