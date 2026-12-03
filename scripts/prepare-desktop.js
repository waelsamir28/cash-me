#!/usr/bin/env node
/**
 * Prepares the Electron payload: copies the Next.js standalone build into
 * desktop/payload (shipped by electron-builder as `resources/app`) and strips
 * everything the desktop app never needs, so the installer stays small.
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
  fs.copyFileSync(activation, path.join(target, "cash-me-activation-generator.html"));
}

/* ------------------------------------------------------------------ *
 * Slimming — the app only runs on the customer's machine, never builds
 * ------------------------------------------------------------------ */

/** Translate Next's generic image optimizer into a redirect to /app-logo.png */
const logoSnippet = `
process.env.CASHME_APP_LOGO = '1'
const fs = require('fs')
try {
  const express = require('next/dist/compiled/express')
  const app = express()
  app.get(/^\\/_next\\/image\\//, (req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=86400')
    res.redirect(307, '/app-logo.png')
  })
} catch {}
`;

function slimmServerEntry() {
  const file = path.join(target, "server.js");
  let source = fs.readFileSync(file, "utf8");
  if (!source.includes("CASHME_APP_LOGO")) {
    source = source.replace(
      /const dir = path\.join\(__dirname\)/,
      `const dir = path.join(__dirname)${logoSnippet}`
    );
    fs.writeFileSync(file, source);
  }
}

function removeSharpFixtures() {
  // sharp is only needed to convert uploaded images. It has a WASM fallback if
  // the native binary is missing, so the app keeps working without it.
  const candidates = [
    "@img/sharp-libvips-linux-x64",
    "@img/sharp-libvips-linuxmusl-x64",
    "@img/sharp-linux-x64",
    "@img/sharp-linuxmusl-x64",
    "@img/sharp-wasm32",
  ];
  const removed = [];
  for (const name of candidates) {
    const dir = path.join(target, "node_modules", ...name.split("/"));
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
      removed.push(name);
    }
  }
  return removed;
}

function pruneFile(file) {
  const base = path.basename(file);
  // TypeScript declarations, source maps and documentation are dead weight.
  return /\.(d\.ts|d\.cts|d\.mts|map|md|markdown|mdx|txt|ts|tsx|flow|coffee|scss|sass|less|vue|svelte)$/i.test(base)
    || /^(LICENSE|LICENCE|CHANGELOG|README|AUTHORS|PATENTS|SECURITY|HISTORY|NOTICE)(\..*)?$/i.test(base);
}

function prunePglite() {
  const dist = path.join(target, "node_modules", "@electric-sql", "pglite", "dist");
  if (!fs.existsSync(dist)) return 0;
  let bytes = 0;
  const keep = /^(index|postgres)\.(js|cjs)$|^(postgres\.wasm|postgres\.data)$/;
  for (const entry of fs.readdirSync(dist)) {
    const full = path.join(dist, entry);
    const isDir = fs.statSync(full).isDirectory();
    const isPostgresAsset = /^postgres\.(wasm|data)$/.test(entry);
    const isRuntimeJs = keep.test(entry);
    if (isDir || isPostgresAsset || isRuntimeJs) continue;
    bytes += fs.statSync(full).size;
    fs.rmSync(full, { force: true });
  }
  // The embedded engine only needs the core build, not the browser-only helpers.
  for (const folder of ["fs", "live", "worker", "vector", "contrib"]) {
    const full = path.join(dist, folder);
    if (fs.existsSync(full)) {
      fs.rmSync(full, { recursive: true, force: true });
    }
  }
  return bytes;
}

function walk(dir, onFile) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, onFile);
    else onFile(full);
  }
}

function size(dir) {
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    total += entry.isDirectory() ? size(full) : fs.statSync(full).size;
  }
  return total;
}

const before = size(target);

const removedSharp = removeSharpFixtures();

let pruned = 0;
walk(target, (file) => {
  if (!pruneFile(file)) return;
  pruned += fs.statSync(file).size;
  fs.rmSync(file, { force: true });
});

const pgliteFreed = prunePglite();
slimmServerEntry();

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

const after = size(target);
const mb = (value) => (value / 1024 / 1024).toFixed(1);
console.log(`[prepare-desktop] desktop/payload ready — ${mb(after)} MB (was ${mb(before)} MB)`);
console.log(`[prepare-desktop] removed: sharp binaries ${removedSharp.join(", ") || "none"}; pglite extras ${mb(pgliteFreed)} MB; maps/types/docs ${mb(pruned)} MB`);
