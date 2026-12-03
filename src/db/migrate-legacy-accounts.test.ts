import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { verifyPassword } from "better-auth/crypto";
import { SETUP_SQL } from "./embedded-schema";
import { AUTH_SETUP_SQL } from "./auth-setup";
import { migrateLegacyAccounts } from "./migrate-legacy-accounts";
import { authAccount, authMigrationState, authUser } from "./auth-schema";
import { settings, users } from "./schema";
import type { AppSettings } from "../lib/types";

async function fixture() {
  const client = new PGlite();
  await client.exec(SETUP_SQL + AUTH_SETUP_SQL);
  const db = drizzle(client);
  return { client, db, migrate: () => migrateLegacyAccounts(db as unknown as NodePgDatabase) };
}

const owner = { id: "owner-1", name: "مالك", username: "Owner", password: "secret", role: "owner", active: true };
const configuration = (username: string, password: string) => ({ login: { enabled: true, welcome: "", username, password } }) as AppSettings;

test("migration commits all credentials and removes plaintext once", async () => {
  const { client, db, migrate } = await fixture();
  try {
    await db.insert(users).values(owner);
    await db.insert(settings).values({ id: "default", data: configuration("owner", "secret") });
    assert.deepEqual(await migrate(), { migrated: true, count: 1 });
    const [user] = await db.select().from(users);
    const [auth] = await db.select().from(authUser);
    const [credential] = await db.select().from(authAccount);
    const [setting] = await db.select().from(settings);
    assert.equal(user.password, "");
    assert.equal(auth.username, "owner");
    assert.equal(await verifyPassword({ hash: credential.password!, password: "secret" }), true);
    assert.equal("password" in setting.data.login, false);
    assert.equal("username" in setting.data.login, false);
    assert.deepEqual(await migrate(), { migrated: false });
    assert.equal((await db.select().from(authAccount)).length, 1);
  } finally { await client.close(); }
});

test("an unmatched legacy login rolls back without clearing credentials", async () => {
  const { client, db, migrate } = await fixture();
  try {
    await db.insert(users).values(owner);
    await db.insert(settings).values({ id: "default", data: configuration("other", "different") });
    await assert.rejects(migrate());
    assert.equal((await db.select().from(users))[0].password, "secret");
    assert.equal((await db.select().from(authUser)).length, 0);
    assert.equal((await db.select().from(authMigrationState)).length, 0);
  } finally { await client.close(); }
});

test("a later database conflict rolls back earlier account writes", async () => {
  const { client, db, migrate } = await fixture();
  try {
    await db.insert(users).values([owner, { ...owner, id: "second", username: "other" }]);
    await db.insert(authUser).values({ id: "existing", name: "Existing", email: "existing@accounts.invalid", username: "other" });
    await assert.rejects(migrate());
    assert.deepEqual((await db.select().from(users)).map((item) => item.password), ["secret", "secret"]);
    assert.equal((await db.select().from(authUser)).length, 1);
    assert.equal((await db.select().from(authAccount)).length, 0);
    assert.equal((await db.select().from(authMigrationState)).length, 0);
  } finally { await client.close(); }
});

test("case-insensitive username conflicts leave the whole database unchanged", async () => {
  const { client, db, migrate } = await fixture();
  try {
    await db.insert(users).values([owner, { ...owner, id: "second", username: "owner" }]);
    await assert.rejects(migrate());
    assert.deepEqual((await db.select().from(users)).map((item) => item.password), ["secret", "secret"]);
    assert.equal((await db.select().from(authAccount)).length, 0);
    assert.equal((await db.select().from(authMigrationState)).length, 0);
  } finally { await client.close(); }
});
