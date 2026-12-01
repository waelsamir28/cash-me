import { NextResponse } from "next/server";
import { Client } from "pg";
import { sql } from "drizzle-orm";
import { db, ensureSchema } from "@/db";

export async function POST(request: Request) {
  await ensureSchema();
  const { mode, url } = await request.json() as { mode: "local" | "cloud"; url?: string };
  try {
    if (mode === "local") {
      const result = await db.execute(sql`select current_database() as name, now() as time`);
      return NextResponse.json({ ok: true, message: `تم الاتصال بقاعدة ${result.rows[0]?.name ?? "المحلية"} بنجاح` });
    }
    if (!url?.trim()) return NextResponse.json({ error: "أدخل رابط الاتصال السحابي أولاً" }, { status: 400 });
    const client = new Client({ connectionString: url, connectionTimeoutMillis: 5000 });
    await client.connect();
    const result = await client.query("select current_database() as name");
    await client.end();
    return NextResponse.json({ ok: true, message: `الاتصال السحابي ناجح — قاعدة ${result.rows[0]?.name ?? "البيانات"}` });
  } catch (error) {
    return NextResponse.json({ error: `فشل الاتصال: ${error instanceof Error ? error.message : "تحقق من البيانات"}` }, { status: 400 });
  }
}
