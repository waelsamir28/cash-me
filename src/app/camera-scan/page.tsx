"use client";

import { useEffect, useRef } from "react";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";

/**
 * صفحة كاميرا الموبايل — تُفتح على الهاتف عبر رمز QR من ماسح الباركود في البرنامج.
 * تمسح الباركود بكاميرا الهاتف وترسل كل قراءة إلى جهاز الكاشير (نافذة البرنامج)
 * عبر BroadcastChannel إن كانت الصفحة مفتوحة على نفس الجهاز، وإلا ترسل طلبًا
 * مباشرة إلى عنوان الخادم نفسه مع رقم جلسة الفاتورة المفتوحة.
 */
export default function CameraScanPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const countRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let reader: { stop: () => void } | null = null;
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39,
      BarcodeFormat.CODE_93, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.ITF, BarcodeFormat.CODABAR,
    ]);
    const session = new URLSearchParams(window.location.search).get("session") ?? "";
    const setStatus = (text: string, tone = "") => {
      const element = statusRef.current;
      if (!element) return;
      element.textContent = text;
      element.dataset.tone = tone;
    };
    let last = { code: "", at: 0 };
    const send = (code: string) => {
      const now = Date.now();
      if (last.code === code && now - last.at < 1800) return;
      last = { code, at: now };
      countRef.current += 1;
      const element = statusRef.current;
      if (element) element.textContent = `آخر مسح: ${code} (×${countRef.current})`;
      // نفس الجهاز (تجربة المتصفح): قناة مباشرة بدون خادم
      try { const channel = new BroadcastChannel("cashme-scan"); channel.postMessage({ code, session, at: now }); channel.close(); } catch { /* غير مدعوم */ }
      // جهاز مختلف: إرسال مباشر لجهاز الكاشير المفتوح لديه جلسة الفاتورة
      const target = new URLSearchParams(window.location.search).get("to") ?? "";
      if (target) {
        void fetch(`${target.replace(/\/+$/, "")}/api/scan`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ code, session }),
        }).catch(() => undefined);
      }
    };
    (async () => {
      try {
        const target = new URLSearchParams(window.location.search).get("to") ?? "";
        const { BrowserMultiFormatReader } = await import("@zxing/library");
        if (cancelled) return;
        const instance = new BrowserMultiFormatReader(hints);
        reader = { stop: () => instance.reset() };
        if (target) {
          void fetch(`${target.replace(/\/+$/, "")}/api/scan-claim`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ session, device: navigator.userAgent.slice(0, 80) }),
          }).catch(() => undefined);
        }
        setStatus("جارٍ فتح الكاميرا…");
        await instance.decodeFromVideoDevice(null, videoRef.current!, (result) => {
          const text = result?.getText();
          if (!text) return;
          send(text);
        });
        setStatus("وجّه الكاميرا نحو الباركود — المسح متواصل");
      } catch (error) {
        if (cancelled) return;
        const text = `${error instanceof Error ? error.name : ""} ${error instanceof Error ? error.message : ""}`;
        if (/NotAllowed|Permission/i.test(text)) setStatus("تم رفض إذن الكاميرا — اسمحوا بالوصول من إعدادات المتصفح", "error");
        else if (/NotFound|Devices/i.test(text)) setStatus("لا توجد كاميرا على هذا الجهاز", "error");
        else setStatus("تعذّر تشغيل الكاميرا — استخدموا كاميرا الكمبيوتر بدلًا منها", "error");
      }
    })();
    return () => { cancelled = true; reader?.stop?.(); };
  }, []);

  return (
    <main className="phone-scan-page" dir="rtl">
      <h1>CASH ME — كاميرا الموبايل</h1>
      <video ref={videoRef} muted playsInline autoPlay />
      <p ref={statusRef} className="phone-scan-status">جارٍ التحميل…</p>
    </main>
  );
}