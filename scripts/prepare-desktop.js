#!/usr/bin/env node
/**
 * Prepares the Electron payload: copies the Next.js standalone build into
 * desktop/app where electron-builder picks it up as `resources/app`.
 *
 * Usage: node scripts/prepare-desktop.js   (run `npm run build` first)
 */
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const standalone = path.join(root, ".next", "standalone");
const nextDir = path.join(root, ".next");
const target = path.join(root, "desktop", "payload");

function fail(message) {
  console.error(`\n[prepare-desktop] ${message}\n`);
  process.exit(1);
}

if (!fs.existsSync(path.join(standalone, "server.js"))) {
  fail("No standalone build found. Run `npm run build` first.");
}
if (!fs.existsSync(path.join(nextDir, "static"))) {
  fail("Missing .next/static — the build looks incomplete, rebuild with `npm run build`.");
}

fs.rmSync(target, { recursive: true, force: true });
fs.mkdirSync(target, { recursive: true });

fs.cpSync(standalone, target, { recursive: true });

// Static chunks are not part of the standalone output by design.
fs.mkdirSync(path.join(target, ".next"), { recursive: true });
fs.cpSync(path.join(nextDir, "static"), path.join(target, ".next", "static"), { recursive: true });

for (const name of ["BUILD_ID", "required-server-files.json"]) {
  const source = path.join(nextDir, name);
  if (fs.existsSync(source)) fs.copyFileSync(source, path.join(target, ".next", name));
}

const publicDir = path.join(root, "public");
if (fs.existsSync(publicDir)) {
  fs.cpSync(publicDir, path.join(target, "public"), { recursive: true });
}

const activation = path.join(root, "tools", "cashyou-activation-generator.html");
if (fs.existsSync(activation)) {
  fs.copyFileSync(activation, path.join(target, "cashyou-activation-generator.html"));
}

// The embedded PostgreSQL engine must ship with its WASM binary and data file.
const pglite = path.join(target, "node_modules", "@electric-sql", "pglite", "dist");
for (const asset of ["postgres.wasm", "postgres.data"]) {
  if (!fs.existsSync(path.join(pglite, asset))) {
    fail(`Embedded database asset missing: ${path.join("desktop/payload/node_modules/@electric-sql/pglite/dist", asset)}`);
  }
}

if (!fs.existsSync(path.join(target, ".next", "BUILD_ID"))) {
  fail("Copied app is missing .next/BUILD_ID — Next.js cannot start without it.");
}

const size = (dir) => {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    total += entry.isDirectory() ? size(full) : fs.statSync(full).size;
  }
  return total;
};
console.log(`[prepare-desktop] desktop/payload ready — ${(size(target) / 1024 / 1024).toFixed(1)} MB`);
