import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db, ensureSchema } from "@/db";
import { invoices, parties, products, records } from "@/db/schema";
import type { Invoice, InvoiceType } from "@/lib/types";
import { assertCanCreate } from "@/db/limits";

const stockDirection: Record<InvoiceType, number> = { sale: -1, purchase: 1, saleReturn: 1, purchaseReturn: -1, quote: 0 };

export async function POST(request: Request) {
  await ensureSchema();
  try {
    const input = await request.json() as Invoice;
    const { id: _clientId, number: _clientNumber, createdAt: _clientDate, ...body } = input;
    if (!body.items.length) return NextResponse.json({ error: "أضف صنفاً واحداً على الأقل قبل الحفظ" }, { status: 400 });
    if (body.items.some((line) => line.qty <= 0 || line.price < 0)) return NextResponse.json({ error: "راجع الكميات والأسعار قبل الحفظ" }, { status: 400 });
    await assertCanCreate("invoices");
    const result = await db.transaction(async (tx) => {
      if (body.type === "saleReturn" || body.type === "purchaseReturn") {
        if (!body.sourceInvoiceId) throw new Error("اختر الفاتورة الأصلية قبل حفظ المرتجع");
        const [source] = await tx.select().from(invoices).where(eq(invoices.id, body.sourceInvoiceId)).limit(1);
        const expectedType = body.type === "saleReturn" ? "sale" : "purchase";
        if (!source || source.type !== expectedType || source.partyId !== body.partyId) throw new Error("الفاتورة الأصلية أو الحساب المرتبط بها غير صحيح");
        const previousReturns = await tx.select().from(invoices).where(eq(invoices.sourceInvoiceId, source.id));
        for (const line of body.items) {
          const factor = line.factor || 1;
          const original = source.items.find((item) => item.productId === line.productId && (item.factor || 1) === factor);
          if (!original) throw new Error(`${line.name} غير موجود بالوحدة المختارة في الفاتورة الأصلية`);
          const returnedBefore = previousReturns.flatMap((invoice) => invoice.items).filter((item) => item.productId === line.productId && (item.factor || 1) === factor).reduce((sum, item) => sum + item.qty, 0);
          const returnedNow = body.items.filter((item) => item.productId === line.productId && (item.factor || 1) === factor).reduce((sum, item) => sum + item.qty, 0);
          if (returnedBefore + returnedNow > original.qty + .0001) throw new Error(`كمية المرتجع من ${line.name} تتجاوز المتاح في الفاتورة الأصلية`);
        }
      }
      if (body.type !== "quote") {
        for (const line of body.items) {
          const [product] = await tx.select().from(products).where(eq(products.id, line.productId)).limit(1);
          if (!product) throw new Error(`الصنف ${line.name} غير موجود`);
          const nextStock = product.stock + stockDirection[body.type] * line.qty * (line.factor || 1);
          if (nextStock < 0) throw new Error(`الرصيد المتاح من ${line.name} هو ${product.stock} فقط`);
          await tx.update(products).set({ stock: nextStock }).where(eq(products.id, product.id));
        }
      }
      const [last] = await tx.select({ number: invoices.number }).from(invoices).orderBy(desc(invoices.number)).limit(1);
      const number = Math.max(4015, last?.number ?? 4015) + 1;
      const [created] = await tx.insert(invoices).values({ ...body, number, createdAt: new Date() }).returning();
      const balanceChange = body.type === "quote" ? 0 : body.balanceAfter - body.previousBalance;
      if (body.partyId && balanceChange !== 0) {
        const [party] = await tx.select().from(parties).where(eq(parties.id, body.partyId)).limit(1);
        if (party) await tx.update(parties).set({ balance: party.balance + balanceChange }).where(eq(parties.id, party.id));
      }
      await tx.insert(records).values({ kind: "activity", title: body.type === "quote" ? `حفظ عرض سعر رقم ${number}` : `حفظ فاتورة رقم ${number}`, amount: body.net, details: `${body.partyName} — مدفوع ${body.paid.toFixed(2)} ج.م — ${body.items.length} أصناف` });
      return created;
    });
    return NextResponse.json({ ok: true, invoice: { ...result, createdAt: result.createdAt.toISOString() } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "تعذر حفظ الفاتورة" }, { status: 400 });
  }
}
