import test from 'node:test';
import assert from 'node:assert/strict';
import { BackupValidationError, readBackup, validateBackup } from './backup-validation.ts';

const backup = () => ({ application: 'CASH ME', data: { categories: [], products: [], parties: [], users: [], invoices: [], records: [], settings: {} } });
const request = (body, headers = {}) => new Request('http://localhost/api/restore', { method: 'POST', body, headers });

test('accepts supported legacy backup names', () => {
  for (const name of ['CASH ME', 'Cash-Me', 'CASH YOU']) {
    const value = backup();
    value.application = name;
    assert.doesNotThrow(() => validateBackup(value));
  }
});

test('rejects missing or malformed data before restore', () => {
  const value = backup();
  delete value.data.parties;
  assert.throws(() => validateBackup(value), BackupValidationError);
  assert.throws(() => validateBackup({ ...backup(), data: { ...backup().data, users: [null] } }), BackupValidationError);
  assert.throws(() => validateBackup({ ...backup(), data: { ...backup().data, invoices: [{ createdAt: 'invalid' }] } }), BackupValidationError);
});

test('rejects invalid JSON and oversized declared or streamed bodies', async () => {
  await assert.rejects(readBackup(request('{')), BackupValidationError);
  await assert.rejects(readBackup(request('{}', { 'content-length': String(26 * 1024 * 1024) })), (error) => error.status === 413);
  await assert.rejects(readBackup(request('x'.repeat(25 * 1024 * 1024 + 1))), (error) => error.status === 413);
});

test('parses a valid backup', async () => {
  const value = await readBackup(request(JSON.stringify(backup())));
  assert.doesNotThrow(() => validateBackup(value));
});
