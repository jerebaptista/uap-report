import { z, ZodError } from "zod";

import {
  caseInputSchema,
  caseMarkdownSchema,
  caseRecordSchema,
  caseWikiDetailSchema,
  coordinatesSchema,
  mapPointSchema,
  metricsCaseSchema,
  type CaseMarkdown,
  type CaseRecord,
  type CaseStatus,
  type CaseWikiDetail,
  type DatePrecision,
  type LocationPrecision,
  type MapPoint,
  type MetricsCase,
  type MetricsCaseFailure,
} from "@/domain";
import type { Case, Prisma } from "@/generated/prisma/client";

import type { Database } from "./client";
import { fromIsoDate, toIsoDate } from "./dates";
import { createMediaRepository } from "./media";
import { createSourceRepository } from "./sources";
import { createTagRepository } from "./tags";

type Coordinates = z.infer<typeof coordinatesSchema>;

export interface CaseFilters {
  uf?: string;
  ibgeMunicipalityCode?: string;
  yearFrom?: number;
  yearTo?: number;
  locationPrecisions?: LocationPrecision[];
  datePrecisions?: DatePrecision[];
  status?: CaseStatus;
}

export interface CasePage {
  limit?: number;
  offset?: number;
}

export const DEFAULT_CASE_PAGE_SIZE = 100;

export const boundingBoxSchema = z
  .object({
    west: z.number().min(-180).max(180),
    south: z.number().min(-90).max(90),
    east: z.number().min(-180).max(180),
    north: z.number().min(-90).max(90),
  })
  .refine((box) => box.west <= box.east && box.south <= box.north, {
    message: "geo.boundingBox.inverted",
  });

export type BoundingBox = z.infer<typeof boundingBoxSchema>;

export interface CaseWithDistance {
  case: CaseRecord;
  distanceM: number;
}

export function buildCaseWhere(filters: CaseFilters): Prisma.CaseWhereInput {
  const where: Prisma.CaseWhereInput = {};
  if (filters.uf !== undefined) where.adminLevel1 = filters.uf;
  if (filters.ibgeMunicipalityCode !== undefined) {
    where.ibgeMunicipalityCode = filters.ibgeMunicipalityCode;
  }
  if (filters.yearFrom !== undefined || filters.yearTo !== undefined) {
    where.occurredYear = { gte: filters.yearFrom, lte: filters.yearTo };
  }
  if (filters.locationPrecisions !== undefined) {
    where.locationPrecision = { in: filters.locationPrecisions };
  }
  if (filters.datePrecisions !== undefined) {
    where.datePrecision = { in: filters.datePrecisions };
  }
  if (filters.status !== undefined) where.status = filters.status;
  return where;
}

// Rows are parsed again on the way out, so a row that breaks a domain invariant
// (for example a YEAR case with a month) fails loudly instead of reaching a chart.
export function toCaseRecord(row: Case, coordinates: Coordinates | null): CaseRecord {
  return caseRecordSchema.parse({
    ...row,
    occurredOn: toIsoDate(row.occurredOn),
    coordinates,
  });
}

const METRICS_CASE_SELECT = {
  caseCode: true,
  slug: true,
  fenomId: true,
  title: true,
  status: true,
  occurredYear: true,
  occurredMonth: true,
  occurredDay: true,
  occurredOn: true,
  datePrecision: true,
  countryCode: true,
  adminLevel1: true,
  adminLevel2: true,
  ibgeMunicipalityCode: true,
  placeName: true,
  locationPrecision: true,
  hynekScale: true,
  valleeClassification: true,
  dayPeriod: true,
  timeOfDayHour: true,
  physicalEffects: true,
  environmentTags: true,
  id: true,
  _count: { select: { sources: true, mediaAssets: true } },
} as const;

export type MetricsCaseRow = {
  id: string;
  caseCode: string | null;
  slug: string;
  fenomId: string | null;
  title: string;
  status: Case["status"];
  occurredYear: number;
  occurredMonth: number | null;
  occurredDay: number | null;
  occurredOn: Date;
  datePrecision: Case["datePrecision"];
  countryCode: string;
  adminLevel1: string | null;
  adminLevel2: string | null;
  ibgeMunicipalityCode: string | null;
  placeName: string | null;
  locationPrecision: Case["locationPrecision"];
  hynekScale: Case["hynekScale"];
  valleeClassification: Case["valleeClassification"];
  dayPeriod: Case["dayPeriod"];
  timeOfDayHour: number | null;
  physicalEffects: Case["physicalEffects"];
  environmentTags: Case["environmentTags"];
  _count: { sources: number; mediaAssets: number };
};

export interface MetricsCaseList {
  cases: MetricsCase[];
  failures: MetricsCaseFailure[];
}

export function metricsCaseFailures(
  caseCode: string | null,
  error: ZodError,
): MetricsCaseFailure[] {
  return error.issues.map((issue) => ({
    caseCode,
    field: issue.path.length > 0 ? issue.path.join(".") : "record",
    message: issue.message,
  }));
}

export function toMetricsCase(
  row: MetricsCaseRow,
  coordinates: Coordinates | null,
): MetricsCase {
  return metricsCaseSchema.parse({
    caseCode: row.caseCode,
    slug: row.slug,
    fenomId: row.fenomId,
    title: row.title,
    status: row.status,
    occurredYear: row.occurredYear,
    occurredMonth: row.occurredMonth,
    occurredDay: row.occurredDay,
    occurredOn: toIsoDate(row.occurredOn),
    datePrecision: row.datePrecision,
    countryCode: row.countryCode,
    adminLevel1: row.adminLevel1,
    adminLevel2: row.adminLevel2,
    ibgeMunicipalityCode: row.ibgeMunicipalityCode,
    placeName: row.placeName,
    locationPrecision: row.locationPrecision,
    coordinates,
    hynekScale: row.hynekScale,
    valleeClassification: row.valleeClassification,
    dayPeriod: row.dayPeriod,
    timeOfDayHour: row.timeOfDayHour,
    physicalEffects: row.physicalEffects,
    environmentTags: row.environmentTags,
    sourceCount: row._count.sources,
    mediaCount: row._count.mediaAssets,
  });
}

const CASE_ORDER: Prisma.CaseOrderByWithRelationInput[] = [
  { occurredOn: "asc" },
  { slug: "asc" },
];

export function createCaseRepository(db: Database) {
  async function loadCoordinates(ids: string[]): Promise<Map<string, Coordinates>> {
    if (ids.length === 0) return new Map();
    const rows = await db.$queryRaw<Array<{ id: string } & Coordinates>>`
      SELECT id::text AS id,
             ST_Y(coordinates::geometry) AS latitude,
             ST_X(coordinates::geometry) AS longitude
      FROM cases
      WHERE id = ANY(${ids}::uuid[]) AND coordinates IS NOT NULL`;
    return new Map(rows.map(({ id, latitude, longitude }) => [id, { latitude, longitude }]));
  }

  async function toRecords(rows: Case[]): Promise<CaseRecord[]> {
    const coordinates = await loadCoordinates(rows.map((row) => row.id));
    return rows.map((row) => toCaseRecord(row, coordinates.get(row.id) ?? null));
  }

  async function findByIds(ids: string[], filters: CaseFilters): Promise<CaseRecord[]> {
    if (ids.length === 0) return [];
    const rows = await db.case.findMany({
      where: { AND: [buildCaseWhere(filters), { id: { in: ids } }] },
      orderBy: CASE_ORDER,
    });
    return toRecords(rows);
  }

  return {
    async create(input: z.input<typeof caseInputSchema>): Promise<CaseRecord> {
      const { coordinates, locationPrecision, uncertaintyRadiusM, occurredOn, ...data } =
        caseInputSchema.parse(input);

      const id = await db.$transaction(async (tx) => {
        // cases_coordinates_need_precision_check forbids a spatial precision without
        // coordinates, and Prisma cannot write geography. The row starts as UNKNOWN,
        // gets its point through SQL, then its precision.
        const created = await tx.case.create({
          data: { ...data, occurredOn: fromIsoDate(occurredOn) },
          select: { id: true },
        });
        if (coordinates !== null) {
          await tx.$executeRaw`
            UPDATE cases
            SET coordinates = ST_SetSRID(
              ST_MakePoint(${coordinates.longitude}::float8, ${coordinates.latitude}::float8), 4326
            )::geography
            WHERE id = ${created.id}::uuid`;
          await tx.case.update({
            where: { id: created.id },
            data: { locationPrecision, uncertaintyRadiusM },
          });
        }
        return created.id;
      });

      const [record] = await toRecords([await db.case.findUniqueOrThrow({ where: { id } })]);
      return record;
    },

    // Only published cases with a point reach the public map. The enum comes back as its
    // database label, so UPPER() turns it into the domain value.
    async listMapPoints(): Promise<MapPoint[]> {
      const rows = await db.$queryRaw<unknown[]>`
        SELECT id::text AS id,
               slug,
               title,
               TO_CHAR(occurred_on, 'YYYY-MM-DD') AS "occurredOn",
               UPPER(date_precision::text) AS "datePrecision",
               occurred_year AS "occurredYear",
               ST_Y(coordinates::geometry) AS latitude,
               ST_X(coordinates::geometry) AS longitude,
               UPPER(location_precision::text) AS "locationPrecision",
               uncertainty_radius_m AS "uncertaintyRadiusM",
               admin_level_1 AS "adminLevel1",
               admin_level_2 AS "adminLevel2",
               ibge_municipality_code AS "ibgeMunicipalityCode",
               place_name AS "placeName"
        FROM cases
        WHERE status = 'published' AND coordinates IS NOT NULL
        ORDER BY occurred_on ASC, slug ASC`;
      return rows.map((row) => mapPointSchema.parse(row));
    },

    async findBySlug(slug: string): Promise<CaseRecord | null> {
      const row = await db.case.findUnique({ where: { slug } });
      if (row === null) return null;
      const [record] = await toRecords([row]);
      return record;
    },

    // All statuses. The Markdown body stays out of this list.
    async listMetricsCases(): Promise<MetricsCaseList> {
      const rows = await db.case.findMany({
        select: METRICS_CASE_SELECT,
        orderBy: CASE_ORDER,
      });
      const coordinates = await loadCoordinates(rows.map((row) => row.id));
      const cases: MetricsCase[] = [];
      const failures: MetricsCaseFailure[] = [];
      for (const row of rows) {
        try {
          cases.push(toMetricsCase(row, coordinates.get(row.id) ?? null));
        } catch (error) {
          if (!(error instanceof ZodError)) throw error;
          failures.push(...metricsCaseFailures(row.caseCode, error));
        }
      }
      return { cases, failures };
    },

    async findByRef(caseRef: string): Promise<{ id: string; slug: string; caseCode: string | null } | null> {
      const select = { id: true, slug: true, caseCode: true } as const;
      const bySlug = await db.case.findUnique({ where: { slug: caseRef }, select });
      if (bySlug !== null) return bySlug;
      if (!/^\d{4}$/.test(caseRef)) return null;
      return db.case.findFirst({ where: { caseCode: caseRef }, select });
    },

    // One case, any status. Used when a case page needs the Markdown body.
    async findMarkdownBySlug(slug: string): Promise<CaseMarkdown | null> {
      return this.findMarkdownByRef(slug);
    },

    async findMarkdownByRef(caseRef: string): Promise<CaseMarkdown | null> {
      const identity = await this.findByRef(caseRef);
      if (identity === null) return null;
      const row = await db.case.findUnique({
        where: { id: identity.id },
        select: { caseCode: true, slug: true, obsidianMarkdown: true },
      });
      if (row === null) return null;
      return caseMarkdownSchema.parse(row);
    },

    // Full on-demand detail for one case, by slug or case_code. No status filter.
    async findWikiDetailByRef(caseRef: string): Promise<CaseWikiDetail | null> {
      const identity = await this.findByRef(caseRef);
      if (identity === null) return null;
      const row = await db.case.findUnique({
        where: { id: identity.id },
        select: {
          ...METRICS_CASE_SELECT,
          obsidianMarkdown: true,
          openQuestions: true,
        },
      });
      if (row === null) return null;
      const coordinates = await loadCoordinates([row.id]);
      const metrics = toMetricsCase(row, coordinates.get(row.id) ?? null);
      const [sources, media, tags, article] = await Promise.all([
        createSourceRepository(db).listForCase(row.id),
        createMediaRepository(db).listForCase(row.id),
        createTagRepository(db).listActiveForCase(row.id),
        db.editorialArticle.findFirst({
          where: { caseId: row.id, editorialStatus: { not: "superseded" } },
          orderBy: { version: "desc" },
        }),
      ]);
      return caseWikiDetailSchema.parse({
        ...metrics,
        id: row.id,
        obsidianMarkdown: row.obsidianMarkdown,
        openQuestions: row.openQuestions,
        sources,
        media,
        tags,
        article,
      });
    },

    async list(filters: CaseFilters = {}, page: CasePage = {}): Promise<CaseRecord[]> {
      const rows = await db.case.findMany({
        where: buildCaseWhere(filters),
        orderBy: CASE_ORDER,
        take: page.limit ?? DEFAULT_CASE_PAGE_SIZE,
        skip: page.offset ?? 0,
      });
      return toRecords(rows);
    },

    // The box is compared in plain longitude/latitude so it matches a map viewport.
    async findInBoundingBox(
      box: BoundingBox,
      filters: CaseFilters = {},
    ): Promise<CaseRecord[]> {
      const { west, south, east, north } = boundingBoxSchema.parse(box);
      const rows = await db.$queryRaw<Array<{ id: string }>>`
        SELECT id::text AS id
        FROM cases
        WHERE coordinates IS NOT NULL
          AND ST_Intersects(
            coordinates::geometry,
            ST_MakeEnvelope(${west}::float8, ${south}::float8, ${east}::float8, ${north}::float8, 4326)
          )`;
      return findByIds(
        rows.map((row) => row.id),
        filters,
      );
    },

    // Distances are geodesic, in meters, on geography(Point, 4326).
    async findWithinRadius(
      center: Coordinates,
      radiusM: number,
      filters: CaseFilters = {},
    ): Promise<CaseWithDistance[]> {
      const { latitude, longitude } = coordinatesSchema.parse(center);
      const radius = z.number().positive().parse(radiusM);
      const rows = await db.$queryRaw<Array<{ id: string; distance_m: number }>>`
        WITH center AS (
          SELECT ST_SetSRID(ST_MakePoint(${longitude}::float8, ${latitude}::float8), 4326)::geography AS point
        )
        SELECT cases.id::text AS id, ST_Distance(cases.coordinates, center.point) AS distance_m
        FROM cases, center
        WHERE cases.coordinates IS NOT NULL
          AND ST_DWithin(cases.coordinates, center.point, ${radius}::float8)`;
      const distances = new Map(rows.map((row) => [row.id, row.distance_m]));
      const records = await findByIds([...distances.keys()], filters);
      return records
        .map((record) => ({ case: record, distanceM: distances.get(record.id)! }))
        .sort((a, b) => a.distanceM - b.distanceM || a.case.slug.localeCompare(b.case.slug));
    },
  };
}

export type CaseRepository = ReturnType<typeof createCaseRepository>;
