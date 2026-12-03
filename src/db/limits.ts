import { sql } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "./schema";

export type LimitedEntity = "products" | "invoices" | "customers" | "suppliers" | "users" | "categories" | "records" | "holds";
const arabicNames: Record<LimitedEntity, string> = { products: "الأصناف", invoices: "الفواتير", customers: "العملاء", suppliers: "الموردين", users: "المستخدمين", categories: "التصنيفات", records: "السجلات", holds: "الفواتير المعلقة" };

export async function assertCanCreate(entity: LimitedEntity) {
  const [setting] = await db.select({ data: settings.data }).from(settings).limit(1);
  const license = setting?.data?.license;
  if (license?.status !== "trial") return;
  const start = Date.parse(license.trialStartedAt ?? "");
  if (!Number.isNaN(start) && Date.now() - start >= 15 * 86400000) {
    throw new Error("انتهت مدة النسخة التجريبية (15 يوماً) وتوقفت إضافة البيانات. فعّل البرنامج من صفحة التفعيل للمتابعة");
  }
  let query = sql`select count(*)::int as value from pos_products`;
  if (entity === "holds") query = sql`select count(*)::int as value from pos_holds`;
  if (entity === "invoices") query = sql`select count(*)::int as value from pos_invoices`;
  if (entity === "users") query = sql`select count(*)::int as value from pos_users`;
  if (entity === "categories") query = sql`select count(*)::int as value from pos_categories`;
  if (entity === "records") query = sql`select count(*)::int as value from pos_records where kind in ('expense','note')`;
  if (entity === "customers") query = sql`select count(*)::int as value from pos_parties where type = 'customer' and id <> 'c0'`;
  if (entity === "suppliers") query = sql`select count(*)::int as value from pos_parties where type = 'supplier' and id <> 's0'`;
  const result = await db.execute(query);
  if (Number(result.rows[0]?.value ?? 0) >= 20) throw new Error(`النسخة التجريبية محدودة بـ 20 في ${arabicNames[entity]}. فعّل البرنامج لإضافة المزيد`);
}
