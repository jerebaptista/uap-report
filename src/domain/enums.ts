import { z } from "zod";

export const caseStatusSchema = z.enum([
  "DRAFT",
  "PENDING_REVIEW",
  "APPROVED",
  "PUBLISHED",
]);

export const hynekScaleSchema = z.enum([
  "NL",
  "DD",
  "RV",
  "CE_I",
  "CE_II",
  "CE_III",
  "CE_III_A",
  "CE_III_B",
  "CE_III_C",
  "CE_III_D",
  "CE_III_E",
  "CE_III_F",
  "CE_IV",
  "CE_V",
]);

export const valleeClassificationSchema = z.enum(["AN", "MA", "FB", "CE"]);

export const locationPrecisionSchema = z.enum([
  "EXACT_SITE",
  "NEIGHBORHOOD",
  "CITY_CENTROID",
  "STATE_CENTROID",
  "REGION_APPROX",
  "COUNTRY_CENTROID",
  "UNKNOWN",
]);

export const geocodeSourceSchema = z.enum([
  "MANUAL",
  "IBGE_CENTROID",
  "OSM_NOMINATIM",
  "SOURCE_ARTICLE",
]);

export const datePrecisionSchema = z.enum([
  "EXACT",
  "MONTH",
  "YEAR",
  "DECADE",
  "APPROXIMATE",
]);

export const timePrecisionSchema = z.enum([
  "EXACT",
  "APPROXIMATE",
  "PERIOD_ONLY",
  "UNKNOWN",
]);

export const dayPeriodSchema = z.enum([
  "DAWN",
  "MORNING",
  "AFTERNOON",
  "EVENING",
  "NIGHT",
  "UNKNOWN",
]);

export const physicalEffectSchema = z.enum([
  "VEHICLE_FAILURE",
  "ELECTRICAL_FAILURE",
  "RADIO_RADAR_INTERFERENCE",
  "GROUND_MARKS",
  "VEGETATION_CHANGE",
  "ANIMAL_REACTION",
  "PHYSIOLOGICAL_EFFECT",
]);

export const environmentTagSchema = z.enum([
  "RURAL",
  "URBAN",
  "COASTAL",
  "MOUNTAIN",
  "HIGHWAY",
  "MILITARY_FACILITY",
  "HOSPITAL",
  "AERIAL",
]);

export const evidenceKindSchema = z.enum([
  "ARCHIVE_PHOTO",
  "ARCHIVE_VIDEO",
  "RADAR_RECORD",
  "PHYSICAL_TRACE",
]);

export const sourceKindSchema = z.enum([
  "ARTICLE",
  "BOOK",
  "OFFICIAL_RECORD",
  "VIDEO",
  "PODCAST",
  "WEB_ARCHIVE",
  "OTHER",
]);

export const mediaKindSchema = z.enum([
  "PHOTO",
  "SKETCH",
  "OFFICIAL_DOCUMENT",
  "MAP_ARCHIVE",
  "ILLUSTRATION",
]);

export const licenseTypeSchema = z.enum([
  "PUBLIC_DOMAIN",
  "GOV_BR_OPEN",
  "CREATIVE_COMMONS",
  "EDITORIAL_CITATION",
  "AI_ILLUSTRATIVE",
  "RESTRICTED_PENDING",
]);

export const personSexSchema = z.enum(["FEMALE", "MALE", "UNKNOWN"]);

export const witnessRoleSchema = z.enum([
  "WITNESS",
  "VICTIM",
  "MILITARY",
  "PILOT",
  "RESEARCHER",
  "ABDUCTEE",
  "DECEASED",
  "OTHER",
]);

export const tagStatusSchema = z.enum(["ACTIVE", "DEPRECATED", "MERGED"]);

export const tagProposalStatusSchema = z.enum([
  "PENDING",
  "APPROVED",
  "REJECTED",
  "MERGED",
]);

export const ingestionBatchStatusSchema = z.enum([
  "PENDING",
  "RUNNING",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
]);

export type CaseStatus = z.infer<typeof caseStatusSchema>;
export type HynekScale = z.infer<typeof hynekScaleSchema>;
export type ValleeClassification = z.infer<typeof valleeClassificationSchema>;
export type LocationPrecision = z.infer<typeof locationPrecisionSchema>;
export type GeocodeSource = z.infer<typeof geocodeSourceSchema>;
export type DatePrecision = z.infer<typeof datePrecisionSchema>;
export type TimePrecision = z.infer<typeof timePrecisionSchema>;
export type DayPeriod = z.infer<typeof dayPeriodSchema>;
export type PhysicalEffect = z.infer<typeof physicalEffectSchema>;
export type EnvironmentTag = z.infer<typeof environmentTagSchema>;
export type EvidenceKind = z.infer<typeof evidenceKindSchema>;
export type SourceKind = z.infer<typeof sourceKindSchema>;
export type MediaKind = z.infer<typeof mediaKindSchema>;
export type LicenseType = z.infer<typeof licenseTypeSchema>;
export type PersonSex = z.infer<typeof personSexSchema>;
export type WitnessRole = z.infer<typeof witnessRoleSchema>;
export type TagStatus = z.infer<typeof tagStatusSchema>;
export type TagProposalStatus = z.infer<typeof tagProposalStatusSchema>;
export type IngestionBatchStatus = z.infer<typeof ingestionBatchStatusSchema>;
