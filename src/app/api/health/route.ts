import { db, ensureSchema } from "@/db";
import { sql } from "drizzle-orm";
import { ensureSeed } from "@/db/bootstrap";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
    await ensureSchema();
    await ensureSeed();
    const result = await db.execute(sql`select (select count(*)::int from pos_products) as products, (select count(*)::int from pos_invoices) as invoices, (select count(*)::int from pos_users) as users`);
    return Response.json({ ok: true, products: result.rows[0]?.products ?? 0, invoices: result.rows[0]?.invoices ?? 0, users: result.rows[0]?.users ?? 0 });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
