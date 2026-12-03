import test from "node:test";
import assert from "node:assert/strict";
import { verifyPassword } from "better-auth/crypto";
import { AccountMigrationError, prepareLegacyAccounts } from "./auth-migration.ts";

const owner = { id: "owner-1", name: "مالك", username: " Admin ", password: " password ", role: "owner", active: true };

test("prepares independent salted credentials without changing legacy data", async () => {
  const before = structuredClone(owner);
  const [first] = await prepareLegacyAccounts([owner]);
  const [second] = await prepareLegacyAccounts([owner]);
  assert.deepEqual(owner, before);
  assert.equal(first.user.username, "admin");
  assert.equal(first.user.id, owner.id);
  assert.equal(first.credential.accountId, owner.id);
  assert.equal(first.credential.providerId, "credential");
  assert.notEqual(first.credential.password, "password");
  assert.notEqual(first.credential.password, second.credential.password);
  assert.equal(await verifyPassword({ hash: first.credential.password, password: "password" }), true);
  assert.equal(await verifyPassword({ hash: first.credential.password, password: "wrong" }), false);
});

test("rejects duplicate names after legacy normalization", async () => {
  await assert.rejects(prepareLegacyAccounts([owner, { ...owner, id: "2", username: "\u200fADMIN\u00a0" }]), AccountMigrationError);
});

test("rejects invalid accounts without implicitly creating an owner", async () => {
  await assert.rejects(prepareLegacyAccounts([{ ...owner, password: "   " }]), AccountMigrationError);
  await assert.rejects(prepareLegacyAccounts([{ ...owner, role: "unknown" }]), AccountMigrationError);
  assert.deepEqual(await prepareLegacyAccounts([]), []);
});

test("retains a disabled account's status", async () => {
  const [result] = await prepareLegacyAccounts([{ ...owner, active: false }]);
  assert.equal(result.active, false);
});
