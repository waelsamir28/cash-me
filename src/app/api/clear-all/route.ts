import { NextResponse } from "next/server";
import { db, ensureSchema } from "@/db";
import { categories, invoices, parties, products, records, users } from "@/db/schema";

/**
 * مسح كل بيانات البرنامج (الأصناف، العملاء، الموردين، الفواتير، السجلات، المستخدمين،
 * الفواتير المعلقة) مع إبقاء الإعدادات والترخيص وشعار المحل وبياناته.
 * يُستدعى من واجهة المستخدم عند الضغط على "تفريغ البرنامج بالكامل".
 */
export async function DELETE() {
  try {
    await ensureSchema();
    await db.transaction(async (tx) => {
      await tx.delete(invoices);
      await tx.delete(records);
      await tx.delete(products);
      await tx.delete(parties);
      await tx.delete(categories);
      await tx.delete(users);
    });
    return NextResponse.json({ ok: true, message: "تم مسح كل البيانات بنجاح" });
  } catch (error) {
    console.error("clear-all error:", error);
    return NextResponse.json({ error: "تعذر مسح البيانات من قاعدة البيانات" }, { status: 500 });
  }
}
