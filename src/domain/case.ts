import { z } from "zod";

import {
  caseStatusSchema,
  datePrecisionSchema,
  dayPeriodSchema,
  environmentTagSchema,
  evidenceKindSchema,
  geocodeSourceSchema,
  hynekScaleSchema,
  locationPrecisionSchema,
  physicalEffectSchema,
  timePrecisionSchema,
  valleeClassificationSchema,
} from "./enums";
import { slugSchema } from "./slug";

export const coordinatesSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

const baseCaseInputSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1).nullable().default(null),
  status: caseStatusSchema.default("DRAFT"),

  occurredOn: z.iso.date(),
  datePrecision: datePrecisionSchema,
  occurredYear: z.number().int().min(1).max(9999),
  occurredMonth: z.number().int().min(1).max(12).nullable().default(null),
  occurredDay: z.number().int().min(1).max(31).nullable().default(null),
  timeOfDayHour: z.number().int().min(0).max(23).nullable().default(null),
  timePrecision: timePrecisionSchema.default("UNKNOWN"),
  dayPeriod: dayPeriodSchema.default("UNKNOWN"),
  durationMinutes: z.number().int().min(0).nullable().default(null),

  coordinates: coordinatesSchema.nullable().default(null),
  locationPrecision: locationPrecisionSchema.default("UNKNOWN"),
  uncertaintyRadiusM: z.number().int().min(0).nullable().default(null),
  countryCode: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .default("BR"),
  adminLevel1: z.string().trim().min(1).nullable().default(null),
  adminLevel2: z.string().trim().min(1).nullable().default(null),
  ibgeMunicipalityCode: z
    .string()
    .regex(/^\d{7}$/)
    .nullable()
    .default(null),
  placeName: z.string().trim().min(1).nullable().default(null),
  geocodeSource: geocodeSourceSchema.nullable().default(null),

  hynekScale: hynekScaleSchema.nullable().default(null),
  valleeClassification: valleeClassificationSchema.nullable().default(null),
  physicalEffects: z.array(physicalEffectSchema).default([]),
  environmentTags: z.array(environmentTagSchema).default([]),
  evidenceKinds: z.array(evidenceKindSchema).default([]),
});

// Issue messages are stable codes, ready to be looked up in the i18n dictionaries.
// The same checks run on writes (caseInputSchema) and on reads (caseRecordSchema).
function checkCaseInvariants(
  input: z.infer<typeof baseCaseInputSchema>,
  ctx: z.RefinementCtx,
) {
  const issue = (path: string, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message });

  const { datePrecision, occurredMonth, occurredDay } = input;

  // Cases known only by year or decade must not carry a month, otherwise the
  // seasonality charts would count them all in January.
  if ((datePrecision === "YEAR" || datePrecision === "DECADE") && occurredMonth !== null) {
    issue("occurredMonth", "case.occurredMonth.mustBeNull");
  }
  if ((datePrecision === "EXACT" || datePrecision === "MONTH") && occurredMonth === null) {
    issue("occurredMonth", "case.occurredMonth.required");
  }
  if (datePrecision === "EXACT" && occurredDay === null) {
    issue("occurredDay", "case.occurredDay.required");
  }
  if (datePrecision !== "EXACT" && occurredDay !== null) {
    issue("occurredDay", "case.occurredDay.mustBeNull");
  }
  if (datePrecision === "DECADE" && input.occurredYear % 10 !== 0) {
    issue("occurredYear", "case.occurredYear.decadeStart");
  }

  const [anchorYear, anchorMonth, anchorDay] = input.occurredOn.split("-").map(Number);
  if (anchorYear !== input.occurredYear) {
    issue("occurredOn", "case.occurredOn.yearMismatch");
  }
  if (anchorMonth !== (occurredMonth ?? 1)) {
    issue("occurredOn", "case.occurredOn.monthMismatch");
  }
  if (anchorDay !== (occurredDay ?? 1)) {
    issue("occurredOn", "case.occurredOn.dayMismatch");
  }

  if (input.timeOfDayHour === null) {
    if (input.timePrecision === "EXACT" || input.timePrecision === "APPROXIMATE") {
      issue("timePrecision", "case.timePrecision.needsHour");
    }
  } else if (
    input.timePrecision === "PERIOD_ONLY" ||
    input.timePrecision === "UNKNOWN"
  ) {
    issue("timePrecision", "case.timePrecision.hourNeedsPrecision");
  }

  if (
    input.coordinates === null &&
    (input.locationPrecision !== "UNKNOWN" || input.uncertaintyRadiusM !== null)
  ) {
    issue("coordinates", "case.coordinates.requiredForPrecision");
  }
}

export const caseInputSchema = baseCaseInputSchema.superRefine(checkCaseInvariants);

export const caseRecordSchema = baseCaseInputSchema
  .extend({
    id: z.uuid(),
    publishedAt: z.date().nullable(),
    createdAt: z.date(),
    updatedAt: z.date(),
  })
  .superRefine(checkCaseInvariants);

export type CaseInput = z.infer<typeof caseInputSchema>;
export type CaseRecord = z.infer<typeof caseRecordSchema>;

// Lean projection for the map: just enough to place, label and size one case.
export const mapPointSchema = z.object({
  id: z.uuid(),
  slug: slugSchema,
  title: z.string().min(1),
  occurredOn: z.iso.date(),
  datePrecision: datePrecisionSchema,
  occurredYear: z.number().int(),
  latitude: coordinatesSchema.shape.latitude,
  longitude: coordinatesSchema.shape.longitude,
  locationPrecision: locationPrecisionSchema,
  uncertaintyRadiusM: z.number().int().min(0).nullable(),
  adminLevel1: z.string().min(1).nullable(),
  adminLevel2: z.string().min(1).nullable(),
  ibgeMunicipalityCode: z.string().regex(/^\d{7}$/).nullable(),
  placeName: z.string().min(1).nullable(),
});

export type MapPoint = z.infer<typeof mapPointSchema>;
