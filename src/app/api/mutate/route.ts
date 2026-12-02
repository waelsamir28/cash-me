import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureSchema } from "@/db";
import { categories, parties, products, records, users } from "@/db/schema";
import { assertCanCreate } from "@/db/limits";

type Mutation = { action: string; payload: Record<string, unknown> };
const id = () => crypto.randomUUID();

export async function POST(request: Request) {
  await ensureSchema();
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
      const values = { ...payload, id: id() } as typeof users.$inferInsert;
      [item] = await db.insert(users).values(values).returning();
    } else if (action === "updateUser") {
      const userId = String(payload.id);
      // لا يمكن إيقاف أو نزع دور آخر مالك — وإلا يُقفل البرنامج على الجميع.
      if (payload.active === false || (payload.role && payload.role !== "owner")) {
        const [target] = await db.select().from(users).where(eq(users.id, userId));
        if (target?.role === "owner") {
          const owners = await db.select().from(users).where(eq(users.role, "owner"));
          if (owners.filter((owner) => owner.active && owner.id !== userId).length === 0) {
            return NextResponse.json({ error: "لا يمكن إيقاف آخر حساب مالك — أضف مالكاً آخر أولاً" }, { status: 400 });
          }
        }
      }
      [item] = await db.update(users).set(payload).where(eq(users.id, userId)).returning();
    } else if (action === "deleteUser") {
      const userId = String(payload.id);
      const [target] = await db.select().from(users).where(eq(users.id, userId));
      if (target?.role === "owner") {
        const owners = await db.select().from(users).where(eq(users.role, "owner"));
        if (owners.filter((owner) => owner.id !== userId).length === 0) {
          return NextResponse.json({ error: "لا يمكن حذف آخر حساب مالك في البرنامج" }, { status: 400 });
        }
      }
      await db.delete(users).where(eq(users.id, userId));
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
