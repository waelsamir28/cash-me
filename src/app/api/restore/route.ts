import { NextResponse } from "next/server";
import { db, ensureSchema } from "@/db";
import { categories, invoices, parties, products, records, settings, users } from "@/db/schema";
import type { BootstrapData } from "@/lib/types";

export async function POST(request: Request) {
  await ensureSchema();
  try {
    const backup = await request.json() as { application?: string; data?: BootstrapData };
    if (!["CASH ME", "Cash-Me", "CASH YOU"].includes(String(backup.application)) || !backup.data || !Array.isArray(backup.data.products) || !Array.isArray(backup.data.users)) return NextResponse.json({ error: "ملف النسخة الاحتياطية غير صالح أو غير مخصص لبرنامج Cash-Me" }, { status: 400 });
    const data = backup.data;
    await db.transaction(async (tx) => {
      await tx.delete(invoices); await tx.delete(records); await tx.delete(products); await tx.delete(parties); await tx.delete(categories); await tx.delete(users);
      if (data.categories.length) await tx.insert(categories).values(data.categories);
      if (data.products.length) await tx.insert(products).values(data.products);
      if (data.parties.length) await tx.insert(parties).values(data.parties);
      if (data.users.length) await tx.insert(users).values(data.users);
      if (data.invoices.length) await tx.insert(invoices).values(data.invoices.map(({ id: _id, createdAt, ...invoice }) => ({ ...invoice, createdAt: new Date(createdAt) })));
      if (data.records.length) await tx.insert(records).values(data.records.map(({ id: _id, createdAt, ...record }) => ({ ...record, createdAt: new Date(createdAt) })));
      await tx.insert(settings).values({ id: "default", data: data.settings, updatedAt: new Date() }).onConflictDoUpdate({ target: settings.id, set: { data: data.settings, updatedAt: new Date() } });
    });
    return NextResponse.json({ ok: true, message: "تمت استعادة النسخة الاحتياطية بنجاح" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "فشلت الاستعادة" }, { status: 400 });
  }
}
