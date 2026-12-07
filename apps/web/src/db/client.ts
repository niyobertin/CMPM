import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { cmpDb?: Database };

/** True when a database is configured. Without one the public site serves the built-in sample content. */
export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/** Shared connection pool, reused across hot reloads in development. */
export function getDb(): Database {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. See apps/web/.env.example.");
  globalForDb.cmpDb ??= drizzle(postgres(url, { max: 5, prepare: false }), { schema });
  return globalForDb.cmpDb;
}
