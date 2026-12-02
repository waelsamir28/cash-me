import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, parties, products, records, users } from "@/db/schema";
import { assertCanCreate } from "@/db/limits";

type Mutation = { action: string; payload: Record<string, unknown> };
const id = () => crypto.randomUUID();

export async function POST(request: Request) {
  try {
    const { action, payload } = await request.json() as Mutation;
    let item: unknown = null;
    if (action === "addProduct") {
      await assertCanCreate("products");
      const values = { ...payload, id: id() } as typeof products.$inferInsert;
      [item] = await db.insert(products).values(values).returning();
    } else if (action === "updateProduct") {
      const productId = String(payload.id);
      [item] = await db.update(products).set(payload).where(eq(products.id, productId)).returning();
    } else if (action === "deleteProduct") {
      await db.delete(products).where(eq(products.id, String(payload.id)));
    } else if (action === "addParty") {
      await assertCanCreate(payload.type === "supplier" ? "suppliers" : "customers");
      const values = { ...payload, id: id() } as typeof parties.$inferInsert;
      [item] = await db.insert(parties).values(values).returning();
    } else if (action === "updateParty") {
      const partyId = String(payload.id);
      [item] = await db.update(parties).set(payload).where(eq(parties.id, partyId)).returning();
    } else if (action === "addCategory") {
      await assertCanCreate("categories");
      const values = { ...payload, id: id() } as typeof categories.$inferInsert;
      [item] = await db.insert(categories).values(values).returning();
    } else if (action === "addUser") {
      await assertCanCreate("users");
      const name = String(payload.name ?? "").trim();
      const username = String(payload.username ?? "").trim();
      const password = String(payload.password ?? "");
      if (!name || !username || password.length < 4) return NextResponse.json({ error: "أدخل الاسم واسم المستخدم وكلمة مرور من ٤ أحرف على الأقل" }, { status: 400 });
      const values = { ...payload, name, username, password, role: String(payload.role ?? "مستخدم"), active: true, id: id() } as typeof users.$inferInsert;
      [item] = await db.insert(users).values(values).returning();
    } else if (action === "updateUser") {
      const userId = String(payload.id);
      [item] = await db.update(users).set(payload).where(eq(users.id, userId)).returning();
    } else if (action === "deleteUser") {
      await db.delete(users).where(eq(users.id, String(payload.id)));
    } else if (action === "addRecord") {
      await assertCanCreate("records");
      [item] = await db.insert(records).values(payload as typeof records.$inferInsert).returning();
      if (item && typeof item === "object" && "createdAt" in item && item.createdAt instanceof Date) item = { ...item, createdAt: item.createdAt.toISOString() };
    } else if (action === "deleteRecord") {
      await db.delete(records).where(eq(records.id, Number(payload.id)));
    } else {
      return NextResponse.json({ error: "العملية غير معروفة" }, { status: 400 });
    }
    return NextResponse.json({ ok: true, item });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "تعذر تنفيذ العملية" }, { status: 400 });
  }
}
