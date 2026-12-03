import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db, ensureSchema } from "@/db";
import { invoices, parties, records } from "@/db/schema";

export async function POST(request: Request) {
  await ensureSchema();
  try {
    const body = await request.json() as { partyId: string; invoiceId?: number; amount: number; paymentMethod: string; userName: string };
    if (!body.partyId || !Number.isFinite(body.amount) || body.amount <= 0) return NextResponse.json({ error: "أدخل مبلغ تحصيل صحيحاً" }, { status: 400 });
    const result = await db.transaction(async (tx) => {
      const [party] = await tx.select().from(parties).where(eq(parties.id, body.partyId)).limit(1);
      if (!party) throw new Error("الحساب غير موجود");
      const allInvoices = await tx.select().from(invoices).where(eq(invoices.partyId, party.id)).orderBy(asc(invoices.number));
      const openInvoices = allInvoices.filter((invoice) => (invoice.type === "sale" || invoice.type === "purchase") && invoice.net - invoice.paid > 0 && (!body.invoiceId || invoice.id === body.invoiceId));
      if (!openInvoices.length) throw new Error("لا توجد فواتير مفتوحة لهذا الحساب");
      const totalDue = openInvoices.reduce((sum, invoice) => sum + Math.max(0, invoice.net - invoice.paid), 0);
      const applied = Math.min(body.amount, totalDue);
      let remaining = applied;
      for (const invoice of openInvoices) {
        if (remaining <= 0) break;
        const allocation = Math.min(remaining, invoice.net - invoice.paid);
        const newPaid = invoice.paid + allocation;
        await tx.update(invoices).set({ paid: newPaid, balanceAfter: invoice.balanceAfter - allocation, paymentMethod: body.paymentMethod, paymentType: newPaid >= invoice.net ? "نقدي" : "آجل" }).where(eq(invoices.id, invoice.id));
        remaining -= allocation;
      }
      await tx.update(parties).set({ balance: party.balance - applied }).where(eq(parties.id, party.id));
      await tx.insert(records).values({ kind: "activity", title: `تحصيل من ${party.name}`, amount: applied, details: `${applied.toFixed(2)} ج.م — ${body.paymentMethod} — بواسطة ${body.userName}` });
      return { applied, count: openInvoices.length };
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "تعذر تسجيل التحصيل" }, { status: 400 });
  }
}
