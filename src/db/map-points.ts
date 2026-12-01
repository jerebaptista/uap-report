import type { MapPoint } from "@/domain";

import { createCaseRepository } from "./cases";
import { createDatabase, type Database } from "./client";

// Reused across hot reloads in development so each reload does not open a new pool.
const globalForDatabase = globalThis as typeof globalThis & {
  uapReportDatabase?: Database;
};

function getDatabase(connectionString: string): Database {
  globalForDatabase.uapReportDatabase ??= createDatabase(connectionString);
  return globalForDatabase.uapReportDatabase;
}

// Without DATABASE_URL (a fresh checkout, a build) there is no archive to read, so the
// map shows its empty state. A configured database that fails still throws.
export async function loadMapPoints(): Promise<MapPoint[]> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return [];
  return createCaseRepository(getDatabase(connectionString)).listMapPoints();
}
