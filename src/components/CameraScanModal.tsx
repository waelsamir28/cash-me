"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType, EncodeHintType, QRCodeWriter } from "@zxing/library";
import { Camera, CameraOff, Check, Smartphone, ExternalLink } from "lucide-react";
import { usePos } from "./store";
import { Modal } from "./ui";

type ScanPayload = { onScan?: (code: string) => void };

function messageFor(error: unknown) {
  const text = `${error instanceof Error ? error.name : ""} ${error instanceof Error ? error.message : ""}`;
  if (/NotAllowed|Permission/i.test(text)) return "تم رفض إذن الكاميرا — اسمحوا للبرنامج بالوصول إلى الكاميرا ثم أعيدوا فتح الماسح.";
  if (/NotFound|Devices/i.test(text)) return "لا توجد كاميرا متصلة بهذا الجهاز.";
  if (/NotReadable|TrackStart/i.test(text)) return "الكاميرا مشغولة من تطبيق آخر — أغلقوه وحاولوا مرة أخرى.";
  return (error instanceof Error && error.message) || "تعذّر تشغيل الكاميرا على هذا الجهاز.";
}

/**
 * ماسح باركود بالكاميرا — للأجهزة التي لا تملك ماسحًا ليزريًا.
 * المسح متواصل: كل باركود يُقرأ يُرسل فورًا لـ onScan (إضافة الصنف للفاتورة)
 * مع منع تكرار نفس الكود خلال أقل من ثانيتين.
 *
 * ملاحظة هامة: كاميرا الموبايل لا يمكن فتحها من داخل برنامج ويندوز (EXE) —
 * متصفح الهاتف هو الوحيد الذي يملك صلاحية الوصول لكاميرته، لذلك يُعرض هنا
 * رابط QR يفتح نفس الصفحة على هاتف، فيُستخدم الهاتف ككاميرا لاسلكية.
 * (على الكمبيوتر يتم استخدام كاميرا الويب مباشرة.)
 */
export function CameraScanModal() {
  const { modal, closeModal, beep, openUrl } = usePos();
  const open = modal?.type === "cameraScan";
  const payload = open ? (modal.data as ScanPayload | null) : null;
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const genRef = useRef(0);
  const openRef = useRef(false);
  const lastRef = useRef({ code: "", at: 0 });
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [lastCode, setLastCode] = useState("");
  const [count, setCount] = useState(0);
  const [phoneQr, setPhoneQr] = useState("");
  const [phoneReady, setPhoneReady] = useState(true);
  const [phoneSession] = useState(() => Math.random().toString(36).slice(2, 10));

  const stop = useCallback(() => {
    genRef.current += 1;
    controlsRef.current?.stop();
    controlsRef.current = null;
    setScanning(false);
  }, []);

  const startWith = useCallback(async (id?: string) => {
    const video = videoRef.current;
    if (!video) return;
    stop();
    const generation = genRef.current;
    setError("");
    setScanning(true);
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39,
      BarcodeFormat.CODE_93, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.ITF, BarcodeFormat.CODABAR,
    ]);
    const reader = new BrowserMultiFormatReader(hints);
    try {
      const controls = await reader.decodeFromVideoDevice(id, video, (result) => {
        const text = result?.getText();
        if (!text) return;
        const now = Date.now();
        if (lastRef.current.code === text && now - lastRef.current.at < 1800) return;
        lastRef.current = { code: text, at: now };
        setLastCode(text);
        setCount((value) => value + 1);
        beep(880);
        payload?.onScan?.(text);
      });
      // أُلغي البدء (إغلاق الماسح أو تبديل كاميرا) — أوقف البث الجديد فورًا
      if (generation !== genRef.current || !openRef.current) { controls.stop(); return; }
      controlsRef.current = controls;
    } catch (err) {
      if (generation !== genRef.current) return;
      setScanning(false);
      setError(messageFor(err));
    }
  }, [beep, payload, stop]);

  useEffect(() => {
    openRef.current = Boolean(open);
    if (!open) { stop(); return; }
    let cancelled = false;
    setError(""); setLastCode(""); setCount(0); lastRef.current = { code: "", at: 0 }; setPhoneQr("");
    // قناة الموبايل (نافذة كاميرا الهاتف تعمل بدون خادم وتبث عبرها)
    let channel: BroadcastChannel | null = null;
    const receivePhone = (code: string, at: number) => {
      if (!code) return;
      if (lastRef.current.code === code && at - lastRef.current.at < 1800) return;
      lastRef.current = { code, at };
      setLastCode(code);
      setCount((value) => value + 1);
      beep(880);
      setPhoneReady(true);
      payload?.onScan?.(code);
    };
    try {
      channel = new BroadcastChannel("cashme-scan");
      channel.onmessage = (event) => {
        const data = event.data as { code?: string; at?: number } | null;
        receivePhone(String(data?.code ?? ""), Number(data?.at ?? Date.now()));
      };
    } catch { /* غير مدعوم — نكتفي ببث الخادم */ }
    // بث الباركود من كاميرا الموبايل إلى الفاتورة المفتوحة
    const source = new EventSource(`/api/scan-stream?session=${phoneSession}`);
    source.onmessage = (event) => {
      try {
        const data = JSON.parse(String(event.data)) as { code?: string };
        receivePhone(String(data.code ?? ""), Date.now());
      } catch { /* ignore malformed */ }
    };
    source.addEventListener("error", () => setPhoneReady(false));
    source.onopen = () => setPhoneReady(true);
    (async () => {
      try {
        // الأولوية لعنوان الشبكة المحلية من غلاف الويندوز، ثم رأس الطلب، ثم الأصل.
        let base = "";
        try {
          const bridge = (window as unknown as { cashmeDesktop?: { serverUrl?: () => Promise<string> } }).cashmeDesktop;
          base = String((await bridge?.serverUrl?.()) ?? "").replace(/\/+$/, "");
        } catch { base = ""; }
        if (!base) {
          const response = await fetch("/api/public-url");
          const info = await response.json() as { url?: string };
          base = String(info.url ?? "").replace(/\/+$/, "");
        }
        if (!base || /127\.|localhost/i.test(base)) {
          const response = await fetch("/api/public-url");
          const info = await response.json() as { url?: string };
          base = String(info.url ?? "").replace(/\/+$/, "") || window.location.origin;
        }
        if (!base) return;
        const link = `${base.replace(/\/+$/, "")}/camera-scan?to=${encodeURIComponent(base)}&session=${phoneSession}`;
        const matrix = new QRCodeWriter().encode(link, BarcodeFormat.QR_CODE, 0, 0, { [EncodeHintType.CHARACTER_SET]: "utf-8" } as never);
        const cell = 4, margin = cell * 2;
        const columns = matrix.getWidth(), rows = matrix.getHeight();
        const width = columns * cell + margin * 2, height = rows * cell + margin * 2;
        const canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "#0f172a";
        for (let row = 0; row < rows; row += 1) for (let col = 0; col < columns; col += 1) if (matrix.get(col, row)) ctx.fillRect(margin + col * cell, margin + row * cell, cell, cell);
        setPhoneQr(canvas.toDataURL("image/png"));
      } catch { setPhoneQr(""); }
    })();
    (async () => {
      try {
        const list = await BrowserMultiFormatReader.listVideoInputDevices();
        if (cancelled) return;
        setDevices(list);
        const preferred = list.find((device) => /back|rear|خلف/i.test(device.label)) ?? list[0];
        const id = preferred?.deviceId ?? "";
        setDeviceId(id);
        if (!list.length) { setError("لا توجد كاميرا متصلة بهذا الجهاز."); return; }
        await startWith(id || undefined);
      } catch (err) {
        if (!cancelled) setError(messageFor(err));
      }
    })();
    return () => { cancelled = true; stop(); source.close(); channel?.close(); };
  }, [open, startWith, stop, beep, payload, phoneSession]);

  return (
    <Modal open={open} onClose={closeModal} title="ماسح الباركود بالكاميرا" subtitle="وجّه الكاميرا نحو الباركود — المسح متواصل والصنف يُضاف للفاتورة فورًا" width={560} className="camera-scan-modal">
      <div className={`camera-stage${error ? " has-error" : ""}`}>
        <video ref={videoRef} muted playsInline autoPlay />
        {!error && scanning && <div className="camera-scanline" />}
        {error && <div className="camera-error"><CameraOff size={32} /><p>{error}</p></div>}
        {lastCode && !error && <div className="camera-last"><Check size={15} /> آخر مسح: <bdi dir="ltr">{lastCode}</bdi><em>×{count}</em></div>}
      </div>
      <div className="camera-controls">
        {devices.length > 1 && (
          <select value={deviceId} onChange={(event) => { const id = event.target.value; setDeviceId(id); void startWith(id); }}>
            {devices.map((device, index) => <option key={device.deviceId} value={device.deviceId}>{device.label || `كاميرا ${index + 1}`}</option>)}
          </select>
        )}
        <span className="camera-hint">يدعم EAN-13 / EAN-8 / CODE-128 / CODE-39 / CODE-93 / UPC / ITF</span>
        <button type="button" className="secondary-button" onClick={closeModal}><Camera size={15} /> إغلاق الماسح</button>
      </div>
      <div className="camera-phone">
        <div>
          <strong><Smartphone size={14} /> استخدموا كاميرا الموبايل</strong>
          <p>كاميرا الموبايل لا تُفتح من داخل برنامج ويندوز — افتحوا نافذة كاميرا الهاتف بضغطة واحدة، ثم وجّهوا كاميرا الهاتف نحو الباركود وسيصل المسح لهذه الفاتورة فورًا.</p>
          <div className="camera-phone-actions">
            <button type="button" className="primary-button" onClick={() => openUrl("")}><Smartphone size={14} /> فتح كاميرا الموبايل</button>
            {phoneQr && <button type="button" className="secondary-button" onClick={() => { void navigator.clipboard?.writeText(`${window.location.origin.replace(/\/+$/, "")}/camera-scan?to=${encodeURIComponent(window.location.origin)}&session=${phoneSession}`); }}><ExternalLink size={14} /> نسخ رابط المتصفح</button>}
          </div>
          <p className={`camera-phone-state ${phoneReady ? "ready" : ""}`}>{phoneReady ? "✓ جهاز الموبايل متصل — أي مسح سيصل فورًا" : "بانتظار اتصال الموبايل…"}</p>
        </div>
        {phoneQr && <img src={phoneQr} alt="رمز QR لفتح كاميرا الموبايل" />}
      </div>
    </Modal>
  );
}