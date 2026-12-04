"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import JsBarcode from "jsbarcode";
import { BadgeCheck, Check, Cloud, Copy, Database, Download, HardDrive, Link2, ShieldCheck, Upload, Wifi } from "lucide-react";
import { usePos } from "./store";
import { AppIcon } from "./AppIcon";
import { Toggle } from "./ui";
import { TRIAL_DAYS, keysForDevice, licensePlans, trialDaysLeft, verifyLicenseKey } from "@/lib/license";
import type { AppSettings, Product } from "@/lib/types";

function ToolShell({ title, eyebrow, description, children }: { title: string; eyebrow: string; description: string; children: ReactNode }) {
  return <div className="management-page page-scroll tool-page"><header className="page-title-row"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div></header>{children}</div>;
}

export function BarcodeTool() {
  const { products, settings, updateSettings } = usePos();
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [copies, setCopies] = useState(4);
  const product = products.find((item) => item.id === productId) ?? products[0];
  const barcode = settings.barcode ?? { width: 50, height: 32, style: "rounded" as const, showName: true, showCode: true };
  const update = (patch: Partial<AppSettings["barcode"]>) => updateSettings({ barcode: { ...barcode, ...patch } });
  return <ToolShell eyebrow="ملصقات قابلة للمسح" title="تصميم وطباعة الباركود" description="اختر الصنف والمقاس والشكل؛ السعر في المنتصف وخطوط CODE128 في أسفل الملصق."><div className="barcode-designer-layout"><section className="settings-card barcode-controls"><h3>إعدادات الملصق</h3><div className="form-grid two"><label className="span-two"><span>الصنف المطلوب</span><select value={product?.id} onChange={(event) => setProductId(event.target.value)}>{products.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.code} — {item.price.toFixed(2)} ج.م</option>)}</select></label><label><span>عرض الملصق (مم)</span><input type="number" min="30" max="100" value={barcode.width} onChange={(event) => update({ width: Math.min(100, Math.max(30, Number(event.target.value))) })} /></label><label><span>ارتفاع الملصق (مم)</span><input type="number" min="24" max="70" value={barcode.height} onChange={(event) => update({ height: Math.min(70, Math.max(24, Number(event.target.value))) })} /></label><label><span>عدد النسخ</span><input type="number" min="1" max="24" value={copies} onChange={(event) => setCopies(Math.min(24, Math.max(1, Number(event.target.value))))} /></label></div><div className="barcode-shape-options">{[["classic", "كلاسيكي"], ["rounded", "مستدير"], ["minimal", "بسيط"], ["bold", "بارز"]].map(([id, label]) => <button key={id} className={barcode.style === id ? "active" : ""} onClick={() => update({ style: id as AppSettings["barcode"]["style"] })}>{label}</button>)}</div><Toggle checked={barcode.showName} onChange={(showName) => update({ showName })} label="إظهار اسم الصنف أعلى الملصق" /><Toggle checked={barcode.showCode} onChange={(showCode) => update({ showCode })} label="إظهار الكود صغيراً أسفل الخطوط" /><button className="print-button barcode-print-button" onClick={() => window.print()}><AppIcon name="printer" size={18} />طباعة {copies} ملصقات</button></section><section className="barcode-live-preview"><div className="preview-heading"><span>معاينة المقاس الحقيقي</span><b>{barcode.width} × {barcode.height} مم</b></div>{product && <div className="print-receipt barcode-print-sheet"><div className="barcode-label-grid">{Array.from({ length: copies }).map((_, index) => <DesignedBarcodeLabel key={index} product={product} options={barcode} />)}</div></div>}</section></div></ToolShell>;
}

function DesignedBarcodeLabel({ product, options }: { product: Product; options: AppSettings["barcode"] }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => { if (ref.current) JsBarcode(ref.current, product.barcode || product.code, { format: "CODE128", width: 1.35, height: 35, margin: 2, displayValue: false }); }, [product, options.width]);
  return <div className={`designed-barcode-label style-${options.style}`} style={{ width: `${options.width}mm`, height: `${options.height}mm` }}>{options.showName && <strong className="barcode-product-name">{product.name}</strong>}<b className="barcode-price">{product.price.toFixed(2)}<small> ج.م</small></b><svg ref={ref} className="barcode-lines" />{options.showCode && <span className="barcode-small-code">{product.barcode || product.code}</span>}</div>;
}

export function ActivationTool() {
  const { settings, updateSettings, notify, products, invoices, parties, users } = usePos();
  const [key, setKey] = useState("");
  const [hardware, setHardware] = useState("");
  const [error, setError] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    let id = localStorage.getItem("cashyou-hardware");
    if (!id) { id = `CY-${crypto.randomUUID().slice(0, 8).toUpperCase()}-${navigator.hardwareConcurrency ?? 4}C`; localStorage.setItem("cashyou-hardware", id); }
    setHardware(id);
  }, []);
  const activate = () => {
    const entered = key.trim().toUpperCase();
    const plan = licensePlans.find((item) => verifyLicenseKey(hardware, item.code, entered));
    if (!plan) { setError("الكود غير صحيح لهذا الجهاز. تواصل مع الدعم لتحصل على كودك."); return; }
    const expiry = plan.years ? new Date(Date.now() + plan.years * 365 * 86400000).toLocaleDateString("ar-EG") : "بدون انتهاء";
    updateSettings({ license: { plan: plan.id, key: entered, expiry, status: "licensed" } });
    setError(""); setCelebrate(true);
    window.setTimeout(() => setCelebrate(false), 6000);
    notify(`تم تفعيل ${plan.title} وإلغاء حدود النسخة التجريبية`);
  };
  const usage = [{ label: "الأصناف", value: products.length }, { label: "الفواتير", value: invoices.length }, { label: "العملاء", value: parties.filter((party) => party.type === "customer" && party.id !== "c0").length }, { label: "المستخدمون", value: users.length }];
  const licensed = settings.license.status === "licensed";
  const daysLeft = trialDaysLeft(settings.license);
  const planKeys = useMemo(() => (hardware ? keysForDevice(hardware) : []), [hardware]);
  const usePlanKey = (planKey: string, planTitle: string) => { setKey(planKey); setError(""); notify(`كود ${planTitle} جاهز — اضغط «تفعيل البرنامج»`, "info"); };
  return <ToolShell eyebrow="الدعم الفني والترخيص" title="تفعيل برنامج CASH ME" description="اختر أحد الأنظمة الثلاث، انسخ كود التفعيل الخاص بجهازك واضغط تفعيل — أو اطلب الكود من الدعم الفني عبر واتساب.">
    <section className="activation-page-hero"><div className="activation-brand"><span><BadgeCheck size={32} /></span><div><strong>{licensed ? "النسخة الحالية مرخصة" : `النسخة التجريبية — متبقي ${daysLeft} من ${TRIAL_DAYS} يوم`}</strong><small>{licensed ? `${settings.license.plan} — ${settings.license.expiry}` : "التفعيل يلغي كل الحدود والمدة فوراً"}</small></div></div><label className="hardware-id"><span>كود الجهاز (أرسله للدعم)</span><div><code dir="ltr">{hardware || "جاري إنشاء المعرّف..."}</code><button onClick={() => { void navigator.clipboard?.writeText(hardware); notify("تم نسخ كود الجهاز", "info"); }}><Copy size={16} /></button></div></label></section>
    {!licensed && <div className="trial-days-banner">انتهت التجربة بعد {TRIAL_DAYS} يوماً ويتوقف البرنامج عن إضافة البيانات — فعّل الآن للمتابعة بلا حدود</div>}
    <section className="activation-plans">
      <div className="activation-plans-head"><h3>الأنظمة الثلاث المتاحة</h3><span>الكود مولَّد خصيصاً لكود الجهاز الظاهر بالأعلى</span></div>
      <div className="activation-plans-grid">
        {planKeys.map((plan) => (
          <div key={plan.id} className={`activation-plan-card${licensed && settings.license.plan === plan.id ? " current" : ""}`}>
            <strong>{plan.title}</strong>
            <span className="activation-plan-price"><bdi>{plan.price}</bdi> ج.م{plan.years ? ` — صلاحية ${plan.years === 1 ? "سنة" : "سنتين"}` : " — دفعة واحدة مدى الحياة"}</span>
            <span className="activation-plan-text">{plan.text}</span>
            <ul>{plan.features.map((feature) => <li key={feature}><Check size={12} />{feature}</li>)}</ul>
            <code dir="ltr">{plan.key}</code>
            <div className="activation-plan-actions">
              <button type="button" className="secondary-button" onClick={() => { void navigator.clipboard?.writeText(plan.key); notify("تم نسخ كود التفعيل", "info"); }}><Copy size={13} />نسخ الكود</button>
              <button type="button" className="primary-button" onClick={() => usePlanKey(plan.key, plan.title)}><ShieldCheck size={13} />استخدام الكود</button>
            </div>
          </div>
        ))}
      </div>
    </section>
    {!licensed && <div className="trial-usage-grid">{usage.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.value} / 20</strong><i><b style={{ width: `${Math.min(100, item.value / 20 * 100)}%` }} /></i></div>)}</div>}
    <section className="support-activate-card">
      <div className="support-activate-head">
        <span className="support-activate-icon"><ShieldCheck size={26} /></span>
        <div><h3>اطلب تفعيل نسختك من الدعم الفني</h3><p>أرسل كود الجهاز الظاهر بالأعلى عبر واتساب، وسيصلك كود التفعيل الخاص بجهازك بعد إتمام الاشتراك.</p></div>
      </div>
      <div className="support-activate-actions">
        <a className="primary-button" href={`https://wa.me/201222355769?text=${encodeURIComponent(`أرغب في تفعيل برنامج CASH ME — كود الجهاز: ${hardware}`)}`} target="_blank" rel="noreferrer"><BadgeCheck size={18} />تواصل مع الدعم للتفعيل</a>
        <a className="secondary-button" href="tel:01222355769"><Copy size={16} />01222355769</a>
      </div>
      <p className="support-activate-note">تنفيذ م/ وائل الجمال — التفعيل يتم من الدعم الفني فقط.</p>
    </section>
    <section className="activation-page-key"><label><span>كود التفعيل</span><input value={key} onChange={(event) => setKey(event.target.value)} dir="ltr" placeholder="CASHYOU-XXXX-XXXXXXXX-XXXXXXXX" /></label><button className="primary-button" onClick={activate}><ShieldCheck size={18} />تفعيل البرنامج</button></section>
    {error && <div className="form-error">{error}</div>}
    <p className="activation-note">النسخة التجريبية مدتها {TRIAL_DAYS} يوماً وبحد أقصى 20 صنفاً و20 فاتورة و20 عميلاً و20 مورداً و20 مستخدماً و20 تصنيفاً و20 سجلّاً و20 طريقة دفع. التفعيل يزيل الحدود والمدة فوراً.</p>
    <AnimatePresence>{celebrate && <motion.div className="license-celebration" initial={{ opacity: 0, y: 24, scale: .92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: .95 }}>
      <img src="/auth-logo.png" alt="" />
      <div><strong>ألف مبروك! تم تفعيل CASH ME</strong><span>{settings.license.plan} — {settings.license.expiry}</span><small>كل حدود النسخة التجريبية أُلغيت الآن. شكراً لثقتك بنا.</small></div>
      <button onClick={() => setCelebrate(false)}>تم</button>
    </motion.div>}</AnimatePresence>
  </ToolShell>;
}

export function DatabaseTool() {
  const { settings, updateSettings, notify, refresh } = usePos();
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState(settings.connection.lastStatus);
  const restoreRef = useRef<HTMLInputElement>(null);
  const connection = settings.connection;
  const setConnection = (patch: Partial<AppSettings["connection"]>) => updateSettings({ connection: { ...connection, ...patch } });
  const test = async () => {
    setTesting(true); setStatus("جاري اختبار الاتصال...");
    try { const response = await fetch("/api/connection", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: connection.mode, url: connection.cloudUrl }) }); const result = await response.json() as { message?: string; error?: string }; if (!response.ok) throw new Error(result.error); setStatus(result.message ?? "تم الاتصال"); setConnection({ lastStatus: result.message }); notify(result.message ?? "تم الاتصال"); }
    catch (error) { const message = error instanceof Error ? error.message : "فشل الاتصال"; setStatus(message); setConnection({ lastStatus: message }); notify(message, "error"); }
    finally { setTesting(false); }
  };
  const restore = async (file?: File) => {
    if (!file || !window.confirm("ستستبدل الاستعادة جميع البيانات الحالية بمحتوى النسخة. هل تريد المتابعة؟")) return;
    try { const content = JSON.parse(await file.text()) as unknown; const response = await fetch("/api/restore", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(content) }); const result = await response.json() as { message?: string; error?: string }; if (!response.ok) throw new Error(result.error); await refresh(); notify(result.message ?? "تمت الاستعادة"); }
    catch (error) { notify(error instanceof Error ? error.message : "ملف غير صالح", "error"); }
  };
  return <ToolShell eyebrow="محلي أو سحابي" title="ربط قاعدة البيانات والنسخ الاحتياطي" description="إدارة الاتصال واختباره وتنزيل نسخة كاملة أو استعادتها من صفحة واحدة."><div className="connection-modes database-page-modes"><button className={connection.mode === "local" ? "active" : ""} onClick={() => setConnection({ mode: "local" })}><HardDrive size={27} /><strong>ربط قاعدة البيانات المحلية</strong><span>ملف بيانات على هذا الجهاز مع نسخ واستعادة</span></button><button className={connection.mode === "cloud" ? "active" : ""} onClick={() => setConnection({ mode: "cloud" })}><Cloud size={27} /><strong>ربط قاعدة البيانات السحابية</strong><span>رابط اتصال مباشر واختبار مزامنة عن بُعد</span></button></div>{connection.mode === "local" ? <div className="connection-form database-page-form"><label><span>مسار ملف قاعدة البيانات المحلية</span><div className="path-input"><input value={connection.localPath} onChange={(event) => setConnection({ localPath: event.target.value })} dir="ltr" /><label className="file-picker">اختيار<input type="file" accept=".db,.sqlite,.sqlite3" onChange={(event) => { const file = event.target.files?.[0]; if (file) setConnection({ localPath: file.name }); }} /></label></div></label><div className="backup-actions"><a className="secondary-button" href="/api/backup" download onClick={(event) => { if (!window.confirm("تحتوي النسخة الاحتياطية على بيانات متجر حساسة وغير مشفّرة. احفظها في مكان آمن. هل تريد تنزيلها؟")) event.preventDefault(); }}><Download size={16} />تنزيل نسخة احتياطية</a><button className="secondary-button" onClick={() => restoreRef.current?.click()}><Upload size={16} />استعادة نسخة</button><input ref={restoreRef} hidden type="file" accept=".json" onChange={(event) => void restore(event.target.files?.[0])} /></div></div> : <div className="connection-form database-page-form"><label><span>URL / Connection String</span><div className="path-input"><Link2 size={17} /><input type="password" value={connection.cloudUrl} onChange={(event) => setConnection({ cloudUrl: event.target.value })} placeholder="postgresql://user:password@host:5432/database" dir="ltr" /></div></label></div>}<div className="connection-status database-page-status"><span><Wifi size={16} />حالة الاتصال والمزامنة</span><strong>{status}</strong></div><button className="primary-button database-test-button" disabled={testing} onClick={() => void test()}><Database size={17} />{testing ? "جاري الاختبار..." : "اختبار الاتصال وحفظ"}</button></ToolShell>;
}
