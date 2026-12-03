import { attachScanSink, detachScanSink } from "../scan/route";

export const dynamic = "force-dynamic";

/** بث الباركود الممسوح من كاميرا الموبايل إلى ماسح الباركود المفتوح في البرنامج. */
export async function GET(request: Request) {
  const session = new URL(request.url).searchParams.get("session") ?? "";
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      attachScanSink(session, controller);
      const ping = setInterval(() => {
        try { controller.enqueue(new TextEncoder().encode(": ping\n\n")); } catch { clearInterval(ping); }
      }, 25000);
      request.signal.addEventListener("abort", () => {
        clearInterval(ping);
        detachScanSink(controller);
        try { controller.close(); } catch { /* ended */ }
      });
    },
  });
  return new Response(stream, {
    headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", connection: "keep-alive" },
  });
}