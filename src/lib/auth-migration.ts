import { createHash, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";

export interface LegacyAccount {
  id: string;
  name: string;
  username: string;
  password: string;
  role: string;
  active: boolean;
}

export class AccountMigrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccountMigrationError";
  }
}

// The old login form removed these characters before comparing credentials.
export function normalizeLegacyInput(value: string): string {
  return value.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\u00a0/g, " ").trim();
}

export function normalizeLegacyUsername(value: string): string {
  return normalizeLegacyInput(value).toLowerCase();
}

export async function prepareLegacyAccounts(accounts: LegacyAccount[]) {
  const usernames = new Set<string>();
  const ids = new Set<string>();
  const validRoles = new Set(["owner", "مدير النظام", "كاشير", "محاسب", "مخزن"]);
  const prepared = accounts.map((account) => {
    if (!account || typeof account.id !== "string" || !account.id.trim() || typeof account.name !== "string" || !account.name.trim() || typeof account.username !== "string" || typeof account.password !== "string" || typeof account.active !== "boolean" || !validRoles.has(account.role)) {
      throw new AccountMigrationError("تحتوي الحسابات على بيانات غير صالحة؛ لم يتم ترحيل أي حساب.");
    }
    const username = normalizeLegacyUsername(account.username);
    const password = normalizeLegacyInput(account.password);
    if (!username || !password || username.length > 255 || password.length > 1024) {
      throw new AccountMigrationError("تحتوي الحسابات على بيانات دخول غير صالحة؛ لم يتم ترحيل أي حساب.");
    }
    if (usernames.has(username) || ids.has(account.id)) {
      throw new AccountMigrationError("توجد حسابات متعارضة؛ لم يتم ترحيل أي حساب.");
    }
    usernames.add(username);
    ids.add(account.id);
    return { account, username, password };
  });

  return Promise.all(prepared.map(async ({ account, username, password }) => ({
    user: {
      id: account.id,
      name: account.name,
      username,
      displayUsername: normalizeLegacyInput(account.username),
      email: `${createHash("sha256").update(account.id).digest("hex")}@accounts.invalid`,
      emailVerified: false,
    },
    credential: {
      id: randomUUID(),
      userId: account.id,
      accountId: account.id,
      providerId: "credential" as const,
      password: await hashPassword(password),
    },
    role: account.role,
    active: account.active,
  })));
}
