import type { MapPoint } from "@/domain";

import { getMunicipalityName } from "./filters";

type DatePoint = Pick<MapPoint, "occurredOn" | "datePrecision" | "occurredYear">;

export type DateCopy = {
  decade: string;
  approximate: string;
};

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

// Shows only what the date precision supports. `occurredOn` of a year-only or decade
// case is a 01-01 anchor, so printing it as a date would invent a January 1st.
export function formatCaseDate(point: DatePoint, locale: string, copy: DateCopy): string {
  const year = new Intl.NumberFormat(locale, { useGrouping: false }).format(point.occurredYear);
  const anchor = new Date(`${point.occurredOn}T00:00:00Z`);

  switch (point.datePrecision) {
    case "EXACT":
      return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(anchor);
    case "MONTH":
      return new Intl.DateTimeFormat(locale, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(anchor);
    case "DECADE":
      return fill(copy.decade, { year });
    case "APPROXIMATE":
      return fill(copy.approximate, { year });
    case "YEAR":
      return year;
  }
}

// "Municipality, UF" when the case has a municipality. A state-only case already has
// the state name as its place, and a case with no place data returns null so the caller
// can say so.
export function formatCasePlace(
  point: Pick<MapPoint, "adminLevel1" | "adminLevel2" | "ibgeMunicipalityCode" | "placeName">,
): string | null {
  const municipality = getMunicipalityName(point);
  if (municipality === null) return point.placeName ?? point.adminLevel1;
  return point.adminLevel1 === null ? municipality : `${municipality}, ${point.adminLevel1}`;
}
