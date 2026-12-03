const { createRequire, Module } = require('node:module');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const projectRequire = createRequire(path.join(root, 'package.json'));
const ts = projectRequire('typescript');
const { PGlite } = projectRequire('@electric-sql/pglite');
const { drizzle } = projectRequire('drizzle-orm/pglite');

function loadTs(file, overrides = {}) {
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  const mod = new Module(file, module);
  mod.filename = file;
  mod.paths = Module._nodeModulePaths(root);
  mod.require = (name) => name in overrides ? overrides[name] : projectRequire(name);
  mod._compile(compiled, file);
  return mod.exports;
}

(async () => {
  const pg = new PGlite();
  await pg.exec('create table pos_users (id text primary key, name text not null, username text not null unique, password text not null, role text not null, active boolean not null default true)');
  const db = drizzle(pg);
  const schema = loadTs(path.join(root, 'src/db/schema.ts'));
  const route = loadTs(path.join(root, 'src/app/api/mutate/route.ts'), { '@/db': { db, ensureSchema: async () => {} }, '@/db/schema': schema, '@/db/limits': { assertCanCreate: async () => {} } });
  const mutate = (action, payload) => route.POST(new Request('http://localhost/api/mutate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, payload }) }));
  const owner = (id, active) => ({ id, name: id, username: id, password: 'test', role: 'owner', active });
  await db.insert(schema.users).values([owner('active', true), owner('inactive', false)]);
  assert.equal((await mutate('deleteUser', { id: 'active' })).status, 400);
  assert.equal((await mutate('updateUser', { id: 'active', active: false })).status, 400);
  assert.equal((await mutate('deleteUser', { id: 'inactive' })).status, 200);
  await db.insert(schema.users).values(owner('second', true));
  const results = await Promise.all([mutate('deleteUser', { id: 'active' }), mutate('deleteUser', { id: 'second' })]);
  assert.deepEqual(results.map((result) => result.status).sort(), [200, 400]);
  const remaining = await db.select().from(schema.users);
  assert.equal(remaining.filter((user) => user.active && user.role === 'owner').length, 1);
  await pg.close();
  console.log('Owner guard: inactive owner, update, delete, and concurrent deletes passed on isolated PGlite.');
})().catch((error) => { console.error(error); process.exitCode = 1; });
