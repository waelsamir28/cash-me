"use client";

import { useEffect, useState } from "react";
import { Download, Loader2, X } from "lucide-react";

type UpdateInfo = { version: string; downloaded?: boolean };
type UpdateApi = {
  onAvailable: (callback: (info: UpdateInfo) => void) => () => void;
  install: () => void;
  check: () => void;
};

function desktopUpdateApi(): UpdateApi | undefined {
  const bridge = (window as unknown as { cashmeDesktop?: { updateApi?: UpdateApi } }).cashmeDesktop;
  return bridge?.updateApi;
}

/**
 * إشعار التحديث التلقائي — يظهر داخل البرنامج فقط في نسخة الويندوز عندما
 * يصدر إصدار أحدث على GitHub Releases، وبه زر «تحديث الآن» ينزّل التحديث
 * ويثبّته بعد اكتمال التنزيل.
 */
export function UpdateNotice() {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const api = typeof window !== "undefined" ? desktopUpdateApi() : undefined;
    if (!api) return;
    const unsubscribe = api.onAvailable((received) => setInfo(received));
    api.check();
    return unsubscribe;
  }, []);

  if (!info || dismissed) return null;
  const api = typeof window !== "undefined" ? desktopUpdateApi() : undefined;
  return (
    <div className="update-notice" dir="rtl" role="status">
      <strong>{info.downloaded ? `تم تنزيل التحديث ${info.version}` : `إصدار جديد متاح: ${info.version}`}</strong>
      <p>{info.downloaded ? "التحديث جاهز — سيُغلق البرنامج لثباته الآن." : "صدر إصدار أحدث من CASH ME — اضغط تحديث الآن لتنزيله وتثبيته تلقائيًا."}</p>
      <div className="update-notice-actions">
        {!info.downloaded && <button type="button" className="primary-button" onClick={() => api?.install()}><Download size={15} />تحديث الآن</button>}
        {info.downloaded && <Loader2 size={15} className="update-notice-spinner" />}
        <button type="button" className="secondary-button" onClick={() => setDismissed(true)}>لاحقًا</button>
        <button type="button" className="update-notice-close" onClick={() => setDismissed(true)} aria-label="إغلاق إشعار التحديث"><X size={14} /></button>
      </div>
    </div>
  );
}