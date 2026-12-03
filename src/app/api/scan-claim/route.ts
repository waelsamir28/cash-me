import { NextResponse } from "next/server";

/**
 * مخزن مؤقت لجلسات المسح (in-memory): كل جلسة تفتحها شاشة الفاتورة عند تشغيل
 * ماسح الكاميرا، ويُرسل هاتف الموبايل عبرها كل باركود يقرأه.
 * مفيدة حين يكون الهاتف على نفس الشبكة لكن لا يمكنه الوصول لمحرك قاعدة البيانات.
 */
declare global {
  // eslint-disable-next-line no-var
  var __cashmeScanSessions: Map<string, { at: number; device?: string }> | undefined;
}

const sessions = (globalThis.__cashmeScanSessions ??= new Map());

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { session?: string; device?: string };
  const session = String(body.session ?? "").slice(0, 64);
  if (!session) return NextResponse.json({ ok: false, error: "missing session" }, { status: 400 });
  sessions.set(session, { at: Date.now(), device: String(body.device ?? "").slice(0, 120) });
  return NextResponse.json({ ok: true });
}

/** يفحص وجود جلسة مفتوحة (يستخدمه الهاتف للتأكد أن الجهاز يستقبل). */
export async function GET(request: Request) {
  const session = new URL(request.url).searchParams.get("session") ?? "";
  return NextResponse.json({ ok: sessions.has(session) });
}