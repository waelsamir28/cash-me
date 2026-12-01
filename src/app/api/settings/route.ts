import { NextResponse } from "next/server";
import { db, ensureSchema } from "@/db";
import { settings } from "@/db/schema";
import type { AppSettings } from "@/lib/types";

export async function PUT(request: Request) {
  await ensureSchema();
  try {
    const data = await request.json() as AppSettings;
    await db.insert(settings).values({ id: "default", data, updatedAt: new Date() }).onConflictDoUpdate({ target: settings.id, set: { data, updatedAt: new Date() } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "تعذر حفظ الإعدادات" }, { status: 500 });
  }
}
