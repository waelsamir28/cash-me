"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Check, ChevronDown, ChevronUp, Cloud, Download, ImagePlus, Sparkles, Trash2, Upload } from "lucide-react";
import { menuLabels, modules } from "@/lib/modules";
import { summaryLabels, type AppSettings, type Invoice, type SummaryAlign, type SummaryKey } from "@/lib/types";
import { Receipt } from "./Receipt";
import { defaultSettings } from "@/lib/seed";
import { mergeSettings, usePos } from "./store";
import { AppIcon } from "./AppIcon";
import { StoreLogo, Toggle } from "./ui";
import { fonts, fontWeights } from "@/lib/fonts";
import { BackgroundSettings } from "./BackgroundSettings";

/** يحجّم الصورة ويحوّلها dataURL لتُحفظ داخل الإعدادات (تعمل مع التصدير والاستعادة). */
async function readScaledImageDataUrl(file: File, maxSide = 1920, quality = 0.82) {
  const source = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("تعذرت قراءة الصورة")); reader.readAsDataURL(file); });
  const element = await new Promise<HTMLImageElement>((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error("صيغة الصورة غير مدعومة")); img.src = source; });
  const scale = Math.min(1, maxSide / Math.max(element.width, element.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(element.width * scale));
  canvas.height = Math.max(1, Math.round(element.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("تعذرت معالجة الصورة على هذا الجهاز");
  context.drawImage(element, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

/** يستدعي جولة الترحيب في نسخة الويندوز (لا يوجد أي أثر في المتصفح). */
function replayTour(images: string[]) {
  const bridge = (window as unknown as { cashmeDesktop?: { replayTour?: (images: string[]) => Promise<boolean> } }).cashmeDesktop;
  return bridge?.replayTour?.(images);
}

/** فاتورة تجريبية للمعاينة الحية في محرر الفاتورة — لا تُحفظ ولا تُطبع. */
const demoInvoice: Invoice = {
  id: 0, number: 1001, type: "sale", partyId: "c0", partyName: "عميل تجريبي", paymentMethod: "نقدي", paymentType: "نقدي",
  items: [
    { productId: "p1", code: "1001", name: "صنف تجريبي ١", unit: "قطعة", qty: 2, price: 25, total: 50, factor: 1, saleUnit: "piece" },
    { productId: "p2", code: "1002", name: "صنف تجريبي ٢", unit: "قطعة", qty: 1, price: 120, total: 120, factor: 1, saleUnit: "piece" },
  ],
  net: 170, paid: 200, previousBalance: 0, balanceAfter: -30, overpaymentMode: "change", createdAt: new Date().toISOString(), userName: "م/ وائل الجمال", sourceInvoiceId: null,
};

/** ثيمات جاهزة لشاشة البيع — ضغطة واحدة تنقل كل الألوان الـ18. */
const salePresets: { id: string; name: string; theme: AppSettings["saleTheme"] }[] = [
  { id: "light", name: "فاتح كلاسيك", theme: defaultSettings.saleTheme },
  { id: "dark", name: "داكن", theme: { barFrom: "#0b1220", barTo: "#182236", barText: "#f1f5f9", stripBg: "#0f172a", inputBg: "#1e293b", inputText: "#e2e8f0", inputBorder: "#334155", cardBg: "#1e293b", cardText: "#e2e8f0", cardPrice: "#7dd3fc", tableHeadBg: "#0f172a", tableHeadText: "#cbd5e1", tableAlt: "#151f33", btnNew: "#334155", btnPay: "#f97316", btnPrint: "#16a34a", btnSave: "#22c55e", screenBg: "#0b1220" } },
  { id: "midnight", name: "أزرق ليلي", theme: { barFrom: "#0a1b34", barTo: "#123a6b", barText: "#ffffff", stripBg: "#0a1b34", inputBg: "#0f2547", inputText: "#dbeafe", inputBorder: "#1e3a6e", cardBg: "#0f2547", cardText: "#e0ecff", cardPrice: "#60a5fa", tableHeadBg: "#0a1b34", tableHeadText: "#93c5fd", tableAlt: "#0d2140", btnNew: "#1e3a6e", btnPay: "#fb923c", btnPrint: "#22c55e", btnSave: "#4ade80", screenBg: "#081428" } },
  { id: "forest", name: "أخضر داكن", theme: { barFrom: "#052e16", barTo: "#14532d", barText: "#f0fdf4", stripBg: "#052e16", inputBg: "#143d24", inputText: "#dcfce7", inputBorder: "#166534", cardBg: "#143d24", cardText: "#dcfce7", cardPrice: "#4ade80", tableHeadBg: "#052e16", tableHeadText: "#86efac", tableAlt: "#0e3a20", btnNew: "#166534", btnPay: "#f59e0b", btnPrint: "#22c55e", btnSave: "#86efac", screenBg: "#04210f" } },
];

/** خانة التقاط اختصار — اضغط الزر ثم اضغط مفتاح الاختصار المطلوب في الكيبورد. */
function KeyCapture({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [listening, setListening] = useState(false);
  useEffect(() => {
    if (!listening) return;
    const handler = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") { setListening(false); return; }
      if (["Control", "Meta", "Shift", "Alt"].includes(event.key)) return;
      const parts: string[] = [];
      if (event.ctrlKey || event.metaKey) parts.push("Ctrl");
      if (event.altKey) parts.push("Alt");
      if (event.shiftKey) parts.push("Shift");
      parts.push(event.key.length === 1 ? event.key.toUpperCase() : event.key);
      onChange(parts.join("+"));
      setListening(false);
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [listening, onChange]);
  return <button type="button" className={`key-capture${listening ? " listening" : ""}`} onClick={() => setListening(true)}>{listening ? "اضغط الاختصار الآن… (Esc للإلغاء)" : value}</button>;
}

const sections = [
  { id: "store", label: "بيانات المحل واللوجو", icon: "store" },
  { id: "appearance", label: "الثيمات والألوان والخطوط", icon: "palette" },
  { id: "chrome", label: "الشريط العلوي والجانبي", icon: "palette" },
  { id: "cards", label: "كروت الرئيسية", icon: "boxes" },
  { id: "menu", label: "القائمة وخانات المبالغ", icon: "menu" },
  { id: "animations", label: "الحركات والأنيميشن", icon: "moves" },
  { id: "invoice", label: "الفاتورة وإخفاء العناصر", icon: "receipt" },
  { id: "sale", label: "تنسيق شاشة البيع", icon: "palette" },
  { id: "system", label: "النسخ والاختصارات", icon: "backup" },
  { id: "security", label: "الأمان والقفل", icon: "shield" },
];
const themes = [
  { id: "sky", name: "سماء ويندوز", colors: ["#eff6ff", "#2563eb", "#1d4ed8", "#1e40af"], primary: "#2563eb", hover: "#1d4ed8", pressed: "#1e40af" },
  { id: "mint", name: "نعناع فاتح", colors: ["#ecfdf5", "#059669", "#047857", "#065f46"], primary: "#059669", hover: "#047857", pressed: "#065f46" },
  { id: "lavender", name: "لافندر هادئ", colors: ["#f5f3ff", "#7c3aed", "#6d28d9", "#5b21b6"], primary: "#7c3aed", hover: "#6d28d9", pressed: "#5b21b6" },
  { id: "sand", name: "رملي دافئ", colors: ["#fffbeb", "#d97706", "#b45309", "#92400e"], primary: "#d97706", hover: "#b45309", pressed: "#92400e" },
  { id: "rose", name: "وردي عصري", colors: ["#fff1f2", "#e11d48", "#be123c", "#9f1239"], primary: "#e11d48", hover: "#be123c", pressed: "#9f1239" },
  { id: "ocean", name: "محيط صافٍ", colors: ["#ecfeff", "#0891b2", "#0e7490", "#155e75"], primary: "#0891b2", hover: "#0e7490", pressed: "#155e75" },
  { id: "frost", name: "صقيع ويندوز", colors: ["#f8fafc", "#475569", "#334155", "#1e293b"], primary: "#475569", hover: "#334155", pressed: "#1e293b" },
  { id: "pearl", name: "لؤلؤي هادئ", colors: ["#f5f7fb", "#6366f1", "#4f46e5", "#4338ca"], primary: "#6366f1", hover: "#4f46e5", pressed: "#4338ca" },
  { id: "peach", name: "خوخي فاتح", colors: ["#fff7ed", "#f97316", "#ea580c", "#c2410c"], primary: "#f97316", hover: "#ea580c", pressed: "#c2410c" },
  { id: "lime", name: "ليمون ناعم", colors: ["#f7fee7", "#65a30d", "#4d7c0f", "#3f6212"], primary: "#65a30d", hover: "#4d7c0f", pressed: "#3f6212" },
  { id: "steel", name: "أزرق فولاذي", colors: ["#f0f9ff", "#0369a1", "#075985", "#0c4a6e"], primary: "#0369a1", hover: "#075985", pressed: "#0c4a6e" },
];
const animationOptions = {
  screen: [["fade", "Fade — ظهور ناعم"], ["slideRight", "Slide Right — انزلاق يمين"], ["slideLeft", "Slide Left — انزلاق يسار"], ["zoom", "Zoom In — تقريب"], ["flip", "Flip — قلب"], ["slideUp", "Slide Up — صعود"]],
  menu: [["dropdown", "Drop Down — نزول"], ["fadeExpand", "Fade Expand — اتساع"], ["slideIn", "Slide In — دخول جانبي"], ["bounce", "Bounce — ارتداد"], ["scale", "Scale — تكبير"], ["unfold", "Unfold — فتح"]],
  buttons: [["lift", "Lift — رفع"], ["pulse", "Pulse — نبض"], ["tilt", "Tilt — ميلان"], ["ripple", "Ripple — موجة"], ["glow", "Glow — توهج"], ["flip", "Flip — قلب"]],
};
const RAIL_LABELS: Record<string, { label: string; icon: string }> = {
  home: { label: "الرئيسية", icon: "home" },
  sale: { label: "فاتورة بيع", icon: "receipt" },
  purchase: { label: "فاتورة مشتريات", icon: "shopping" },
  products: { label: "الأصناف", icon: "boxes" },
  parties: { label: "العملاء والموردون", icon: "users" },
  invoices: { label: "الفواتير المحفوظة", icon: "files" },
  reports: { label: "التقارير", icon: "chart" },
  users: { label: "المستخدمون", icon: "shield" },
};
const BAR_PRESETS = [
  { id: "navy", label: "كحلي الهوية", from: "#0a1b34", to: "#123a6b" },
  { id: "gold", label: "ذهبي", from: "#0a1b34", to: "#f5b301" },
  { id: "blue", label: "أزرق اللوجو", from: "#0d5ea8", to: "#1f8fda" },
  { id: "night", label: "أسود كحلي", from: "#050e1c", to: "#1f2c44" },
  { id: "sunset", label: "ذهبي غامق", from: "#e08a00", to: "#8a4b00" },
  { id: "steel", label: "رمادي فولاذي", from: "#1d2735", to: "#3d4f66" },
];
const visibilityLabels: Record<string, string> = {
  globalSearch: "أيقونة البحث الشامل في الشريط العلوي", sound: "أيقونة الصوت الصغيرة", fullscreen: "زر تكبير الشاشة", windowControls: "أزرار التحكم في النافذة",
  customerScreen: "زر شاشة الزبون", category: "قائمة التصنيفات في الفاتورة", paymentMethod: "اختيار طريقة الدفع", instruction: "شريط تعليمات الباركود",
  invoiceNumber: "شارة رقم الفاتورة", productGrid: "شبكة الأصناف باللمس", banner: "بانر الشعار في الرئيسية", previousBalance: "خانة الرصيد السابق", afterBalance: "خانة الرصيد بعد الفاتورة",
};

export function SettingsPage() {
  const { settings, updateSettings, notify, currentUser, lock, products, categories, parties, invoices, users, records, holds, openModal } = usePos();
  const [section, setSection] = useState("store");
  const [pinDraft, setPinDraft] = useState("");
  useEffect(() => { const handler = (event: Event) => setSection((event as CustomEvent<string>).detail); window.addEventListener("settings-section", handler); return () => window.removeEventListener("settings-section", handler); }, []);
  const updateStore = (patch: Partial<AppSettings["store"]>) => updateSettings({ store: { ...settings.store, ...patch } });
  const updateAppearance = (patch: Partial<AppSettings["appearance"]>) => updateSettings({ appearance: { ...settings.appearance, ...patch } });
  const updateMenu = (patch: Partial<AppSettings["menu"]>) => updateSettings({ menu: { ...settings.menu, ...patch } });
  const updateCards = (patch: Partial<AppSettings["cards"]>) => updateSettings({ cards: { ...settings.cards, ...patch } });
  const updateSale = (patch: Partial<AppSettings["saleTheme"]>) => updateSettings({ saleTheme: { ...settings.saleTheme, ...patch } });
  const [backingUp, setBackingUp] = useState(false);
  const backupNow = async () => {
    setBackingUp(true);
    try {
      const response = await fetch("/api/backup/auto", { method: "POST" });
      const result = await response.json() as { message?: string };
      notify(result.message ?? "تمت النسخة الاحتياطية", response.ok ? "success" : "error");
    } catch { notify("تعذرت النسخة الاحتياطية", "error"); } finally { setBackingUp(false); }
  };
  const exportSettingsFile = () => {
    const blob = new Blob([JSON.stringify({ application: "CASH ME", kind: "cashme-settings", exportedAt: new Date().toISOString(), settings }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `cashme-settings-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    notify("تم تصدير ملف الإعدادات — انقله للجهاز الآخر واستورده من هناك");
  };
  const importSettingsFile = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { kind?: string; settings?: Partial<AppSettings> };
      if (parsed.kind !== "cashme-settings" || !parsed.settings || typeof parsed.settings !== "object") throw new Error("الملف ليس ملف إعدادات صادر من CASH ME");
      updateSettings(mergeSettings(parsed.settings));
      notify("تم استيراد الإعدادات وتطبيقها على الجهاز");
    } catch (error) { notify(error instanceof Error ? error.message : "تعذر قراءة الملف", "error"); }
  };
  const updateInvoice = (patch: Partial<AppSettings["invoice"]>) => updateSettings({ invoice: { ...settings.invoice, ...patch } });
  const uploadBanner = (file?: File) => {
    if (!file) return;
    if (file.size > 2_500_000) { notify("اختر صورة بانر أقل من 2.5 ميجابايت", "error"); return; }
    const reader = new FileReader(); reader.onload = () => { updateStore({ banner: { ...settings.store.banner, image: String(reader.result) } }); notify("تم تحديث صورة البانر"); }; reader.readAsDataURL(file);
  };
  const uploadLogo = (file?: File) => {
    if (!file) return;
    if (file.size > 1_500_000) { notify("اختر صورة شعار أقل من 1.5 ميجابايت", "error"); return; }
    const reader = new FileReader(); reader.onload = () => { updateStore({ logo: String(reader.result) }); notify("تم تحديث شعار المحل في البرنامج والفاتورة"); }; reader.readAsDataURL(file);
  };
  const moveMenuItem = (index: number, direction: -1 | 1) => {
    const items = [...settings.menu.items]; const target = index + direction; if (target < 0 || target >= items.length) return;
    [items[index], items[target]] = [items[target], items[index]]; updateMenu({ items });
  };
  const updateSummary = (key: SummaryKey, patch: Partial<AppSettings["summary"][SummaryKey]>) => updateSettings({ summary: { ...settings.summary, [key]: { ...settings.summary[key], ...patch } } });
  const unifySummary = () => {
    const base = settings.summary.net;
    const summary = Object.fromEntries((Object.keys(settings.summary) as SummaryKey[]).map((key) => [key, { ...settings.summary[key], width: base.width, height: base.height, fontSize: base.fontSize }])) as AppSettings["summary"];
    updateSettings({ summary }); notify("تم توحيد أبعاد خانات المبالغ وحجم أرقامها");
  };

  return <div className="settings-screen page-scroll">
    <header className="page-title-row"><div><span className="eyebrow">تخصيص كامل ومحفوظ تلقائياً</span><h1>الإعدادات</h1><p>اضبط المحل والمظهر والقائمة والفاتورة لتناسب طريقة عملك.</p></div><span className="autosave-badge"><Check size={14} />الحفظ التلقائي مفعّل</span></header>
    <nav className="settings-pills">{sections.map((item) => <button key={item.id} className={section === item.id ? "active" : ""} onClick={() => setSection(item.id)}><AppIcon name={item.icon} size={17} /><span>{item.label}</span></button>)}</nav>

    {section === "store" && <section className="settings-section">
      <div className="settings-section-heading"><span>01</span><div><h2>بيانات المحل واللوجو</h2><p>تُستخدم هذه البيانات في البانر والإيصالات وشاشة الترحيب.</p></div></div>
      <div className="settings-layout-two"><div className="settings-card"><h3>بيانات النشاط</h3><div className="form-grid two"><SettingsInput label="اسم المحل" value={settings.store.name} onChange={(value) => updateStore({ name: value })} /><SettingsInput label="الاسم الإنجليزي" value={settings.store.englishName} onChange={(value) => updateStore({ englishName: value })} ltr /><SettingsInput label="رقم الهاتف" value={settings.store.phone} onChange={(value) => updateStore({ phone: value })} ltr /><SettingsInput label="العنوان" value={settings.store.address} onChange={(value) => updateStore({ address: value })} /><SettingsInput label="الرقم الضريبي" value={settings.store.taxNumber} onChange={(value) => updateStore({ taxNumber: value })} ltr /><SettingsInput label="السجل التجاري" value={settings.store.commercialNumber} onChange={(value) => updateStore({ commercialNumber: value })} ltr /></div></div>
        <div className="settings-card logo-settings"><h3>شعار المحل</h3><div className="logo-uploader"><div className="logo-preview"><StoreLogo src={settings.store.logo} size={92} /></div><div><strong>شعار واضح بخلفية شفافة</strong><p>PNG أو JPG بحد أقصى 1.5 ميجابايت</p><label className="primary-button upload-label"><ImagePlus size={17} />رفع شعار<input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => uploadLogo(e.target.files?.[0])} /></label>{settings.store.logo && <button className="text-danger" onClick={() => updateStore({ logo: "" })}><Trash2 size={14} />استعادة الشعار الافتراضي</button>}</div></div></div></div>
      <div className="settings-card banner-settings"><div className="card-title-line"><h3>بانر الرئيسية</h3><Toggle checked={settings.store.banner.enabled} onChange={(enabled) => updateStore({ banner: { ...settings.store.banner, enabled } })} label="إظهار البانر" /></div><div className="form-grid three"><SettingsInput label="العنوان الرئيسي" value={settings.store.banner.title} onChange={(value) => updateStore({ banner: { ...settings.store.banner, title: value } })} /><SettingsInput label="النص التعريفي" value={settings.store.banner.subtitle} onChange={(value) => updateStore({ banner: { ...settings.store.banner, subtitle: value } })} /><SettingsInput label="خلفية CSS / تدرج لوني" value={settings.store.banner.background} onChange={(value) => updateStore({ banner: { ...settings.store.banner, background: value } })} ltr /><RangeField label="ارتفاع البانر" value={settings.store.banner.height} min={80} max={180} suffix="px" onChange={(value) => updateStore({ banner: { ...settings.store.banner, height: value } })} /><RangeField label="عرض البانر" value={settings.store.banner.width} min={60} max={100} suffix="%" onChange={(value) => updateStore({ banner: { ...settings.store.banner, width: value } })} /><RangeField label="زوايا البانر" value={settings.store.banner.radius} min={0} max={34} suffix="px" onChange={(value) => updateStore({ banner: { ...settings.store.banner, radius: value } })} /><Toggle checked={settings.store.banner.showLogo} onChange={(showLogo) => updateStore({ banner: { ...settings.store.banner, showLogo } })} label="إظهار اللوجو داخل البانر" /><Toggle checked={settings.store.banner.offer} onChange={(offer) => updateStore({ banner: { ...settings.store.banner, offer } })} label="شريط إعلان/عروض على البانر" /><SettingsInput label="نص شريط العروض" value={settings.store.banner.offerText} onChange={(value) => updateStore({ banner: { ...settings.store.banner, offerText: value } })} /></div><div className="banner-image-controls"><label className="secondary-button upload-label"><ImagePlus size={16} />رفع صورة للبانر<input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(event) => uploadBanner(event.target.files?.[0])} /></label>{settings.store.banner.image && <button className="text-danger" onClick={() => updateStore({ banner: { ...settings.store.banner, image: "" } })}><Trash2 size={14} />حذف صورة البانر</button>}</div><div className="banner-mini-preview" style={{ background: settings.store.banner.background, backgroundImage: settings.store.banner.image ? `linear-gradient(90deg,rgba(3,32,74,.72),rgba(3,32,74,.25)),url(${settings.store.banner.image})` : undefined, backgroundSize: "cover", backgroundPosition: "center", height: Math.min(110, settings.store.banner.height) }}>{settings.store.banner.showLogo && <StoreLogo src={settings.store.logo} size={65} light />}<div><strong>{settings.store.banner.title}</strong><span>{settings.store.banner.subtitle}</span></div></div></div>
    </section>}

    {section === "appearance" && <section className="settings-section">
      <div className="settings-section-heading"><span>02</span><div><h2>الثيمات والألوان والخطوط</h2><p>قوالب فاتحة متكاملة مع تحكم مستقل في حالات الأزرار.</p></div></div>
      <div className="settings-card"><h3>قوالب الثيمات الفاتحة</h3><div className="theme-template-grid">{themes.map((theme) => <button key={theme.id} className={settings.appearance.theme === theme.id ? "selected" : ""} onClick={() => updateAppearance({ theme: theme.id, primaryColor: theme.primary, hoverColor: theme.hover, pressedColor: theme.pressed })}><div className="theme-preview" style={{ background: theme.colors[0] }}><i style={{ background: theme.colors[1] }} /><i style={{ background: theme.colors[1], opacity: .65 }} /><i style={{ background: theme.colors[1], opacity: .25 }} /></div><strong>{theme.name}</strong>{settings.appearance.theme === theme.id && <span><Check size={13} /></span>}</button>)}</div></div>
      <div className="settings-layout-two"><div className="settings-card typography-card"><h3>الخطوط — النوع والوزن والحجم</h3><div className="font-templates">{fonts.map((font) => <button key={font.id} className={settings.appearance.fontFamily === font.id ? "selected" : ""} onClick={() => updateAppearance({ fontFamily: font.id })} style={{ fontFamily: font.family, fontWeight: settings.appearance.fontWeight }}><strong>Cash-Me — كاش مي ١٢٣</strong><span>{font.label}</span><small>{font.note}</small></button>)}</div>
        <div className="font-weight-block"><span className="block-label">وزن الخط (من رفيع إلى عريض)</span><div className="font-weight-grid">{fontWeights.map((weight) => <button key={weight.value} className={settings.appearance.fontWeight === weight.value ? "active" : ""} onClick={() => updateAppearance({ fontWeight: weight.value })} style={{ fontWeight: weight.value }}>{weight.label}</button>)}</div>
        <div className="font-live-sample" style={{ fontFamily: fonts.find((font) => font.id === settings.appearance.fontFamily)?.family, fontWeight: settings.appearance.fontWeight, letterSpacing: settings.appearance.letterSpacing }}><b>فاتورة بيع سريع</b><span>الإجمالي ١,٢٥٠٫٠٠ ج.م — الباقي ١٥٠٫٠٠ ج.م</span></div></div>
        <div className="typography-ranges"><RangeField label="حجم الخط العام" value={settings.appearance.fontScale} min={85} max={130} suffix="%" onChange={(fontScale) => updateAppearance({ fontScale })} /><RangeField label="تباعد الحروف" value={settings.appearance.letterSpacing} min={-1} max={3} suffix="px" onChange={(letterSpacing) => updateAppearance({ letterSpacing })} /></div></div>
        <div className="settings-card"><h3>قوالب الأزرار</h3><div className="button-templates">{[["rounded", "زوايا ويندوز"], ["soft", "حواف ناعمة"], ["pill", "كبسولة"], ["square", "هندسي"]].map(([id, label]) => <button key={id} data-style={id} className={settings.appearance.buttonStyle === id ? "selected" : ""} onClick={() => updateAppearance({ buttonStyle: id })}>{label}</button>)}</div><div className="button-preview"><button data-motion={settings.animations.buttons}>معاينة الزر وحركته</button></div></div></div>
      <div className="settings-card"><h3>ألوان الأزرار والنصوص</h3><div className="color-control-grid"><ColorField label="اللون الأساسي للزر" value={settings.appearance.primaryColor} onChange={(primaryColor) => updateAppearance({ primaryColor })} /><ColorField label="لون المرور Hover" value={settings.appearance.hoverColor} onChange={(hoverColor) => updateAppearance({ hoverColor })} /><ColorField label="لون الضغط Pressed" value={settings.appearance.pressedColor} onChange={(pressedColor) => updateAppearance({ pressedColor })} /><ColorField label="لون كلام الزر" value={settings.appearance.textColor} onChange={(textColor) => updateAppearance({ textColor })} /></div></div>
    </section>}

    {section === "cards" && <section className="settings-section">
      <div className="settings-section-heading"><span>03</span><div><h2>كروت الشاشة الرئيسية</h2><p>تحكم كامل في لون الكروت وخلفيتها ومقاساتها وعددها المعروض.</p></div></div>
      <div className="settings-layout-two">
        <div className="settings-card"><h3>شكل الكروت</h3>
          <div className="card-style-options">{[["light", "فاتح أبيض", "الأوضح للقراءة الطويلة"], ["colored", "ملون", "كل وحدة بلونها"], ["glass", "زجاجي داكن", "أسلوب Windows 11"]].map(([id, name, note]) => <button key={id} data-style={id} className={settings.cards.style === id ? "active" : ""} onClick={() => updateCards({ style: id as AppSettings["cards"]["style"] })}><i /><strong>{name}</strong><small>{note}</small></button>)}</div>
          <div className="color-control-grid"><ColorField label="خلفية الكارت" value={settings.cards.background} onChange={(background) => updateCards({ background })} /><ColorField label="لون النص" value={settings.cards.textColor} onChange={(textColor) => updateCards({ textColor })} /><ColorField label="اللون المميز (الأيقونة والسهم)" value={settings.cards.accentColor} onChange={(accentColor) => updateCards({ accentColor })} /><ColorField label="خلفية مربع الأيقونة" value={settings.cards.iconBackground} onChange={(iconBackground) => updateCards({ iconBackground })} /></div>
          <div className="toggle-grid two"><Toggle checked={settings.cards.shadow} onChange={(shadow) => updateCards({ shadow })} label="ظل الكارت" /><Toggle checked={settings.cards.border} onChange={(border) => updateCards({ border })} label="إطار خفيف" /></div>
        </div>
        <div className="settings-card"><h3>المقاسات</h3>
          <RangeField label="ارتفاع الكارت" value={settings.cards.height} min={70} max={150} suffix="px" onChange={(height) => updateCards({ height })} />
          <RangeField label="المسافة بين الكروت" value={settings.cards.gap} min={4} max={22} suffix="px" onChange={(gap) => updateCards({ gap })} />
          <RangeField label="استدارة الزوايا" value={settings.cards.radius} min={0} max={26} suffix="px" onChange={(radius) => updateCards({ radius })} />
          <RangeField label="حجم عنوان الكارت" value={settings.cards.titleSize} min={8} max={16} suffix="px" onChange={(titleSize) => updateCards({ titleSize })} />
          <RangeField label="حجم أيقونة الكارت" value={settings.cards.iconSize} min={14} max={36} suffix="px" onChange={(iconSize) => updateCards({ iconSize })} />
        </div>
      </div>
      <div className="settings-card cards-order-card"><h3>ترتيب الكروت في الرئيسية</h3><p className="settings-note">اسهم لأعلى ولأسفل لتغيير ترتيب الظهور — يُطبق فورًا في الشاشة الرئيسية.</p><div className="cards-order-list">{(settings.cards.order?.length ? settings.cards.order : modules.map((module) => module.id)).map((id, index) => { const module = modules.find((entry) => entry.id === id); if (!module) return null; const list = settings.cards.order?.length ? [...settings.cards.order] : modules.map((entry) => entry.id); return <div key={id}><span>{index + 1}</span><AppIcon name={module.icon} size={15} /><strong>{module.title}</strong><button type="button" disabled={index === 0} title="أعلى" onClick={() => { const target = index - 1; [list[index], list[target]] = [list[target], list[index]]; updateCards({ order: list }); }}><ChevronUp size={14} /></button><button type="button" disabled={index === list.length - 1} title="أسفل" onClick={() => { const target = index + 1; [list[index], list[target]] = [list[target], list[index]]; updateCards({ order: list }); }}><ChevronDown size={14} /></button></div>; })}</div><button type="button" className="secondary-button small" onClick={() => updateCards({ order: [] })}>الترتيب الافتراضي</button></div>
      <div className="settings-card cards-live-preview"><div className="card-title-line"><h3>معاينة مباشرة</h3><span className="muted">9 كروت في المنتصف + زر عرض الكل</span></div>
        <div className={`dashboard-grid cards-style-${settings.cards.style}`} style={{ "--card-bg": settings.cards.style === "colored" ? "transparent" : settings.cards.background, "--card-text": settings.cards.textColor, "--card-accent": settings.cards.accentColor, "--card-icon-bg": settings.cards.iconBackground, "--card-radius": settings.cards.radius, "--card-gap": settings.cards.gap, "--card-width": settings.cards.width, "--card-height": settings.cards.height, "--card-title-size": settings.cards.titleSize, "--card-icon-size": settings.cards.iconSize, "--card-shadow": settings.cards.shadow ? "0 8px 18px rgba(15,23,42,.09)" : "none", "--card-border": settings.cards.border ? "rgba(226,232,240,.95)" : "transparent" } as CSSProperties}>
          {modules.slice(0, 9).map((module) => <div key={module.id} className="dashboard-card" style={settings.cards.style === "colored" ? { "--card-bg": `linear-gradient(145deg,${module.color},color-mix(in srgb,${module.color} 72%,#000))` } as CSSProperties : undefined}><span className="dashboard-card-icon"><AppIcon name={module.icon} size={settings.cards.iconSize} /></span><strong>{module.title}</strong><i><AppIcon name="next" size={13} /></i></div>)}
        </div>
        <div className="cards-centered"><span className="cards-show-all">عرض كل الوحدات ({modules.length})</span><button className="magic-style-button static" title="تجربة الشكل التالي"><Sparkles size={15} /></button></div>
      </div>
    </section>}

    {section === "menu" && <section className="settings-section">
      <div className="settings-section-heading"><span>03</span><div><h2>تخصيص القائمة الرئيسية وخانات المبالغ</h2><p>رتّب عناصر القائمة وغيّر شفافيتها وشكّل كل خانة مالية على حدة.</p></div></div>
      <div className="settings-layout-two menu-custom-layout"><div className="settings-card"><h3>ألوان القائمة والشفافية</h3><div className="color-control-grid three"><ColorField label="خلفية القائمة" value={settings.menu.backgroundColor} onChange={(backgroundColor) => updateMenu({ backgroundColor })} /><ColorField label="لون الكلام" value={settings.menu.textColor} onChange={(textColor) => updateMenu({ textColor })} /><ColorField label="لون الأزرار" value={settings.menu.buttonColor} onChange={(buttonColor) => updateMenu({ buttonColor })} /></div><RangeField label="شريط شفافية القائمة" value={settings.menu.opacity} min={35} max={100} suffix="%" onChange={(opacity) => updateMenu({ opacity })} /><div className="menu-style-preview" style={{ background: settings.menu.backgroundColor, opacity: settings.menu.opacity / 100 }}><div style={{ background: settings.menu.buttonColor, color: settings.menu.textColor }}><AppIcon name="home" size={16} /><span>الرئيسية</span><i /></div><div style={{ background: settings.menu.buttonColor, color: settings.menu.textColor }}><AppIcon name="receipt" size={16} /><span>فاتورة بيع سريع</span><i /></div></div></div>
        <div className="settings-card menu-order-card"><h3>إظهار العناصر وترتيبها</h3><div className="menu-order-list">{settings.menu.items.map((item, index) => <div key={item.id}><input type="checkbox" checked={item.visible} onChange={(e) => updateMenu({ items: settings.menu.items.map((current) => current.id === item.id ? { ...current, visible: e.target.checked } : current) })} /><AppIcon name={menuLabels[item.id]?.icon ?? "menu"} size={15} /><span>{menuLabels[item.id]?.title ?? item.id}</span><button disabled={index === 0} onClick={() => moveMenuItem(index, -1)} title="تحريك لأعلى"><ChevronUp size={14} /></button><button disabled={index === settings.menu.items.length - 1} onClick={() => moveMenuItem(index, 1)} title="تحريك لأسفل"><ChevronDown size={14} /></button></div>)}</div></div></div>
      <div className="settings-card summary-customizer"><div className="card-title-line"><h3>خانات المبالغ الخمس</h3><button className="secondary-button small" onClick={unifySummary}>توحيد المقاسات والأرقام</button></div><div className="summary-settings-grid">{(Object.keys(settings.summary) as SummaryKey[]).map((key) => { const style = settings.summary[key]; return <div className="summary-style-card" key={key}><div className="summary-style-title"><strong>{summaryLabels[key]}</strong><span className="summary-live-chip" style={{ background: style.background, color: style.numberColor, fontSize: Math.min(style.fontSize, 18) }}>0.00</span></div><div className="two-colors"><ColorField label="لون الخانة" value={style.background} onChange={(background) => updateSummary(key, { background })} /><ColorField label="لون الرقم" value={style.numberColor} onChange={(numberColor) => updateSummary(key, { numberColor })} /></div><RangeField label="العرض" value={style.width} min={110} max={240} suffix="px" onChange={(width) => updateSummary(key, { width })} /><RangeField label="الارتفاع" value={style.height} min={50} max={100} suffix="px" onChange={(height) => updateSummary(key, { height })} /><RangeField label="تكبير الرقم" value={style.fontSize} min={16} max={34} suffix="px" onChange={(fontSize) => updateSummary(key, { fontSize })} /><label className="alignment-select"><span>المحاذاة الداخلية</span><select value={style.align} onChange={(e) => updateSummary(key, { align: e.target.value as SummaryAlign })}><option value="center">الكل في المنتصف</option><option value="labelRight">العنوان يمين / الرقم يسار</option><option value="labelLeft">العنوان يسار / الرقم يمين</option><option value="stacked">العنوان أعلى / الرقم أسفل</option></select></label></div>; })}</div></div>
    </section>}

    {section === "animations" && <section className="settings-section"><div className="settings-section-heading"><span>04</span><div><h2>الحركات والأنيميشن</h2><p>ستة اختيارات مستقلة لكل نوع، مع احترام تقليل الحركة في النظام.</p></div></div><div className="animation-settings-grid">{(["screen", "menu", "buttons"] as const).map((kind, index) => <div className="settings-card" key={kind}><h3>{["حركات الانتقال بين الصفحات", "حركات القائمة العائمة", "حركات الأزرار والكروت"][index]}</h3><div className="animation-options">{animationOptions[kind].map(([id, label], optionIndex) => <button key={id} className={settings.animations[kind] === id ? "selected" : ""} onClick={() => updateSettings({ animations: { ...settings.animations, [kind]: id } })}><span className={`animation-demo demo-${id}`}><i />{optionIndex + 1}</span><strong>{label}</strong>{settings.animations[kind] === id && <Check size={15} />}</button>)}</div></div>)}</div><div className="animation-live-preview"><span>معاينة حركة الأزرار المختارة</span><button data-motion={settings.animations.buttons}>مرّر واضغط هنا</button></div></section>}

    {section === "chrome" && <section className="settings-section">
      <div className="settings-section-heading"><span>06</span><div><h2>الشريط العلوي والشريط الجانبي وشاشة التصغير</h2><p>لونان لكل شريط ليظهر بتدرّج، مع إخفاء الشريط الجانبي أو تغيير لونه وعرضه.</p></div></div>
      <div className="settings-layout-two">
        <div className="settings-card">
          <h3>لون الشريط العلوي (تدرّج بلونين)</h3>
          <div className="bar-preview" style={{ background: `linear-gradient(100deg,${settings.appearance.barFrom},${settings.appearance.barGradient === false ? settings.appearance.barFrom : settings.appearance.barTo})` }}>
            <b>CASH ME</b><span>{settings.store.name}</span>
          </div>
          <div className="color-control-grid three">
            <ColorField label="اللون الأول" value={settings.appearance.barFrom} onChange={(barFrom) => updateAppearance({ barFrom })} />
            <ColorField label="اللون الثاني" value={settings.appearance.barTo} onChange={(barTo) => updateAppearance({ barTo })} />
          </div>
          <Toggle checked={settings.appearance.barGradient !== false} onChange={(barGradient) => updateAppearance({ barGradient })} label="دمج اللونين كتدرّج (أو لون واحد)" />
          <div className="color-control-grid three">
            <ColorField label="لون نص الشريط" value={settings.appearance.barTextColor} onChange={(barTextColor) => updateAppearance({ barTextColor })} />
            <ColorField label="خلفية الأزرار" value={settings.appearance.barButtonColor} onChange={(barButtonColor) => updateAppearance({ barButtonColor })} />
            <ColorField label="لون أيقونات الأزرار" value={settings.appearance.barButtonTextColor} onChange={(barButtonTextColor) => updateAppearance({ barButtonTextColor })} />
          </div>
          <div className="bar-presets">{BAR_PRESETS.map((preset) => <button key={preset.id} title={preset.label} className={settings.appearance.barFrom === preset.from && settings.appearance.barTo === preset.to ? "selected" : ""} style={{ background: `linear-gradient(100deg,${preset.from},${preset.to})` }} onClick={() => updateAppearance({ barFrom: preset.from, barTo: preset.to, barGradient: true })}><span /></button>)}</div>
        </div>
        <div className="settings-card">
          <h3>الشريط الجانبي (الكروت السريعة)</h3>
          <Toggle checked={settings.appearance.railEnabled !== false} onChange={(railEnabled) => updateAppearance({ railEnabled })} label="إظهار الشريط الجانبي في الرئيسية" />
          <div className="color-control-grid" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 10 }}>
            <ColorField label="لون أعلى الشريط" value={settings.appearance.railFrom} onChange={(railFrom) => updateAppearance({ railFrom })} />
            <ColorField label="لون أسفل الشريط" value={settings.appearance.railTo} onChange={(railTo) => updateAppearance({ railTo })} />
          </div>
          <ColorField label="لون نص وأيقونات الشريط" value={settings.appearance.railTextColor} onChange={(railTextColor) => updateAppearance({ railTextColor })} />
          <RangeField label="عرض الشريط" value={settings.appearance.railWidth} min={74} max={140} suffix="px" onChange={(railWidth) => updateAppearance({ railWidth })} />
          <div className="rail-custom-list">
            {(settings.appearance.railItems ?? []).map((item, index) => (
              <div key={item.id}>
                <input type="checkbox" checked={item.visible} onChange={(event) => updateAppearance({ railItems: (settings.appearance.railItems ?? []).map((entry) => entry.id === item.id ? { ...entry, visible: event.target.checked } : entry) })} />
                <AppIcon name={RAIL_LABELS[item.id]?.icon ?? "boxes"} size={15} />
                <span>{RAIL_LABELS[item.id]?.label ?? item.id}</span>
                <button disabled={index === 0} title="أعلى" onClick={() => { const items = [...(settings.appearance.railItems ?? [])]; const target = index - 1; if (target < 0) return; [items[index], items[target]] = [items[target], items[index]]; updateAppearance({ railItems: items }); }}><ChevronUp size={14} /></button>
                <button disabled={index === (settings.appearance.railItems ?? []).length - 1} title="أسفل" onClick={() => { const items = [...(settings.appearance.railItems ?? [])]; const target = index + 1; if (target >= items.length) return; [items[index], items[target]] = [items[target], items[index]]; updateAppearance({ railItems: items }); }}><ChevronDown size={14} /></button>
              </div>
            ))}
          </div>
          <div className="toggle-grid two" style={{ marginTop: 10 }}>
            <Toggle checked={settings.appearance.railShowSearch !== false} onChange={(railShowSearch) => updateAppearance({ railShowSearch })} label="زر البحث داخل الشريط" />
            <Toggle checked={settings.appearance.railShowSettings !== false} onChange={(railShowSettings) => updateAppearance({ railShowSettings })} label="زر الإعدادات داخل الشريط" />
          </div>
          <p className="settings-note">يمكنك إخفاء/إظهار الشريط من زر في الشريط العلوي أيضاً، وعند إخفائه تستمر كل الوظائف متاحة من قائمة ☰.</p>
        </div>
      </div>
      <div className="settings-layout-two">
        <div className="settings-card">
          <h3>خلفية شاشة التصغير (Minimized)</h3>
          <div className="bar-preview" style={{ background: `linear-gradient(150deg,${settings.appearance.minimizeFrom},${settings.appearance.minimizeTo})`, color: "#0a1b34" }}><b>CASH ME</b><span>شاشة التصغير</span></div>
          <div className="color-control-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <ColorField label="اللون الأول" value={settings.appearance.minimizeFrom} onChange={(minimizeFrom) => updateAppearance({ minimizeFrom })} />
            <ColorField label="اللون الثاني" value={settings.appearance.minimizeTo} onChange={(minimizeTo) => updateAppearance({ minimizeTo })} />
          </div>
        </div>
        <div className="settings-card">
          <h3>خلفية منطقة كروت الرئيسية</h3>
          <div className="bar-preview" style={{ background: settings.appearance.panelColor, color: settings.appearance.panelTitleColor }}><b>ماذا تريد أن تنجز الآن؟</b><span>لوحة الكروت</span></div>
          <div className="color-control-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <ColorField label="لون الخلفية" value={settings.appearance.panelColor} onChange={(panelColor) => updateAppearance({ panelColor })} />
            <ColorField label="لون العنوان" value={settings.appearance.panelTitleColor} onChange={(panelTitleColor) => updateAppearance({ panelTitleColor })} />
          </div>
        </div>
        <div className="settings-card">
          <h3>رفع صورة خلفية منطقة الكروت (بديل اللون)</h3>
          <div className="bar-preview" style={settings.appearance.panelImage ? { backgroundImage: `url(${settings.appearance.panelImage})`, backgroundSize: "cover", backgroundPosition: "center" } : { background: settings.appearance.panelColor, color: settings.appearance.panelTitleColor }}>{settings.appearance.panelImage ? "خلفية صورة" : <b>لا توجد صورة — يتم استخدام اللون</b>}</div>
          <div className="settings-card-actions-row">
            <label className="primary-button" style={{ display: "inline-flex", alignItems: "center", gap: 7, cursor: "pointer" }}><ImagePlus size={14} />رفع صورة<input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={async (event) => { const file = event.target.files?.[0]; event.target.value = ""; if (!file) return; try { const image = await readScaledImageDataUrl(file); updateAppearance({ panelImage: image }); notify("تم رفع خلفية منطقة الكروت", "success"); } catch (error) { notify(error instanceof Error ? error.message : "تعذر رفع الصورة", "error"); } }} /></label>
            {settings.appearance.panelImage && <button type="button" className="danger-button" onClick={() => { updateAppearance({ panelImage: "" }); notify("تمت إزالة صورة الخلفية", "info"); }}><Trash2 size={14} />إزالة الصورة</button>}
          </div>
          <p className="upload-hint">الأبعاد المفضلة: <bdi>1920×600</bdi> بيكسل (أي صورة أخرى يتم تحجيمها تلقائياً) • الصيغة المطلوبة: <bdi>JPG / PNG / WEBP</bdi></p>
        </div>
        <div className="settings-card">
          <h3>رفع صورة خلفية شاشة التصغير (Minimized)</h3>
          <div className="bar-preview" style={settings.appearance.minimizeImage ? { backgroundImage: `url(${settings.appearance.minimizeImage})`, backgroundSize: "cover", backgroundPosition: "center" } : { background: `linear-gradient(150deg,${settings.appearance.minimizeFrom},${settings.appearance.minimizeTo})`, color: "#0a1b34" }}>{settings.appearance.minimizeImage ? "خلفية صورة" : <b>لا توجد صورة — يتم استخدام التدرّج</b>}</div>
          <div className="settings-card-actions-row">
            <label className="primary-button" style={{ display: "inline-flex", alignItems: "center", gap: 7, cursor: "pointer" }}><ImagePlus size={14} />رفع صورة<input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={async (event) => { const file = event.target.files?.[0]; event.target.value = ""; if (!file) return; try { const image = await readScaledImageDataUrl(file, 1600); updateAppearance({ minimizeImage: image }); notify("تم رفع خلفية شاشة التصغير", "success"); } catch (error) { notify(error instanceof Error ? error.message : "تعذر رفع الصورة", "error"); } }} /></label>
            {settings.appearance.minimizeImage && <button type="button" className="danger-button" onClick={() => { updateAppearance({ minimizeImage: "" }); notify("تمت إزالة خلفية شاشة التصغير", "info"); }}><Trash2 size={14} />إزالة الصورة</button>}
          </div>
          <p className="upload-hint">الأبعاد المفضلة: <bdi>1600×900</bdi> بيكسل • الصيغة المطلوبة: <bdi>JPG / PNG / WEBP</bdi></p>
        </div>
      </div>
      <div className="settings-card">
        <h3>الشريط السفلي</h3>
        <div className="bar-preview" style={{ background: `linear-gradient(100deg,${settings.appearance.footerFrom},${settings.appearance.footerTo})`, color: settings.appearance.footerTextColor }}><b>المستخدم</b><span>النظام متصل</span></div>
        <div className="color-control-grid three">
          <ColorField label="لون البداية" value={settings.appearance.footerFrom} onChange={(footerFrom) => updateAppearance({ footerFrom })} />
          <ColorField label="لون النهاية" value={settings.appearance.footerTo} onChange={(footerTo) => updateAppearance({ footerTo })} />
          <ColorField label="لون النص" value={settings.appearance.footerTextColor} onChange={(footerTextColor) => updateAppearance({ footerTextColor })} />
        </div>
      </div>
      <BackgroundSettings />
    </section>}
    {section === "sale" && <section className="settings-section">
      <div className="settings-section-heading"><span>07</span><div><h2>تنسيق شاشة البيع بالكامل</h2><p>تحكم في كل جزء من شاشة البيع: البار العلوي وشريط الخانات وكروت الأصناف والجدول والأزرار.</p></div></div>
      <div className="settings-card"><h3>ثيمات جاهزة لشاشة البيع</h3><p className="settings-note">اضغط ثيمًا جاهزًا ثم عدّل أي لون على ذوقك من الخانات بالأسفل.</p><div className="sale-presets-grid">{salePresets.map((preset) => <button key={preset.id} type="button" className="sale-preset" onClick={() => updateSettings({ saleTheme: preset.theme })}><span className="sale-preset-dots"><i style={{ background: `linear-gradient(135deg,${preset.theme.barFrom},${preset.theme.barTo})` }} /><i style={{ background: preset.theme.cardBg, borderColor: preset.theme.cardPrice }} /><i style={{ background: preset.theme.btnPrint }} /></span><strong>{preset.name}</strong></button>)}</div></div>
      <div className="settings-card"><h3>ألوان شاشة البيع</h3><div className="color-control-grid three">
        <ColorField label="البار العلوي — بداية" value={settings.saleTheme.barFrom} onChange={(barFrom) => updateSale({ barFrom })} />
        <ColorField label="البار العلوي — نهاية" value={settings.saleTheme.barTo} onChange={(barTo) => updateSale({ barTo })} />
        <ColorField label="لون نص البار وأزراره" value={settings.saleTheme.barText} onChange={(barText) => updateSale({ barText })} />
        <ColorField label="خلفية شريط الخانات" value={settings.saleTheme.stripBg} onChange={(stripBg) => updateSale({ stripBg })} />
        <ColorField label="خلفية الخانات" value={settings.saleTheme.inputBg} onChange={(inputBg) => updateSale({ inputBg })} />
        <ColorField label="لون نص الخانات" value={settings.saleTheme.inputText} onChange={(inputText) => updateSale({ inputText })} />
        <ColorField label="حدود الخانات" value={settings.saleTheme.inputBorder} onChange={(inputBorder) => updateSale({ inputBorder })} />
        <ColorField label="خلفية كروت الأصناف" value={settings.saleTheme.cardBg} onChange={(cardBg) => updateSale({ cardBg })} />
        <ColorField label="لون نص الكروت" value={settings.saleTheme.cardText} onChange={(cardText) => updateSale({ cardText })} />
        <ColorField label="لون سعر الصنف" value={settings.saleTheme.cardPrice} onChange={(cardPrice) => updateSale({ cardPrice })} />
        <ColorField label="رأس الجدول وقائمة الأصناف" value={settings.saleTheme.tableHeadBg} onChange={(tableHeadBg) => updateSale({ tableHeadBg })} />
        <ColorField label="نص رأس الجدول" value={settings.saleTheme.tableHeadText} onChange={(tableHeadText) => updateSale({ tableHeadText })} />
        <ColorField label="الصفوف المتناوبة بالجدول" value={settings.saleTheme.tableAlt} onChange={(tableAlt) => updateSale({ tableAlt })} />
        <ColorField label="زر فاتورة جديدة" value={settings.saleTheme.btnNew} onChange={(btnNew) => updateSale({ btnNew })} />
        <ColorField label="زر دفع كامل" value={settings.saleTheme.btnPay} onChange={(btnPay) => updateSale({ btnPay })} />
        <ColorField label="زر حفظ وطباعة" value={settings.saleTheme.btnPrint} onChange={(btnPrint) => updateSale({ btnPrint })} />
        <ColorField label="زر الحفظ" value={settings.saleTheme.btnSave} onChange={(btnSave) => updateSale({ btnSave })} />
        <ColorField label="خلفية الشاشة" value={settings.saleTheme.screenBg ?? "#e8eef5"} onChange={(screenBg) => updateSale({ screenBg })} />
      </div><button type="button" className="secondary-button small" style={{ marginTop: 12 }} onClick={() => updateSettings({ saleTheme: defaultSettings.saleTheme })}>استعادة الألوان الافتراضية</button></div>
    </section>}
    {section === "security" && <section className="settings-section">
      <div className="settings-section-heading"><span>09</span><div><h2>الأمان والقفل التلقائي</h2><p>قفل البرنامج تلقائياً بعد فترة خمول، وفتحه برقم سري لكل مستخدم.</p></div></div>
      <div className="settings-card"><h3>القفل التلقائي بعد الخمول</h3><p className="settings-note">بعد هذه المدة من عدم أي حركة مايل أو كيبورد تُقفل الشاشة، ولا يفتحها إلا الرقم السري الخاص بالمستخدم الحالي.</p>
        <div className="form-grid two">
          <label className="settings-field"><span>مدة الخمول قبل القفل</span><select value={settings.security.autoLockMinutes} onChange={(event) => updateSettings({ security: { ...settings.security, autoLockMinutes: Number(event.target.value) } })}>{[[0, "إيقاف القفل التلقائي"], [1, "دقيقة واحدة"], [5, "5 دقائق"], [10, "10 دقائق"], [15, "15 دقيقة"], [30, "30 دقيقة"], [60, "ساعة"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <div className="settings-field"><span>قفل الآن للتجربة</span><button type="button" className="secondary-button" onClick={() => lock()}>🔒 قفل الشاشة فوراً</button></div>
        </div>
      </div>
      <div className="settings-card"><h3>الرقم السري الشخصي</h3><p className="settings-note">{settings.security.pins[currentUser.id] ? "لديك رقم سري مضبوط — افتح القفل به من شاشة القفل." : "لم تضبط رقماً سرياً بعد — عند القفل التلقائي ستُطلب كلمة مرور تسجيل الدخول."}</p>
        <div className="form-grid two">
          <SettingsInput label="رقم سري جديد (4–8 أرقام، اتركه فارغاً للمسح)" value={pinDraft} onChange={(value) => setPinDraft(value.replace(/[^0-9]/g, "").slice(0, 8))} ltr type="password" />
          <div className="settings-field"><span>حفظ الرقم السري</span><button type="button" className="primary-button" onClick={() => { if (pinDraft && !/^\d{4,8}$/.test(pinDraft)) { notify("الرقم السري يجب أن يكون من 4 إلى 8 أرقام", "error"); return; } const pins = { ...settings.security.pins }; if (pinDraft) pins[currentUser.id] = pinDraft; else delete pins[currentUser.id]; void updateSettings({ security: { ...settings.security, pins } }); setPinDraft(""); notify(pinDraft ? "تم ضبط الرقم السري" : "تم مسح الرقم السري — سيُستخدم كلمة المرور", "success"); }}>{pinDraft ? "حفظ" : "مسح الرقم السري"}</button></div>
        </div>
      </div>
      <div className="settings-card"><h3>تصدير كل البيانات Excel</h3><p className="settings-note">ملف Excel واحد فيه كل حاجة: الأصناف والعملاء والموردون والفواتير وتفاصيلها والمستخدمون والحركات — في ورقة لكل جدول.</p>
        <button type="button" className="primary-button" onClick={() => { void import("@/lib/excel").then((mod) => mod.exportEverythingExcel({ products, categories, parties, invoices, users, records, holds, settings })).then(() => notify("تم توليد ملف Excel", "success")).catch(() => notify("تعذر توليد ملف Excel", "error")); }}>⬇ تنزيل ملف Excel شامل</button>
      </div>
    </section>}
    {section === "system" && <section className="settings-section">
      <div className="settings-section-heading"><span>08</span><div><h2>النسخ الاحتياطي والاختصارات</h2><p>نسخ احتياطي تلقائي على قرص USB أو مجلد شبكة، ونقل الإعدادات بين الأجهزة، واختصارات كيبورد قابلة للتبديل.</p></div></div>
      <div className="settings-card"><div className="card-title-line"><h3>النسخ الاحتياطي التلقائي</h3><Toggle checked={settings.autoBackup.enabled} onChange={(enabled) => updateSettings({ autoBackup: { ...settings.autoBackup, enabled } })} label="تفعيل النسخ التلقائي" /></div>
        <div className="form-grid two">
          <SettingsInput label="مجلد النسخ — قرص USB أو مجلد شبكة" value={settings.autoBackup.folder} onChange={(folder) => updateSettings({ autoBackup: { ...settings.autoBackup, folder } })} ltr />
          <label className="settings-field"><span>كل كم ساعة تُؤخذ نسخة</span><select value={settings.autoBackup.hours} onChange={(event) => updateSettings({ autoBackup: { ...settings.autoBackup, hours: Number(event.target.value) } })}>{[6, 12, 24, 48, 72].map((hours) => <option key={hours} value={hours}>{hours} ساعة</option>)}</select></label>
          <RangeField label="عدد النسخ المحفوظة (يحذف الأقدم)" value={settings.autoBackup.keep} min={1} max={50} suffix=" نسخة" onChange={(keep) => updateSettings({ autoBackup: { ...settings.autoBackup, keep } })} />
        </div>
        <div className="backup-now-row"><button type="button" className="primary-button" disabled={backingUp} onClick={() => void backupNow()}>{backingUp ? "جارٍ النسخ…" : "نسخة احتياطية الآن"}</button><p className="settings-note">تأخذ نسخة JSON كاملة (المنتجات والعملاء والفواتير والإعدادات) أثناء تشغيل البرنامج. لتنزيل نسخة على جهازك أو استعادة نسخة من ملف استخدم صفحة قاعدة البيانات.</p></div>
      </div>
      <div className="settings-card"><h3>نقل الإعدادات بين الأجهزة</h3><p className="settings-note">ملف صغير فيه كل التخصيصات فقط (الألوان والقوالب والكروت والشاشات...) — بدون بيانات المنتجات أو الفواتير. صدّره من الجهاز الأول واستورده في الثاني.</p><div className="transfer-actions"><button type="button" className="secondary-button" onClick={exportSettingsFile}><Download size={15} />تصدير الإعدادات</button><label className="secondary-button upload-label"><Upload size={15} />استيراد إعدادات<input type="file" hidden accept=".json" onChange={(event) => { void importSettingsFile(event.target.files?.[0]); event.target.value = ""; }} /></label></div></div>
      <div className="settings-card"><h3>اختصارات لوحة المفاتيح</h3><p className="settings-note">اضغط على الاختصار ثم اضغط المفتاح المطلوب في الكيبورد — Esc للإلغاء.</p><div className="key-shortcut-grid">
        <div className="key-shortcut-row"><span>تركيز خانة الباركود (شاشة البيع)</span><KeyCapture value={settings.keys.barcode} onChange={(barcode) => updateSettings({ keys: { ...settings.keys, barcode } })} /></div>
        <div className="key-shortcut-row"><span>البحث العام</span><KeyCapture value={settings.keys.search} onChange={(search) => updateSettings({ keys: { ...settings.keys, search } })} /></div>
      </div>
        <div className="fixed-shortcuts"><h4>اختصارات ثابتة في شاشة البيع</h4><ul><li><kbd>F4</kbd> تجهيز فاتورة جديدة</li><li><kbd>F5</kbd> حفظ الفاتورة</li><li><kbd>F10</kbd> معاينة وطباعة</li><li><kbd>F12</kbd> دفع كامل نقدي</li><li><kbd>Esc</kbd> إغلاق النافذة أو المنبثق</li></ul></div>
      </div>
      <div className="settings-card clear-all-card"><h3>تفريغ البرنامج بالكامل</h3><p className="settings-note">يُمسح كل الأصناف والعملاء والموردين والفواتير والمستخدمين والسجلات من البرنامج. الإعدادات والترخيص وشعار المحل تظل كما هي. لا يمكن التراجع عن هذه العملية.</p><div className="clear-all-actions"><button type="button" className="danger-button" onClick={() => openModal("clear-all")}>تفريغ البرنامج بكل ما فيه</button></div></div>
      <div className="settings-card sync-card"><h3>مزامنة البيانات</h3><p className="settings-note">مزامنة البيانات بين الأجهزة عبر قاعدة البيانات السحابية أو النسخ الاحتياطي. اضغط لبدء المزامنة اليدوية.</p><div className="sync-actions"><button type="button" className="primary-button" onClick={() => openModal("sync")}><Cloud size={16} />مزامنة الآن</button><p className="settings-note">المزامنة التلقائية تعمل مع كل عملية حفظ للفاتورة أو إضافة صنف.</p></div></div>
    </section>}

    {section === "invoice" && <section className="settings-section">
      <div className="settings-section-heading"><span>05</span><div><h2>قوالب الفاتورة وإخفاء العناصر</h2><p>اختر شكل الطباعة وتحكم في ظهور أدوات البرنامج وشاشة الدخول.</p></div></div>
      <div className="settings-card"><h3>قوالب طباعة الفاتورة</h3><div className="invoice-template-grid">{[["thermal", "Thermal 80mm", "إيصال حراري سريع وواضح"], ["a4", "A4 Modern", "فاتورة كاملة للشركات والحسابات"], ["a5", "A5 Half", "نصف ورقة A5 — أنيق وموفر"], ["compact", "Compact Receipt", "إيصال مختصر موفر للورق"]].map(([id, title, text]) => <button key={id} className={settings.invoice.template === id ? "selected" : ""} onClick={() => updateInvoice({ template: id as AppSettings["invoice"]["template"] })}><div className={`invoice-paper-mini ${id}`}><i className="paper-logo" /><i /><i /><div><i /><i /><i /></div><b /></div><strong>{title}</strong><span>{text}</span>{settings.invoice.template === id && <em><Check size={13} />محدد</em>}</button>)}</div><div className="form-grid two invoice-text-settings"><SettingsInput label="عبارة أعلى الفاتورة" value={settings.invoice.header} onChange={(header) => updateInvoice({ header })} /><SettingsInput label="عبارة أسفل الفاتورة" value={settings.invoice.footer} onChange={(footer) => updateInvoice({ footer })} /></div><div className="toggle-grid three"><Toggle checked={settings.invoice.showLogo} onChange={(showLogo) => updateInvoice({ showLogo })} label="إظهار اللوجو في الفاتورة" /><Toggle checked={settings.invoice.showTax} onChange={(showTax) => updateInvoice({ showTax })} label="إظهار البيانات الضريبية" /><Toggle checked={settings.invoice.showBarcode} onChange={(showBarcode) => updateInvoice({ showBarcode })} label="إظهار باركود الفاتورة" /><Toggle checked={settings.invoice.showQr ?? false} onChange={(showQr) => updateInvoice({ showQr })} label="إظهار باركود QR (بيانات المحل والفاتورة)" /></div>
        <div className="print-design-block">
          <h3>شكل الفاتورة المطبوعة — الخط واللوجو والألوان</h3>
          <div className="print-font-grid">{fonts.map((font) => <button key={font.id} className={settings.invoice.fontFamily === font.id ? "selected" : ""} style={{ fontFamily: font.family }} onClick={() => updateInvoice({ fontFamily: font.id })}><strong>فاتورة ٤٥٦</strong><span>{font.label}</span></button>)}</div>
          <div className="form-grid two" style={{ marginTop: 12 }}>
            <label className="alignment-select"><span>موضع اللوجو في الفاتورة</span><select value={settings.invoice.logoPosition} onChange={(e) => updateInvoice({ logoPosition: e.target.value as AppSettings["invoice"]["logoPosition"] })}><option value="right">يمين</option><option value="center">منتصف</option><option value="left">يسار</option></select></label>
            <label className="alignment-select"><span>موضع اسم المحل والبيانات</span><select value={settings.invoice.storeNamePosition} onChange={(e) => updateInvoice({ storeNamePosition: e.target.value as AppSettings["invoice"]["storeNamePosition"] })}><option value="right">يمين</option><option value="center">منتصف</option><option value="left">يسار</option></select></label>
          </div>
          <div className="color-control-grid three" style={{ marginTop: 12 }}>
            <ColorField label="لون عناوين الفاتورة" value={settings.invoice.accent} onChange={(accent) => updateInvoice({ accent })} />
            <ColorField label="لون النص" value={settings.invoice.inkColor} onChange={(inkColor) => updateInvoice({ inkColor })} />
            <ColorField label="لون الورق" value={settings.invoice.paperTint} onChange={(paperTint) => updateInvoice({ paperTint })} />
          </div>
          <div className="form-grid two" style={{ marginTop: 12 }}>
            <RangeField label="حجم اللوجو في الفاتورة" value={settings.invoice.logoSize ?? 56} min={32} max={120} suffix="px" onChange={(logoSize) => updateInvoice({ logoSize })} />
          </div>
          <div className="print-mini-proof" style={{ fontFamily: fonts.find((f) => f.id === settings.invoice.fontFamily)?.family, color: settings.invoice.inkColor, background: settings.invoice.paperTint }}>
            <div style={{ textAlign: settings.invoice.storeNamePosition, borderBottom: `2px solid ${settings.invoice.accent}` }}><strong style={{ color: settings.invoice.accent }}>{settings.store.name}</strong><small>{settings.store.englishName}</small></div>
            <div style={{ textAlign: settings.invoice.storeNamePosition }}><b style={{ color: settings.invoice.accent }}>فاتورة بيع</b> — رقم 1001</div>
            <div className="print-mini-row"><span>إجمالي</span><b style={{ color: settings.invoice.accent }}>1250.00 ج.م</b></div>
          </div>
          <div className="invoice-live-preview"><h3>معاينة الفاتورة الحية</h3><p className="settings-note">كل تغيير في القالب ينعكس فورًا هنا وعلى الفاتورة المطبوعة.</p><div className="invoice-live-frame"><Receipt invoice={demoInvoice} /></div></div>
        </div></div>
      <div className="settings-layout-two"><div className="settings-card"><h3>إظهار وإخفاء عناصر البرنامج</h3><div className="visibility-list">{Object.entries(visibilityLabels).map(([key, label]) => <Toggle key={key} checked={settings.visibility[key] !== false} onChange={(checked) => updateSettings({ visibility: { ...settings.visibility, [key]: checked } })} label={label} />)}</div></div>
        <div className="settings-card login-settings"><h3>شاشة الدخول والجولة التعريفية</h3>
          <button className="secondary-button tour-replay-button" type="button" onClick={() => { if (replayTour(settings.appearance.tourImages)) notify("جارٍ فتح الجولة التعريفية…", "info"); else notify("الجولة التعريفية متاحة داخل نسخة الويندوز فقط", "info"); }}><AppIcon name="presentation" size={16} />إعادة تشغيل الجولة التعريفية</button>
          <p className="settings-note">تظهر الجولة تلقائياً في أول تشغيل فقط، ويمكنك إعادة مشاهدتها من هنا في أي وقت.</p><Toggle checked={settings.login.enabled} onChange={(enabled) => updateSettings({ login: { ...settings.login, enabled }, visibility: { ...settings.visibility, login: enabled } })} label="تشغيل شاشة الدخول عند فتح البرنامج" /><div className="login-custom-fields"><SettingsInput label="العبارة الترحيبية" value={settings.login.welcome} onChange={(welcome) => updateSettings({ login: { ...settings.login, welcome } })} /><SettingsInput label="اسم المستخدم للدخول" value={settings.login.username} onChange={(username) => updateSettings({ login: { ...settings.login, username } })} ltr /><SettingsInput label="كلمة المرور" type="password" value={settings.login.password} onChange={(password) => updateSettings({ login: { ...settings.login, password } })} ltr /></div><p className="settings-note">عند تعطيلها ينتقل البرنامج بعد الشاشة الترحيبية مباشرة إلى «الرئيسية».</p></div></div>
    </section>}
  </div>;
}

function SettingsInput({ label, value, onChange, ltr = false, type = "text" }: { label: string; value: string; onChange: (value: string) => void; ltr?: boolean; type?: string }) {
  return <label className="settings-input"><span>{label}</span><input type={type} dir={ltr ? "ltr" : "rtl"} value={value} onChange={(e) => onChange(e.target.value)} /></label>;
}
function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="color-field"><span>{label}</span><div><input type="color" value={value} onChange={(e) => onChange(e.target.value)} /><input value={value} onChange={(e) => onChange(e.target.value)} dir="ltr" maxLength={7} /></div></label>;
}
function RangeField({ label, value, min, max, suffix, onChange }: { label: string; value: number; min: number; max: number; suffix: string; onChange: (value: number) => void }) {
  return <label className="range-field"><span>{label}<b>{value}{suffix}</b></span><input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} /></label>;
}
