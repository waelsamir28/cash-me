import { PGlite } from "@electric-sql/pglite";
import { SETUP_SQL } from "./embedded-schema";

/**
 * Embedded PostgreSQL engine for the desktop build.
 *
 * PGlite is the real PostgreSQL server compiled to WebAssembly and running
 * inside the Node.js process that Electron starts. Data is persisted to a
 * directory on the local disk, so the customer gets a self contained database
 * without installing PostgreSQL.
 */
const globalForEmbedded = globalThis as typeof globalThis & {
  __cashyouPglite?: PGlite;
  __cashyouSetup?: Promise<void>;
};

export function dataDirectory() {
  return process.env.CASHYOU_DATA_DIR || "cashyou-data";
}

/**
 * The instance is created synchronously; PostgreSQL itself boots in the
 * background and every query waits for it (`waitReady`).
 */
export function getPglite(): PGlite {
  if (!globalForEmbedded.__cashyouPglite) {
    globalForEmbedded.__cashyouPglite = new PGlite(dataDirectory());
  }
  return globalForEmbedded.__cashyouPglite;
}

/** Creates the POS tables on first launch. Safe to call repeatedly. */
export async function ensureEmbeddedSchema() {
  if (!globalForEmbedded.__cashyouSetup) {
    globalForEmbedded.__cashyouSetup = (async () => {
      const pg = getPglite();
      await pg.waitReady;
      await pg.exec(SETUP_SQL);
    })().catch((error) => {
      globalForEmbedded.__cashyouSetup = undefined;
      throw error;
    });
  }
  return globalForEmbedded.__cashyouSetup;
}
