import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db, ensureSchema } from "@/db";
import { holds } from "@/db/schema";
import type { HeldInvoice, InvoiceLine } from "@/lib/types";
import { assertCanCreate } from "@/db/limits";

const id = () => crypto.randomUUID();

export async function GET() {
  await ensureSchema();
  try {
    const rows = await db.select().from(holds).orderBy(desc(holds.updatedAt));
    return NextResponse.json({ ok: true, holds: rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() })) });
  } catch {
    // قاعدة سحابية قديمة بلا الجدول — قائمة فارغة بدل كسر الواجهة.
    return NextResponse.json({ ok: true, holds: [] as HeldInvoice[] });
  }
}

export async function POST(request: Request) {
  await ensureSchema();
  try {
    const body = (await request.json()) as Partial<HeldInvoice> & { items?: InvoiceLine[] };
    if (!body.items?.length) return NextResponse.json({ error: "الفاتورة المعلقة تحتاج صنفاً واحداً على الأقل" }, { status: 400 });
    const net = Number(body.net ?? body.items.reduce((sum, line) => sum + line.total, 0));
    const docTypes = new Set(["sale", "purchase", "saleReturn", "purchaseReturn", "quote"]);
    const values = {
      id: typeof body.id === "string" && body.id ? body.id : id(),
      docType: typeof body.docType === "string" && docTypes.has(body.docType) ? body.docType : "sale",
      partyId: String(body.partyId ?? ""),
      partyName: String(body.partyName ?? ""),
      paymentMethod: String(body.paymentMethod ?? ""),
      paymentType: body.paymentType === "آجل" ? "آجل" : "نقدي",
      items: body.items,
      net,
      userName: String(body.userName ?? ""),
      updatedAt: new Date(),
    };
    const existing = body.id ? await db.select({ id: holds.id }).from(holds).where(eq(holds.id, body.id)).limit(1) : [];
    let row;
    if (existing.length) {
      [row] = await db.update(holds).set(values).where(eq(holds.id, values.id)).returning();
    } else {
      await assertCanCreate("holds");
      [row] = await db.insert(holds).values({ ...values, createdAt: new Date() }).returning();
    }
    return NextResponse.json({ ok: true, hold: { ...row, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "تعذر حفظ الفاتورة المعلقة" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  await ensureSchema();
  try {
    const holdId = new URL(request.url).searchParams.get("id") ?? "";
    if (!holdId) return NextResponse.json({ error: "معرف الفاتورة المعلقة مطلوب" }, { status: 400 });
    await db.delete(holds).where(eq(holds.id, holdId));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "تعذر حذف الفاتورة المعلقة" }, { status: 400 });
  }
}