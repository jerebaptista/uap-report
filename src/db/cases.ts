import { z } from "zod";

import {
  caseInputSchema,
  caseRecordSchema,
  coordinatesSchema,
  mapPointSchema,
  type CaseRecord,
  type CaseStatus,
  type DatePrecision,
  type LocationPrecision,
  type MapPoint,
} from "@/domain";
import type { Case, Prisma } from "@/generated/prisma/client";

import type { Database } from "./client";
import { fromIsoDate, toIsoDate } from "./dates";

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
