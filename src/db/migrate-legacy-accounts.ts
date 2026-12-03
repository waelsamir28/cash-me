import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { authAccount, authMigrationState, authUser } from "./auth-schema";
import { settings, users } from "./schema";
import { AccountMigrationError, normalizeLegacyInput, normalizeLegacyUsername, prepareLegacyAccounts } from "../lib/auth-migration";
import type { AppSettings } from "../lib/types";

/** Caller must provision auth tables and exclusively coordinate this migration with writes. */
export async function migrateLegacyAccounts(database: NodePgDatabase) {
  return database.transaction(async (tx) => {
    await tx.insert(authMigrationState).values({ id: "legacy-accounts-v1", completed: false }).onConflictDoNothing();
    const [state] = await tx.select().from(authMigrationState).where(eq(authMigrationState.id, "legacy-accounts-v1")).for("update");
    if (state.completed) return { migrated: false };

    const legacy = await tx.select().from(users).orderBy(users.id).for("update");
    const settingRows = await tx.select().from(settings).orderBy(settings.id).for("update");
    const prepared = await prepareLegacyAccounts(legacy);

    for (const row of settingRows) {
      const login = row.data?.login;
      if (login?.username || login?.password) {
        const matchingAccount = legacy.find((user) => user.active && normalizeLegacyUsername(user.username) === normalizeLegacyUsername(login.username ?? "") && normalizeLegacyInput(user.password) === normalizeLegacyInput(login.password ?? ""));
        if (!matchingAccount) throw new AccountMigrationError("بيانات الدخول المحفوظة لا تطابق حساباً نشطاً؛ يجب مراجعتها قبل الترحيل.");
      }
    }

    for (const item of prepared) {
      await tx.insert(authUser).values(item.user);
      await tx.insert(authAccount).values(item.credential);
      await tx.update(users).set({ password: "" }).where(eq(users.id, item.user.id));
    }
    for (const row of settingRows) {
      if (!row.data?.login) continue;
      const { username: _username, password: _password, ...login } = row.data.login;
      const data = { ...row.data, login } as AppSettings;
      await tx.update(settings).set({ data, updatedAt: new Date() }).where(eq(settings.id, row.id));
    }
    await tx.update(authMigrationState).set({ completed: true }).where(eq(authMigrationState.id, "legacy-accounts-v1"));
    return { migrated: true, count: prepared.length };
  });
}
