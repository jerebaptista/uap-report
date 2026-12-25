import {
  FILTER_DIMENSIONS,
  type FilterDimension,
} from "./filter";
import type { FilterState } from "./url";

export type FilterChip = {
  dimension: FilterDimension;
  value: string;
};

export function listFilterChips(filters: FilterState): FilterChip[] {
  const chips: FilterChip[] = [];
  for (const dimension of FILTER_DIMENSIONS) {
    if (dimension === "q") {
      if (filters.q !== "") chips.push({ dimension, value: filters.q });
      continue;
    }
    for (const value of filters[dimension]) {
      chips.push({ dimension, value: String(value) });
    }
  }
  return chips;
}
