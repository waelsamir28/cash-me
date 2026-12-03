import fs from "node:fs/promises";
import path from "node:path";
import { db, ensureSchema } from "@/db";
import { getBootstrapData } from "@/db/bootstrap";
import { settings as settingsTable } from "@/db/schema";
import { defaultSettings } from "@/lib/seed";
import type { AppSettings } from "@/lib/types";

/**
 * النسخ الاحتياطي التلقائي — يقرأ إعداد autoBackup من قاعدة البيانات ويكتب
 * نسخة JSON كاملة في المجلد المحدد (قرص USB أو مجلد شبكة) كل فترة محددة،
 * مع الاحتفاظ بآخر N نسخة وحذف الأقدم تلقائيًا.
 */
const PREFIX = "cashme-auto-backup-";
const MARKER = ".cashme-autobackup.json";
let timer: ReturnType<typeof setInterval> | null = null;

async function currentSettings(): Promise<AppSettings["autoBackup"]> {
  try {
    await ensureSchema();
    const rows = await db.select({ data: settingsTable.data }).from(settingsTable).limit(1);
    const saved = rows[0]?.data as Partial<AppSettings> | undefined;
    return { ...defaultSettings.autoBackup, ...(saved?.autoBackup ?? {}) };
  } catch {
    return defaultSettings.autoBackup;
  }
}

function fileName(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${PREFIX}${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}.json`;
}

/** ينفّذ نسخة احتياطية الآن — يُرجع اسم الملف أو رسالة السبب عند التعذر. */
export async function runAutoBackup(force = false): Promise<{ ok: boolean; file?: string; message: string }> {
  const config = await currentSettings();
  if (!config.enabled && !force) return { ok: false, message: "النسخ الاحتياطي التلقائي غير مفعّل" };
  if (!config.folder.trim()) return { ok: false, message: "حدّد مجلد النسخ الاحتياطي أولاً" };
  try {
    const folder = config.folder.trim();
    await fs.mkdir(folder, { recursive: true });
    // منع النسخ المكررة المتتالية (ما لم يكن الطلب يدويًا)
    if (!force) {
      try {
        const marker = JSON.parse(await fs.readFile(path.join(folder, MARKER), "utf8")) as { at?: string };
        if (marker.at && Date.now() - new Date(marker.at).getTime() < Math.max(1, config.hours) * 3600_000) {
          return { ok: false, message: "آخر نسخة قريبة جدًا — سيأخذ النظام نسخة جديدة في مواعيدها" };
        }
      } catch { /* لا توجد نسخة سابقة */ }
    }
    const now = new Date();
    const name = fileName(now);
    const data = await getBootstrapData();
    await fs.writeFile(path.join(folder, name), JSON.stringify({ application: "CASH ME", version: 1, autoBackup: true, exportedAt: now.toISOString(), data }, null, 2), "utf8");
    await fs.writeFile(path.join(folder, MARKER), JSON.stringify({ at: now.toISOString() }), "utf8");
    // الاحتفاظ بآخر N نسخة وحذف الأقدم
    try {
      const entries = (await fs.readdir(folder)).filter((entry) => entry.startsWith(PREFIX) && entry.endsWith(".json")).sort();
      const excess = entries.slice(0, Math.max(0, entries.length - Math.max(1, config.keep)));
      await Promise.all(excess.map((entry) => fs.rm(path.join(folder, entry), { force: true })));
    } catch { /* حذف الأقدم غير حرج */ }
    return { ok: true, file: path.join(folder, name), message: `تم حفظ النسخة الاحتياطية في ${path.join(folder, name)}` };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "تعذرت النسخة الاحتياطية" };
  }
}

/** يبدأ المجدول — فحص كل ١٠ دقائق واتخاذ قرار النسخ حسب الإعدادات. */
export function startAutoBackup() {
  if (timer || process.env.NEXT_RUNTIME === "edge") return;
  const tick = () => { void runAutoBackup().then((result) => { if (result.ok) console.log("[auto-backup]", result.message); }); };
  setTimeout(tick, 30_000);
  timer = setInterval(tick, 10 * 60_000);
  timer.unref?.();
}