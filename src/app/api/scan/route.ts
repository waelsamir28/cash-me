import { NextResponse } from "next/server";
import type { ReadableStreamDefaultController } from "node:stream/web";

/**
 * يستقبل الباركود الممسوح من كاميرا الموبايل (صفحة /camera-scan) ويعيده
 * لنافذة البرنامج المفتوحة عبر بث مباشر "/api/scan-stream".
 */
declare global {
  // eslint-disable-next-line no-var
  var __cashmeScanSink: { session: string; controller: ReadableStreamDefaultController } | undefined;
}

const sink = () => globalThis.__cashmeScanSink;

export function attachScanSink(session: string, controller: ReadableStreamDefaultController) {
  globalThis.__cashmeScanSink = { session, controller };
}

export function detachScanSink(controller: ReadableStreamDefaultController) {
  if (globalThis.__cashmeScanSink?.controller === controller) globalThis.__cashmeScanSink = undefined;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { code?: string; session?: string };
  const code = String(body.code ?? "").slice(0, 120);
  const session = String(body.session ?? "").slice(0, 64);
  if (!code) return NextResponse.json({ ok: false, error: "missing code" }, { status: 400 });
  const active = sink();
  if (!active) return NextResponse.json({ ok: false, error: "no open scanner" }, { status: 409 });
  if (session && active.session && session !== active.session) {
    return NextResponse.json({ ok: false, error: "session mismatch" }, { status: 409 });
  }
  try {
    active.controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ code })}\n\n`));
  } catch {
    return NextResponse.json({ ok: false, error: "stream closed" }, { status: 410 });
  }
  return NextResponse.json({ ok: true });
}