import type { MetricsCase } from "@/domain";

export function metricsCase(
  overrides: Partial<MetricsCase> & Pick<MetricsCase, "slug">,
): MetricsCase {
  const datePrecision = overrides.datePrecision ?? "EXACT";
  const occurredYear = overrides.occurredYear ?? 1977;
  const occurredMonth =
    overrides.occurredMonth !== undefined
      ? overrides.occurredMonth
      : datePrecision === "EXACT" || datePrecision === "MONTH"
        ? 10
        : null;
  const occurredDay =
    overrides.occurredDay !== undefined
      ? overrides.occurredDay
      : datePrecision === "EXACT"
        ? 20
        : null;
  const month = String(occurredMonth ?? 1).padStart(2, "0");
  const day = String(occurredDay ?? 1).padStart(2, "0");

  return {
    caseCode: "1001",
    fenomId: null,
    title: "Caso fixture",
    status: "DRAFT",
    occurredYear,
    occurredMonth,
    occurredDay,
    occurredOn: `${String(occurredYear).padStart(4, "0")}-${month}-${day}`,
    datePrecision,
    countryCode: "BR",
    adminLevel1: "MG",
    adminLevel2: "Varginha",
    ibgeMunicipalityCode: "3170701",
    placeName: "Varginha",
    locationPrecision: "CITY_CENTROID",
    coordinates: { latitude: -21.55, longitude: -45.43 },
    hynekScale: "NL",
    valleeClassification: "AN",
    dayPeriod: "UNKNOWN",
    timeOfDayHour: null,
    physicalEffects: [],
    environmentTags: [],
    sourceCount: 1,
    mediaCount: 0,
    ...overrides,
  };
}
