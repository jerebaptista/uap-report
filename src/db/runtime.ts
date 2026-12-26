import "server-only";

import { createDatabase, type Database } from "./client";

const globalForDatabase = globalThis as typeof globalThis & {
  uapReportDatabase?: Database;
};

// Server-only reads live in src/db/. Without DATABASE_URL there is no archive.
export function getServerDatabase(): Database | null {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  globalForDatabase.uapReportDatabase ??= createDatabase(connectionString);
  return globalForDatabase.uapReportDatabase;
}
