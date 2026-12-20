import { z } from "zod";

// Column names match the `case_index` table (prisma/schema.prisma), so a row can be
// inserted as is. created_at and updated_at are left to the database.
export const caseIndexRowSchema = z.object({
  id: z.string().regex(/^fnm-[a-z0-9-]+$/),
  name: z.string().min(1),
  kind: z.enum(["individual", "multi_place", "series_event"]),
  country_code: z.string().regex(/^[A-Z]{2}$/),
  country_name: z.string().min(1),
  continent: z.string().min(1).nullable(),
  admin_level_1: z.string().min(1).nullable(),
  city: z.string().min(1).nullable(),
  neighborhood: z.string().min(1).nullable(),
  location_precision: z.enum(["neighborhood", "city", "region", "country"]),
  location_reviewed: z.boolean(),
  occurred_year: z.number().int().nullable(),
  occurred_month: z.number().int().min(1).max(12).nullable(),
  occurred_day: z.number().int().min(1).max(31).nullable(),
  occurred_decade: z.number().int().nullable(),
  date_precision: z.enum(["exact", "month", "year", "decade", "approximate", "unknown"]),
  date_note: z.string().nullable(),
  date_range_start: z.string().nullable(),
  date_range_end: z.string().nullable(),
  publication_date_fallback: z.iso.date().nullable(),
  pin_status: z.enum(["pinned", "no_city_cited"]),
  pin_ids: z.array(z.string()),
  pin_needs_review: z.boolean().nullable(),
  source_post_id: z.number().int(),
  source_url: z.url(),
  source_title: z.string().min(1),
  source_published_on: z.iso.date(),
  merged_post_ids: z.array(z.number().int()),
  external_links: z.array(z.string()),
  series_id: z.string().nullable(),
  doubt: z.string().nullable(),
  flags: z.array(z.string()),
});

export type CaseIndexRow = z.infer<typeof caseIndexRowSchema>;

export const CASE_INDEX_COLUMNS = Object.keys(caseIndexRowSchema.shape);

const fenomenumPostSchema = z.object({
  post_id: z.number().int(),
  url: z.string(),
  title: z.string(),
  published: z.string(),
  role: z.string(),
});

const fenomenumIndexSchema = z.object({
  pins: z.array(
    z.object({
      pin_id: z.string(),
      geocode: z.object({ needs_human_review: z.boolean() }),
    }),
  ),
  cases: z.array(
    z.object({
      case_id: z.string(),
      name: z.string(),
      kind: z.string(),
      location: z.object({
        country_code: z.string(),
        country: z.string(),
        continent: z.string().nullable(),
        region: z.string().nullable(),
        city: z.string().nullable(),
        neighborhood: z.string().nullable(),
        location_precision: z.string(),
        reviewed_by_agent: z.boolean(),
      }),
      event_date: z.object({
        year: z.number().int().nullable(),
        month: z.number().int().nullable(),
        day: z.number().int().nullable(),
        decade: z.number().int().optional(),
        date_precision: z.string(),
        date_note: z.string().nullable(),
        date_range: z
          .object({ start: z.string().nullable(), end: z.string().nullable() })
          .optional(),
      }),
      date_fallback: z
        .object({ kind: z.literal("publication_date"), date: z.string() })
        .nullable(),
      sources: z.object({
        fenomenum: z.array(fenomenumPostSchema),
        external_links: z.array(z.string()),
      }),
      series_id: z.string().nullable(),
      doubt: z.string().nullable(),
      flags: z.array(z.string()),
      pin_ids: z.array(z.string()),
      pin_status: z.string(),
    }),
  ),
});

// Maps the Fenomenum index (docs/data/fenomenum-cases.json in the project store) to table
// rows. Only values present in the index are copied; nothing is looked up or inferred.
export function toCaseIndexRows(fenomenumIndex: unknown): CaseIndexRow[] {
  const { cases, pins } = fenomenumIndexSchema.parse(fenomenumIndex);
  const pinNeedsReview = new Map(pins.map((pin) => [pin.pin_id, pin.geocode.needs_human_review]));

  return cases.map((entry) => {
    const primary = entry.sources.fenomenum.find((post) => post.role === "primary");
    if (!primary) throw new Error(`Case ${entry.case_id} has no primary Fenomenum post.`);
    const pinReviews = entry.pin_ids.map((pinId) => {
      const needsReview = pinNeedsReview.get(pinId);
      if (needsReview === undefined) {
        throw new Error(`Case ${entry.case_id} cites unknown pin ${pinId}.`);
      }
      return needsReview;
    });

    return caseIndexRowSchema.parse({
      id: entry.case_id,
      name: entry.name,
      kind: entry.kind,
      country_code: entry.location.country_code,
      country_name: entry.location.country,
      continent: entry.location.continent,
      admin_level_1: entry.location.region,
      city: entry.location.city,
      neighborhood: entry.location.neighborhood,
      location_precision: entry.location.location_precision.toLowerCase(),
      location_reviewed: entry.location.reviewed_by_agent,
      occurred_year: entry.event_date.year,
      occurred_month: entry.event_date.month,
      occurred_day: entry.event_date.day,
      occurred_decade: entry.event_date.decade ?? null,
      date_precision: entry.event_date.date_precision.toLowerCase(),
      date_note: entry.event_date.date_note,
      date_range_start: entry.event_date.date_range?.start ?? null,
      date_range_end: entry.event_date.date_range?.end ?? null,
      publication_date_fallback: entry.date_fallback?.date ?? null,
      pin_status: entry.pin_status,
      pin_ids: entry.pin_ids,
      pin_needs_review: pinReviews.length === 0 ? null : pinReviews.some(Boolean),
      source_post_id: primary.post_id,
      source_url: primary.url,
      source_title: primary.title,
      source_published_on: primary.published,
      merged_post_ids: entry.sources.fenomenum
        .filter((post) => post.role === "merged")
        .map((post) => post.post_id),
      external_links: entry.sources.external_links,
      series_id: entry.series_id,
      doubt: entry.doubt,
      flags: entry.flags,
    });
  });
}
