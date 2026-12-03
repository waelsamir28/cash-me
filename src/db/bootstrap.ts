import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, holds, invoices, parties, products, records, settings, users } from "./schema";
import { defaultSettings, seedCategories, seedInvoices, seedParties, seedProducts, seedUsers } from "@/lib/seed";
import type { AppSettings, BootstrapData, Invoice, PosRecord } from "@/lib/types";

let seedPromise: Promise<void> | null = null;

async function seed() {
  const existing = await db.select({ id: settings.id }).from(settings).limit(1);
  if (existing.length === 0) {
    await db.insert(settings).values({ id: "default", data: defaultSettings }).onConflictDoNothing();
    await db.insert(categories).values(seedCategories).onConflictDoNothing();
    await db.insert(products).values(defaultSettings.license.status === "trial" ? seedProducts.slice(0, 20) : seedProducts).onConflictDoNothing();
    await db.insert(parties).values(seedParties).onConflictDoNothing();
    await db.insert(users).values(seedUsers).onConflictDoNothing();
    const samples = seedInvoices();
    await db.insert(invoices).values(samples.map(({ id: _id, createdAt, ...invoice }) => ({ ...invoice, createdAt: new Date(createdAt) }))).onConflictDoNothing();
    await db.insert(records).values([
      { kind: "activity", title: "تهيئة النظام", amount: 0, details: "تم تجهيز قاعدة البيانات وكتالوج الأصناف" },
      { kind: "expense", title: "مصروفات نقل بضاعة", amount: 350, details: "نقل توريدات شركة النور للتموين" },
      { kind: "note", title: "مراجعة نواقص المخزون", amount: 0, details: "مراجعة صنف أعواد القطن قبل نهاية الوردية" },
    ]).onConflictDoNothing();
  }
}

export async function ensureSeed() {
  if (!seedPromise) seedPromise = seed().catch((error) => { seedPromise = null; throw error; });
  return seedPromise;
}

function normalizeSettings(saved?: AppSettings): AppSettings {
  if (!saved) return defaultSettings;
  return {
    ...defaultSettings,
    ...saved,
    store: { ...defaultSettings.store, ...saved.store, banner: { ...defaultSettings.store.banner, ...saved.store.banner, image: saved.store.banner?.image ?? "" } },
    barcode: { ...defaultSettings.barcode, ...saved.barcode },
    appearance: { ...defaultSettings.appearance, ...saved.appearance },
    cards: { ...defaultSettings.cards, ...saved.cards },
    license: { ...defaultSettings.license, ...saved.license },
    visibility: { ...defaultSettings.visibility, ...saved.visibility },
    animations: { ...defaultSettings.animations, ...saved.animations },
  };
}

export async function getBootstrapData(): Promise<BootstrapData> {
  await ensureSeed();
  const [productRows, categoryRows, partyRows, invoiceRows, userRows, recordRows, settingRows, holdRows] = await Promise.all([
    db.select().from(products).orderBy(products.code),
    db.select().from(categories).orderBy(categories.name),
    db.select().from(parties).orderBy(parties.name),
    db.select().from(invoices).orderBy(desc(invoices.number)),
    db.select().from(users).orderBy(users.name),
    db.select().from(records).orderBy(desc(records.createdAt)),
    db.select().from(settings).limit(1),
    // قاعدة سحابية قديمة بلا جدول المعلقين لن تكسر الإقلاع — نرجع قائمة فارغة.
    db.select().from(holds).orderBy(desc(holds.updatedAt)).catch(() => []),
  ]);
  // ختم بداية النسخة التجريبية (15 يوماً) وحفظه — مرة واحدة فقط لكل تثبيت.
  const normalized = normalizeSettings(settingRows[0]?.data);
  let stampedSettings = normalized;
  if (normalized.license?.status === "trial" && !normalized.license.trialStartedAt) {
    stampedSettings = { ...normalized, license: { ...normalized.license, trialStartedAt: new Date().toISOString() } };
    if (settingRows[0]) {
      try { await db.update(settings).set({ data: stampedSettings, updatedAt: new Date() }).where(eq(settings.id, settingRows[0].id)); }
      catch { /* الحفظ عبر الواجهة سيكفل استمرارية الختم */ }
    }
  }
  return {
    products: productRows.map((product) => ({ ...product, unitsPerBox: product.unitsPerBox || 12, boxPrice: product.boxPrice || product.price * (product.unitsPerBox || 12) })),
    categories: categoryRows,
    parties: partyRows as BootstrapData["parties"],
    users: userRows as BootstrapData["users"],
    settings: stampedSettings,
    invoices: invoiceRows.map((row): Invoice => ({ ...row, type: row.type as Invoice["type"], paymentType: row.paymentType as Invoice["paymentType"], overpaymentMode: row.overpaymentMode as Invoice["overpaymentMode"], createdAt: row.createdAt.toISOString() })),
    records: recordRows.map((row): PosRecord => ({ ...row, kind: row.kind as PosRecord["kind"], createdAt: row.createdAt.toISOString() })),
    holds: holdRows.map((row) => ({ ...row, items: row.items, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() })) as BootstrapData["holds"],
  };
}
