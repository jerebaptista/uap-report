import { CASE_INDEX_COLUMNS } from "./rows";

// Upserts by id, so running it again updates the same rows. Arrays and nulls travel as JSON
// and are cast to the column types by jsonb_populate_recordset.
export function buildCaseIndexUpsertSql(): string {
  const columns = CASE_INDEX_COLUMNS.map((column) => `"${column}"`).join(", ");
  const updates = CASE_INDEX_COLUMNS.filter((column) => column !== "id")
    .map((column) => `"${column}" = EXCLUDED."${column}"`)
    .join(", ");
  return `INSERT INTO case_index (${columns})
    SELECT ${columns} FROM jsonb_populate_recordset(NULL::case_index, $1::jsonb)
    ON CONFLICT (id) DO UPDATE SET ${updates}, updated_at = now()`;
}
