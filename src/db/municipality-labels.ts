import "server-only";

import { getServerDatabase } from "./runtime";

export type MunicipalityLabel = {
  name: string;
  uf: string;
};

const IBGE_CODE = /^\d{7}$/;

// Light lookup for city-ranking labels. Browser code never imports this module.
export async function loadMunicipalityLabels(
  ibgeCodes: readonly string[],
): Promise<Map<string, MunicipalityLabel>> {
  const unique = [...new Set(ibgeCodes.filter((code) => IBGE_CODE.test(code)))];
  if (unique.length === 0) return new Map();

  const db = getServerDatabase();
  if (db === null) return new Map();

  const rows = await db.$queryRaw<Array<{ ibgeCode: string; name: string; uf: string }>>`
    SELECT ibge_code AS "ibgeCode",
           name,
           uf
    FROM geo_municipalities_br
    WHERE ibge_code = ANY(${unique}::text[])`;

  return new Map(rows.map((row) => [row.ibgeCode, { name: row.name, uf: row.uf }]));
}
