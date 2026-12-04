"use client";

import { useEffect, useRef, useState } from "react";
import { Lock } from "lucide-react";
import { usePos } from "./store";

/** شاشة القفل التلقائي — فتح بالرقم السري أو كلمة المرور إن لم يُضبط رقم سري. */
export function LockScreen() {
  const { currentUser, settings, unlock, notify } = usePos();
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const pin = settings.security?.pins?.[currentUser?.id ?? ""] ?? "";

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => { if (error) { setCode(""); setError(false); inputRef.current?.focus(); } }, [error]);

  const submit = () => {
    if (!code) return;
    if (unlock(code)) { setCode(""); }
    else { setError(true); notify(pin ? "الرقم السري غير صحيح" : "كلمة المرور غير صحيحة", "error"); }
  };

  return (
    <div className="lock-screen" role="dialog" aria-label="الشاشة مقفولة">
      <div className="lock-card">
        <img className="lock-logo" src="/logo-glossy.png" alt="CASH ME" />
        <div className="lock-icon"><Lock size={26} /></div>
        <h1>الشاشة مقفولة</h1>
        <p>مرحباً <strong>{currentUser?.name ?? ""}</strong> — أدخل {pin ? "الرقم السري" : "كلمة المرور"} لفتح البرنامج</p>
        <form onSubmit={(event) => { event.preventDefault(); submit(); }}>
          <input
            ref={inputRef}
            className={`lock-input ${error ? "error" : ""}`}
            dir="ltr"
            inputMode={pin ? "numeric" : "text"}
            type={pin ? "password" : "password"}
            maxLength={pin ? 8 : 40}
            value={code}
            onChange={(event) => setCode(pin ? event.target.value.replace(/[^0-9]/g, "") : event.target.value)}
            placeholder={pin ? "••••" : "كلمة المرور"}
            autoComplete="off"
          />
          {!pin && <small className="lock-hint">لم تضبط رقماً سرياً بعد — استخدم كلمة المرور، ويمكنك ضبط رقم سري من صفحة المستخدمين</small>}
          <button type="submit" className="lock-unlock">فتح القفل</button>
        </form>
      </div>
    </div>
  );
}