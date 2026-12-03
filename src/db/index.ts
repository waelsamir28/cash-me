import { drizzle as drizzleNodePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { Pool } from "pg";
import { getPglite } from "./embedded";

/**
 * Database entry point.
 *
 * - Web / cloud deployment: set DATABASE_URL and a regular PostgreSQL pool is used.
 * - Desktop EXE: there is no DATABASE_URL, so an embedded PostgreSQL engine
 *   (PGlite — real PostgreSQL compiled to WASM) is opened from a folder next to
 *   the app. The installer needs no database server on the customer's machine.
 *
 * The connection is opened lazily on the first query, so `next build` and the
 * health check never require a database.
 */
export const isEmbedded = !process.env.DATABASE_URL;

type NodePgDatabase = ReturnType<typeof drizzleNodePg>;

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __cashyouEmbeddedDb?: ReturnType<typeof drizzlePglite>;
  __cashyouCloudDb?: NodePgDatabase;
  __cashyouLazyDb?: NodePgDatabase;
  __cashyouReady?: Promise<void>;
};

function createDb(): NodePgDatabase {
  if (isEmbedded) {
    return (globalForDb.__cashyouEmbeddedDb ??= drizzlePglite(getPglite())) as unknown as NodePgDatabase;
  }
  if (!globalForDb.__cashyouCloudDb) {
    const pool = globalForDb.__arenaNextJsPostgresqlPool ??= new Pool({
      connectionString: process.env.DATABASE_URL,
    });
    globalForDb.__cashyouCloudDb = drizzleNodePg(pool);
  }
  return globalForDb.__cashyouCloudDb;
}

function lazyDb(): NodePgDatabase {
  if (!globalForDb.__cashyouLazyDb) {
    globalForDb.__cashyouLazyDb = new Proxy({} as NodePgDatabase, {
      get(_target, prop) {
        const real = createDb();
        const value = Reflect.get(real as object, prop, real);
        return typeof value === "function" ? value.bind(real) : value;
      },
      has(_target, prop) {
        return prop in (createDb() as object);
      },
    });
  }
  return globalForDb.__cashyouLazyDb;
}

export const db = lazyDb();

/** Creates the POS tables when the embedded engine is used (no-op for PostgreSQL servers). */
export async function ensureSchema() {
  if (!isEmbedded) return;
  if (!globalForDb.__cashyouReady) {
    const { ensureEmbeddedSchema } = await import("./embedded");
    globalForDb.__cashyouReady = ensureEmbeddedSchema().catch((error) => {
      globalForDb.__cashyouReady = undefined;
      throw error;
    });
  }
  return globalForDb.__cashyouReady;
}
