import type { MapPoint } from "@/domain";

import { createCaseRepository } from "./cases";
import { getServerDatabase } from "./runtime";

// Without DATABASE_URL (a fresh checkout, a build) there is no archive to read, so the
// map shows its empty state. A configured database that fails still throws.
export async function loadMapPoints(): Promise<MapPoint[]> {
  const db = getServerDatabase();
  if (db === null) return [];
  return createCaseRepository(db).listMapPoints();
}
