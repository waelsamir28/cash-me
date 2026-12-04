#!/usr/bin/env node
/**
 * مولّد أكواد التفعيل — أداة الدعم الفني فقط (مش جزء من واجهة البرنامج).
 * نفس خوارزمية src/lib/license.ts بالضبط: كود الجهاز + كود الباقة ← كود التفعيل.
 *
 * الاستخدام:
 *   node scripts/generate-license-key.mjs <كود الجهاز> <1Y|2Y|LIFE>
 * مثال:
 *   node scripts/generate-license-key.mjs CY-1A2B3C4D-8C 1Y
 */
const PLANS = { "1Y": "1Y", "2Y": "2Y", "LIFE": "LIFE" };

function hashText(text, seed) {
  let hash = (2166136261 ^ seed) >>> 0;
  for (let index = 0; index < text.length; index++) { hash ^= text.charCodeAt(index); hash = Math.imul(hash, 16777619) >>> 0; }
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507) >>> 0;
  return ((hash ^ (hash >>> 13)) >>> 0).toString(16).toUpperCase().padStart(8, "0").slice(0, 8);
}

function generateLicenseKey(hardwareId, planCode) {
  const source = `${hardwareId.trim().toUpperCase()}|${planCode}|CASHYOU-WAEL-2026`;
  return `CASHYOU-${planCode}-${hashText(source, 17)}-${hashText(source, 91)}`;
}

const [hardware, plan] = process.argv.slice(2);
if (!hardware || !PLANS[plan?.toUpperCase?.() ?? ""]) {
  console.error("الاستخدام: node scripts/generate-license-key.mjs <كود الجهاز> <1Y|2Y|LIFE>");
  process.exit(1);
}
console.log(generateLicenseKey(hardware, plan.toUpperCase()));
