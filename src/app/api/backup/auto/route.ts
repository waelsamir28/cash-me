import { NextResponse } from "next/server";
import { runAutoBackup } from "@/lib/auto-backup";

export const dynamic = "force-dynamic";

/** تنفيذ نسخة احتياطية تلقائية فورية (زر «نسخة الآن» في الإعدادات). */
export async function POST() {
  const result = await runAutoBackup(true);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}