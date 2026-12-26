import type { MetricsCase } from "@/domain";

// Synthetic rows for wiki tests. Titles say FIXTURE so they cannot pass for a real case.
export function wikiCase(
  overrides: Partial<MetricsCase> & Pick<MetricsCase, "slug" | "title">,
): MetricsCase {
  const occurredYear = overrides.occurredYear ?? 2000;
  const occurredMonth =
    overrides.occurredMonth === undefined ? 1 : overrides.occurredMonth;
  const occurredDay = overrides.occurredDay === undefined ? null : overrides.occurredDay;
  const datePrecision =
    overrides.datePrecision ??
    (occurredDay !== null ? "EXACT" : occurredMonth !== null ? "MONTH" : "YEAR");
  const month = datePrecision === "YEAR" || datePrecision === "DECADE" ? null : occurredMonth;
  const day = datePrecision === "EXACT" ? occurredDay : null;

  return {
    caseCode: "1000",
    fenomId: null,
    status: "DRAFT",
    occurredYear,
    occurredMonth: month,
    occurredDay: day,
    occurredOn: `${String(occurredYear).padStart(4, "0")}-${String(month ?? 1).padStart(2, "0")}-${String(day ?? 1).padStart(2, "0")}`,
    datePrecision,
    countryCode: "BR",
    adminLevel1: "SP",
    adminLevel2: null,
    ibgeMunicipalityCode: null,
    placeName: null,
    locationPrecision: "UNKNOWN",
    coordinates: null,
    hynekScale: null,
    valleeClassification: null,
    dayPeriod: "UNKNOWN",
    timeOfDayHour: null,
    physicalEffects: [],
    environmentTags: [],
    sourceCount: 0,
    mediaCount: 0,
    ...overrides,
    slug: overrides.slug,
    title: overrides.title,
  };
}
