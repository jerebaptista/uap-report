import type { GeoLookup } from "@/geo/geocoder";
import type { GeoMunicipalityRecord, GeoStateRecord } from "@/geo/types";

import type { Database } from "./client";

// Same matching rules as createInMemoryGeoLookup: municipalities by normalized
// name (and UF when given), states by normalized name or abbreviation.
export function createPostgresGeoLookup(db: Database): GeoLookup {
  return {
    async findMunicipalities(nameNormalized, uf) {
      return db.$queryRaw<GeoMunicipalityRecord[]>`
        SELECT ibge_code AS "ibgeCode",
               name,
               name_normalized AS "nameNormalized",
               uf,
               ST_Y(centroid::geometry) AS latitude,
               ST_X(centroid::geometry) AS longitude
        FROM geo_municipalities_br
        WHERE name_normalized = ${nameNormalized}
          AND (${uf}::text IS NULL OR uf = ${uf}::text)
        ORDER BY ibge_code`;
    },

    async findState(normalizedKey) {
      const rows = await db.$queryRaw<GeoStateRecord[]>`
        SELECT ibge_code AS "ibgeCode",
               abbreviation,
               name,
               name_normalized AS "nameNormalized",
               ST_Y(centroid::geometry) AS latitude,
               ST_X(centroid::geometry) AS longitude
        FROM geo_states_br
        WHERE name_normalized = ${normalizedKey}
           OR lower(abbreviation) = ${normalizedKey}
        ORDER BY ibge_code
        LIMIT 1`;
      return rows[0] ?? null;
    },
  };
}
