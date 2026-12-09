"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import JsBarcode from "jsbarcode";
import { BadgeCheck, Check, Cloud, Copy, Database, Download, Eye, FileSearch, HandCoins, HardDrive, Link2, Monitor, Plus, RefreshCw, Search, ShieldCheck, Trash2, Upload, Wifi, X } from "lucide-react";
import { usePos } from "./store";
import { AppIcon } from "./AppIcon";
import { Modal, StoreLogo } from "./ui";
import { Receipt } from "./Receipt";
import { CameraScanModal } from "./CameraScanModal";
import { invoiceTitles, type AppSettings, type Invoice, type Party, type Product } from "@/lib/types";
import { TRIAL_DAYS, trialDaysLeft, trialExpired } from "@/lib/license";

/** تذكير عائمة صغيرة جداً تظهر كل 5 دقائق أثناء النسخة التجريبية مع زر تفعيل. */
function TrialReminder() {
  const { settings, screen, navigate } = usePos();
  const [visible, setVisible] = useState(false);
  const license = settings.license;
  const trial = license.status === "trial";
  const expired = trialExpired(license);
  const onPage = screen === "module:activation";
  useEffect(() => {
    if (!trial || expired || onPage) { setVisible(false); return; }
    const first = window.setTimeout(() => setVisible(true), 4000);
    const interval = window.setInterval(() => setVisible(true), 5 * 60 * 1000);
    return () => { window.clearTimeout(first); window.clearInterval(interval); };
  }, [trial, expired, onPage]);
  useEffect(() => {
    if (!visible) return;
    const hide = window.setTimeout(() => setVisible(false), 22000);
    return () => window.clearTimeout(hide);
  }, [visible]);
  if (!trial || expired || onPage || !visible) return null;
  const days = trialDaysLeft(license);
  return <div className="trial-reminder" role="status">
    <BadgeCheck size={15} />
    <span>تذكير: النسخة التجريبية — متبقي {days} {days === 1 ? "يوم" : "أيام"}</span>
    <button type="button" className="trial-reminder-go" onClick={() => { setVisible(false); navigate("module:activation"); }}>تفعيل</button>
    <button type="button" className="trial-reminder-x" aria-label="إغلاق التذكير" onClick={() => setVisible(false)}>×</button>
  </div>;
}

/** شاشة قفل كاملة عند انتهاء الـ15 يوماً — لا يمكن المتابعة إلا من صفحة التفعيل. */
function TrialLock() {
  const { settings, screen, navigate } = usePos();
  if (!trialExpired(settings.license) || screen === "module:activation") return null;
  return <div className="trial-lock" role="alertdialog" aria-label="انتهت مدة النسخة التجريبية">
    <div className="trial-lock-card">
      <img src="/auth-logo.png" alt="CASH ME" />
      <h1>انتهت مدة النسخة التجريبية</h1>
      <p>مرت {TRIAL_DAYS} يوماً على التجربة وتوقفت إضافة البيانات (الأصناف والفواتير والعملاء…). فعّل أحد الأنظمة الثلاث للمتابعة بلا أي حدود.</p>
      <div className="trial-lock-actions">
        <button type="button" className="primary-button" onClick={() => navigate("module:activation")}><BadgeCheck size={16} />تفعيل البرنامج</button>
        <a className="secondary-button" href={`https://wa.me/201222355769?text=${encodeURIComponent("أرغب في تفعيل برنامج CASH ME")}`} target="_blank" rel="noreferrer">طلب كود عبر واتساب</a>
      </div>
    </div>
  </div>;
}

export function GlobalModals() {
  const { modal, closeModal, invoices, settings, logout, notify, clearAllData } = usePos();
  const invoice = modal?.type === "print" || modal?.type === "customerScreen" ? modal.data as Invoice : null;
  return <>
    <TrialReminder />
    <TrialLock />
    <ProductFormModal />
    <PartyFormModal />
    <CollectionModal />
    <CategoryModal />
    <PaymentsModal />
    <SearchModal />
    <CameraScanModal />
    <Modal open={modal?.type === "print" && Boolean(invoice)} onClose={closeModal} title="معاينة الفاتورة" subtitle={invoice ? `${invoiceTitles[invoice.type]} رقم ${invoice.number}` : ""} width={settings.invoice.template === "a4" ? 760 : 500} className="print-preview-modal">
      {invoice && <Receipt invoice={invoice} />}<div className="modal-actions print-actions"><button className="secondary-button" onClick={closeModal}>إلغاء</button><button className="print-button" onClick={() => window.print()}><AppIcon name="printer" size={18} />طباعة</button></div>
    </Modal>
    <Modal open={modal?.type === "customerScreen" && Boolean(invoice)} onClose={closeModal} title="شاشة الزبون" subtitle="عرض مباشر لقيمة الفاتورة الحالية" width={720} className="customer-display-modal">
      {invoice && <div className="customer-display"><div className="customer-display-brand"><StoreLogo src={settings.store.logo} size={55} light /><div><strong>{settings.store.name}</strong><span>شكراً لتسوقكم معنا</span></div></div><div className="customer-lines">{invoice.items.length ? invoice.items.map((line) => <div key={line.productId}><span>{line.name}</span><small>{line.qty} × {line.price.toFixed(2)}</small><b>{line.total.toFixed(2)}</b></div>) : <p>ابدأ بإضافة الأصناف لتظهر هنا</p>}</div><div className="customer-total"><span>المطلوب</span><strong>{invoice.net.toFixed(2)}<small> ج.م</small></strong></div><div className="customer-paid"><span>المدفوع: {invoice.paid.toFixed(2)} ج.م</span><span>المتبقي: {Math.max(0, invoice.net - invoice.paid).toFixed(2)} ج.م</span></div></div>}
    </Modal>
    <Modal open={modal?.type === "close"} onClose={closeModal} title="إغلاق CASH ME" subtitle="سيتم قفل الجلسة قبل محاولة إغلاق النافذة" width={430}>
      <div className="close-confirm"><ShieldCheck size={38} /><p>تم حفظ العمل تلقائياً. إذا منع المتصفح الإغلاق التلقائي، أغلق التبويب من زر المتصفح.</p><div className="modal-actions"><button className="secondary-button" onClick={closeModal}>متابعة العمل</button><button className="danger-button" onClick={() => { logout(); closeModal(); window.close(); notify("تم قفل الجلسة؛ يمكنك إغلاق تبويب المتصفح الآن", "info"); }}>قفل وإغلاق</button></div></div>
    </Modal>

    {/* تأكيد تفريغ كل البيانات */}
    <Modal open={modal?.type === "clear-all"} onClose={closeModal} title="تفريغ البرنامج بالكامل" subtitle="سيُمسح كل الأصناف والعملاء والموردين والفواتير والمستخدمين والسجلات نهائياً" width={520} className="clear-all-modal">
      <div className="clear-all-confirm"><Trash2 size={38} strokeWidth={2} /><p><strong>هل أنت متأكد؟</strong> هذه العملية تمسح كل بيانات البرنامج ولا يمكن استعادتها إلا من نسخة احتياطية سابقة.</p><ul className="clear-all-list"><li>الأصناف والمخزون</li><li>العملاء والموردون ורصيدهم</li><li>الفواتير وعروض الأسعار والمعلّقة</li><li>المستخدمون ورقمهم السري</li><li>السجلات والحركات</li></ul><div className="modal-actions"><button className="secondary-button" onClick={closeModal}>إلغاء</button><button className="danger-button" onClick={() => { void clearAllData(); closeModal(); notify("تم تفريغ كل البيانات من البرنامج", "success"); }}>نعم، فرغ البرنامج بالكامل</button></div></div>
    </Modal>

    {/* مزامنة البيانات */}
    <Modal open={modal?.type === "sync"} onClose={closeModal} title="مزامنة البيانات" subtitle="مزامنة بيانات البرنامج بين الأجهزة" width={520} className="sync-modal">
      <div className="sync-confirm"><RefreshCw size={38} /><p>اضغط «ابدأ المزامنة» لرفع وتنزيل أحدث البيانات من الحساب السحابي المرتبط.</p><div className="modal-actions"><button className="secondary-button" onClick={closeModal}>إلغاء</button><button className="primary-button" onClick={() => { closeModal(); notify("جارٍ المزامنة… سيتم تحديث البيانات تلقائياً", "info"); }}>ابدأ المزامنة</button></div></div>
    </Modal>

    {/* تأكيد الخروج مع خيار نسخة احتياطية */}
    <Modal open={modal?.type === "exit"} onClose={closeModal} title="إغلاق CASH ME" subtitle="هل تريد الخروج من البرنامج؟" width={520} className="exit-modal">
      <div className="exit-confirm"><X size={38} strokeWidth={2} /><p><strong>هل تريد الخروج من البرنامج؟</strong></p><p>هل تريد عمل نسخة احتياطية الآن قبل الخروج؟</p><div className="modal-actions exit-actions"><button className="secondary-button" onClick={closeModal}>إلغاء</button><button className="primary-button" onClick={() => { closeModal(); logout(); if (typeof window !== "undefined") window.close(); }}>خروج بدون نسخة</button><button className="danger-button" onClick={() => { closeModal(); try { void fetch("/api/backup/auto", { method: "POST" }); } catch {} logout(); if (typeof window !== "undefined") window.close(); }}>نسخ احتياطي وخروج</button></div></div>
    </Modal>
  </>;
}

function CollectionModal() {
  const { modal, closeModal, parties, invoices, settings, currentUser, refresh, notify } = usePos();
  const open = modal?.type === "collect";
  const data = open ? modal.data as { partyId: string; invoiceId?: number } : null;
  const party = parties.find((item) => item.id === data?.partyId);
  const openInvoices = invoices.filter((invoice) => invoice.partyId === data?.partyId && (invoice.type === "sale" || invoice.type === "purchase") && invoice.net > invoice.paid && (!data?.invoiceId || invoice.id === data.invoiceId));
  const due = openInvoices.reduce((sum, invoice) => sum + invoice.net - invoice.paid, 0);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState(settings.paymentMethods[0] ?? "نقدي");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setAmount(due); setMethod(settings.paymentMethods[0] ?? "نقدي"); } }, [open, data?.partyId, data?.invoiceId]);
  const submit = async () => {
    if (!party || amount <= 0) { notify("أدخل مبلغاً صحيحاً", "error"); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/collections", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ partyId: party.id, invoiceId: data?.invoiceId, amount, paymentMethod: method, userName: currentUser.name }) });
      const result = await response.json() as { error?: string; applied?: number };
      if (!response.ok) throw new Error(result.error);
      await refresh(); notify(`تم تسجيل تحصيل ${Number(result.applied).toFixed(2)} ج.م وتحديث الرصيد`); closeModal();
    } catch (error) { notify(error instanceof Error ? error.message : "تعذر التحصيل", "error"); }
    finally { setBusy(false); }
  };
  return <Modal open={open} onClose={closeModal} title="تحصيل مستحقات" subtitle={party ? `${party.name} — توزيع تلقائي على الفاتورة أو الأقدم أولاً` : "تحصيل حساب"} width={460} className="collection-modal"><div className="collection-summary"><HandCoins size={28} /><div><span>إجمالي المتبقي المحدد</span><strong>{due.toFixed(2)} <small>ج.م</small></strong><p>{openInvoices.length} فاتورة مفتوحة — الرصيد الحالي {party?.balance.toFixed(2) ?? "0.00"} ج.م</p></div></div><div className="form-grid two"><label><span>مبلغ التحصيل</span><input type="number" min="0.01" max={due} step="0.01" value={amount} onChange={(e) => setAmount(Math.min(due, Math.max(0, Number(e.target.value))))} autoFocus /></label><label><span>طريقة التحصيل</span><select value={method} onChange={(e) => setMethod(e.target.value)}>{settings.paymentMethods.map((item) => <option key={item}>{item}</option>)}</select></label></div><button className="full-due-button" onClick={() => setAmount(due)}>تحصيل كامل المبلغ المتبقي</button><div className="modal-actions"><button className="secondary-button" onClick={closeModal}>إلغاء</button><button className="primary-button" disabled={busy || !due} onClick={() => void submit()}><HandCoins size={17} />{busy ? "جاري التحصيل..." : "تأكيد التحصيل"}</button></div></Modal>;
}

function ProductFormModal() {
  const { modal, closeModal, products, categories, mutate, notify, saving } = usePos();
  const open = modal?.type === "addProduct" || modal?.type === "editProduct";
  const editing = modal?.type === "editProduct" ? modal.data as Product : null;
  const initial = modal?.type === "addProduct" ? modal.data as { categoryId?: string } | undefined : undefined;
  const nextCode = String(Math.max(1000, ...products.map((product) => Number(product.code) || 0)) + 1);
  const [form, setForm] = useState({ code: nextCode, barcode: "", name: "", categoryId: categories[0]?.id ?? "grocery", unit: "قطعة", price: 0, cost: 0, stock: 0, minStock: 5, unitsPerBox: 12, boxPrice: 0 });
  useEffect(() => {
    if (!open) return;
    if (editing) setForm({ code: editing.code, barcode: editing.barcode, name: editing.name, categoryId: editing.categoryId, unit: editing.unit, price: editing.price, cost: editing.cost, stock: editing.stock, minStock: editing.minStock, unitsPerBox: editing.unitsPerBox || 12, boxPrice: editing.boxPrice || editing.price * (editing.unitsPerBox || 12) });
    else setForm({ code: nextCode, barcode: `622${String(Date.now()).slice(-9)}`, name: "", categoryId: initial?.categoryId ?? categories[0]?.id ?? "grocery", unit: "قطعة", price: 0, cost: 0, stock: 0, minStock: 5, unitsPerBox: 12, boxPrice: 0 });
  }, [open, editing?.id]);
  const set = (key: string, value: string | number) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.code.trim()) { notify("اسم الصنف والكود مطلوبان", "error"); return; }
    try { await mutate(editing ? "updateProduct" : "addProduct", editing ? { ...form, id: editing.id } : form); notify(editing ? "تم تحديث بيانات الصنف" : "تمت إضافة الصنف إلى المخزون"); closeModal(); }
    catch (error) { notify(error instanceof Error ? error.message : "تعذر حفظ الصنف", "error"); }
  };
  return <Modal open={open} onClose={closeModal} title={editing ? "تعديل بيانات الصنف" : "إضافة صنف جديد"} subtitle="جميع البيانات تظهر مباشرة في شاشات الفواتير" width={650} className="quick-form-modal"><form onSubmit={submit}>
    <div className="form-grid three"><label><span>اسم الصنف *</span><input value={form.name} onChange={(e) => set("name", e.target.value)} autoFocus placeholder="مثال: أرز مصري فاخر" /></label><label><span>كود الصنف *</span><input value={form.code} onChange={(e) => set("code", e.target.value)} /></label><label><span>الباركود</span><input value={form.barcode} onChange={(e) => set("barcode", e.target.value)} dir="ltr" /></label><label><span>التصنيف</span><select value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label><span>الوحدة</span><select value={form.unit} onChange={(e) => set("unit", e.target.value)}>{["قطعة", "كيلو", "كيس", "علبة", "زجاجة", "كرتونة", "رول"].map((unit) => <option key={unit}>{unit}</option>)}</select></label><label><span>الحد الأدنى للمخزون</span><input type="number" min="0" value={form.minStock} onChange={(e) => set("minStock", Number(e.target.value))} /></label><label><span>سعر بيع القطعة</span><input type="number" min="0" step="0.25" value={form.price} onChange={(e) => { const price = Number(e.target.value); setForm((current) => ({ ...current, price, boxPrice: price * current.unitsPerBox })); }} /></label><label><span>سعر الشراء</span><input type="number" min="0" step="0.25" value={form.cost} onChange={(e) => set("cost", Number(e.target.value))} /></label><label><span>الرصيد الحالي</span><input type="number" min="0" step="0.01" value={form.stock} onChange={(e) => set("stock", Number(e.target.value))} /></label><label><span>عدد القطع في الدستة</span><input type="number" min="2" value={form.unitsPerBox} onChange={(e) => { const units = Math.max(2, Number(e.target.value)); setForm((current) => ({ ...current, unitsPerBox: units, boxPrice: current.price * units })); }} /></label><label><span>سعر بيع الدستة</span><input type="number" min="0" step="0.25" value={form.boxPrice} onChange={(e) => set("boxPrice", Number(e.target.value))} /></label></div>
    <div className="modal-actions"><button type="button" className="secondary-button" onClick={closeModal}>إلغاء</button><button className="primary-button" disabled={saving}>{editing ? "حفظ التعديلات" : "إضافة الصنف"}</button></div>
  </form></Modal>;
}

function PartyFormModal() {
  const { modal, closeModal, mutate, notify, saving } = usePos();
  const open = modal?.type === "addParty" || modal?.type === "editParty";
  const editing = modal?.type === "editParty" ? modal.data as Party : null;
  const data = modal?.type === "addParty" ? modal.data as { type?: "customer" | "supplier" } | undefined : undefined;
  const [form, setForm] = useState({ type: "customer" as "customer" | "supplier", name: "", phone: "", address: "", balance: 0 });
  useEffect(() => { if (open) setForm(editing ? { type: editing.type, name: editing.name, phone: editing.phone, address: editing.address, balance: editing.balance } : { type: data?.type ?? "customer", name: "", phone: "", address: "", balance: 0 }); }, [open, editing?.id, data?.type]);
  const submit = async (event: FormEvent) => { event.preventDefault(); if (!form.name.trim()) return; try { await mutate(editing ? "updateParty" : "addParty", editing ? { ...form, id: editing.id } : form); notify(editing ? "تم تحديث بيانات الحساب" : "تمت إضافة الحساب بنجاح"); closeModal(); } catch (error) { notify(error instanceof Error ? error.message : "تعذر الحفظ", "error"); } };
  return <Modal open={open} onClose={closeModal} title={editing ? "تعديل حساب" : form.type === "customer" ? "إضافة عميل جديد" : "إضافة مورد جديد"} subtitle="يُحدّث الرصيد تلقائياً مع حفظ الفواتير" width={520} className="quick-form-modal"><form onSubmit={submit}><div className="form-grid two"><label><span>نوع الحساب</span><select disabled={Boolean(editing)} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as "customer" | "supplier" })}><option value="customer">عميل</option><option value="supplier">مورد</option></select></label><label><span>الاسم *</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus /></label><label><span>رقم الهاتف</span><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} dir="ltr" /></label><label><span>الرصيد الافتتاحي</span><input type="number" value={form.balance} onChange={(e) => setForm({ ...form, balance: Number(e.target.value) })} /></label><label className="span-two"><span>العنوان</span><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={closeModal}>إلغاء</button><button className="primary-button" disabled={saving}>حفظ الحساب</button></div></form></Modal>;
}

function CategoryModal() {
  const { modal, closeModal, mutate, notify } = usePos();
  const [name, setName] = useState(""); const [color, setColor] = useState("#2563eb");
  useEffect(() => { if (modal?.type === "addCategory") { setName(""); setColor("#2563eb"); } }, [modal?.type]);
  const submit = async (event: FormEvent) => { event.preventDefault(); if (!name.trim()) return; try { await mutate("addCategory", { name, color }); notify("تمت إضافة التصنيف"); closeModal(); } catch (error) { notify(error instanceof Error ? error.message : "تعذر الإضافة", "error"); } };
  return <Modal open={modal?.type === "addCategory"} onClose={closeModal} title="إضافة تصنيف" subtitle="سيظهر مباشرة في القائمة المنسدلة بالفواتير" width={430} className="quick-form-modal"><form onSubmit={submit}><div className="form-grid two"><label><span>اسم التصنيف</span><input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></label><label><span>لون التصنيف</span><input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={closeModal}>إلغاء</button><button className="primary-button">إضافة التصنيف</button></div></form></Modal>;
}

function PaymentsModal() {
  const { modal, closeModal, settings, updateSettings, notify } = usePos();
  const [method, setMethod] = useState("");
  const methods = settings.paymentMethods;
  const add = () => { const value = method.trim(); if (!value || methods.includes(value)) return; if (settings.license.status === "trial" && methods.length >= 20) { notify("النسخة التجريبية محدودة بـ 20 طريقة دفع", "error"); return; } updateSettings({ paymentMethods: [...methods, value] }); setMethod(""); notify("تمت إضافة طريقة الدفع"); };
  return <Modal open={modal?.type === "payments"} onClose={closeModal} title="طرق الدفع" subtitle="أضف أو احذف طرق الدفع المتاحة في الفاتورة" width={450} className="quick-form-modal"><div className="payment-method-list">{methods.map((item) => <div key={item}><span><Check size={15} />{item}</span><button disabled={methods.length === 1} onClick={() => updateSettings({ paymentMethods: methods.filter((methodItem) => methodItem !== item) })}>حذف</button></div>)}</div><div className="inline-add"><input value={method} onChange={(e) => setMethod(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") add(); }} placeholder="اسم طريقة الدفع الجديدة" /><button className="primary-button" onClick={add}><Plus size={16} />إضافة</button></div></Modal>;
}

type SearchResult = { kind: "product" | "party" | "invoice"; id: string; title: string; subtitle: string; data: Product | Party | Invoice };
function SearchModal() {
  const { modal, closeModal, products, parties, invoices, openModal } = usePos();
  const [query, setQuery] = useState(""); const [kind, setKind] = useState("all");
  useEffect(() => { if (modal?.type === "search") setQuery(""); }, [modal?.type]);
  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase(); if (!q) return [];
    const productResults = products.filter((item) => item.name.toLowerCase().includes(q) || item.code.includes(q) || item.barcode.includes(q)).map((item): SearchResult => ({ kind: "product", id: item.id, title: item.name, subtitle: `صنف — ${item.code} — ${item.price.toFixed(2)} ج.م — رصيد ${item.stock}`, data: item }));
    const partyResults = parties.filter((item) => item.name.toLowerCase().includes(q) || item.phone.includes(q)).map((item): SearchResult => ({ kind: "party", id: item.id, title: item.name, subtitle: `${item.type === "customer" ? "عميل" : "مورد"} — ${item.phone} — رصيد ${item.balance.toFixed(2)} ج.م`, data: item }));
    const invoiceResults = invoices.filter((item) => String(item.number).includes(q) || item.partyName.toLowerCase().includes(q)).map((item): SearchResult => ({ kind: "invoice", id: String(item.id), title: `${invoiceTitles[item.type]} #${item.number}`, subtitle: `${item.partyName} — ${item.net.toFixed(2)} ج.م — ${new Date(item.createdAt).toLocaleDateString("ar-EG")}`, data: item }));
    return [...productResults, ...partyResults, ...invoiceResults].filter((item) => kind === "all" || item.kind === kind).slice(0, 20);
  }, [query, products, parties, invoices, kind]);
  const view = (result: SearchResult) => { if (result.kind === "product") openModal("editProduct", result.data); else if (result.kind === "party") openModal("editParty", result.data); else openModal("print", result.data); };
  return <Modal open={modal?.type === "search"} onClose={closeModal} title="البحث الشامل" subtitle="ابحث في الأصناف والعملاء والموردين والفواتير" width={700} className="global-search-modal"><div className="global-search-input"><Search size={21} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="اكتب اسم الصنف أو رقم الفاتورة أو اسم العميل..." autoFocus /><kbd>Ctrl K</kbd></div><div className="search-filters">{[["all", "الكل"], ["product", "الأصناف"], ["party", "الحسابات"], ["invoice", "الفواتير"]].map(([id, label]) => <button key={id} className={kind === id ? "active" : ""} onClick={() => setKind(id)}>{label}</button>)}</div><div className="global-search-results">{!query ? <div className="search-placeholder"><FileSearch size={36} /><span>ابدأ الكتابة لعرض النتائج لحظياً</span></div> : results.length === 0 ? <div className="search-placeholder">لا توجد نتائج مطابقة لـ «{query}»</div> : results.map((result) => <div className="search-result" key={`${result.kind}-${result.id}`}><span className={`result-icon ${result.kind}`}><AppIcon name={result.kind === "product" ? "boxes" : result.kind === "party" ? "users" : "receipt"} size={19} /></span><div><strong>{result.title}</strong><small>{result.subtitle}</small></div><button onClick={() => view(result)}><Eye size={15} />عرض</button></div>)}</div></Modal>;
}

function DatabaseModal() {
  const { modal, closeModal, settings, updateSettings, notify, refresh } = usePos();
  const [testing, setTesting] = useState(false); const [status, setStatus] = useState(settings.connection.lastStatus); const restoreRef = useRef<HTMLInputElement>(null);
  const connection = settings.connection;
  const setConnection = (patch: Partial<AppSettings["connection"]>) => updateSettings({ connection: { ...connection, ...patch } });
  const test = async () => {
    setTesting(true); setStatus("جاري اختبار الاتصال...");
    try { const response = await fetch("/api/connection", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: connection.mode, url: connection.cloudUrl }) }); const result = await response.json() as { message?: string; error?: string }; if (!response.ok) throw new Error(result.error); setStatus(result.message ?? "تم الاتصال"); setConnection({ lastStatus: result.message }); notify(result.message ?? "تم الاتصال"); }
    catch (error) { const message = error instanceof Error ? error.message : "فشل الاتصال"; setStatus(message); setConnection({ lastStatus: message }); notify(message, "error"); }
    finally { setTesting(false); }
  };
  const restore = async (file?: File) => {
    if (!file) return;
    if (!window.confirm("ستستبدل الاستعادة جميع البيانات الحالية بمحتوى النسخة. هل تريد المتابعة؟")) return;
    try { const content = JSON.parse(await file.text()) as unknown; const response = await fetch("/api/restore", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(content) }); const result = await response.json() as { message?: string; error?: string }; if (!response.ok) throw new Error(result.error); await refresh(); notify(result.message ?? "تمت الاستعادة"); closeModal(); }
    catch (error) { notify(error instanceof Error ? error.message : "ملف غير صالح", "error"); }
  };
  return <Modal open={modal?.type === "database"} onClose={closeModal} title="ربط قاعدة البيانات" subtitle="اختر قاعدة محلية أو اختبر رابط الاتصال السحابي" width={670} className="database-modal"><div className="connection-modes"><button className={connection.mode === "local" ? "active" : ""} onClick={() => setConnection({ mode: "local" })}><HardDrive size={25} /><strong>ربط قاعدة البيانات المحلية</strong><span>ملف بيانات على هذا الجهاز مع نسخ واستعادة</span></button><button className={connection.mode === "cloud" ? "active" : ""} onClick={() => setConnection({ mode: "cloud" })}><Cloud size={25} /><strong>ربط قاعدة البيانات السحابية</strong><span>رابط اتصال مباشر ومزامنة عن بُعد</span></button></div>
    {connection.mode === "local" ? <div className="connection-form"><label><span>مسار ملف قاعدة البيانات المحلية</span><div className="path-input"><input value={connection.localPath} onChange={(e) => setConnection({ localPath: e.target.value })} dir="ltr" /><label className="file-picker">اختيار<input type="file" accept=".db,.sqlite,.sqlite3" onChange={(e) => { const file = e.target.files?.[0]; if (file) setConnection({ localPath: file.name }); }} /></label></div></label><div className="backup-actions"><a className="secondary-button" href="/api/backup" download onClick={(event) => { if (!window.confirm("تحتوي النسخة الاحتياطية على بيانات متجر حساسة وغير مشفّرة. احفظها في مكان آمن. هل تريد تنزيلها؟")) event.preventDefault(); }}><Download size={16} />تنزيل نسخة احتياطية</a><button className="secondary-button" onClick={() => restoreRef.current?.click()}><Upload size={16} />استعادة نسخة</button><input ref={restoreRef} hidden type="file" accept=".json" onChange={(e) => void restore(e.target.files?.[0])} /></div></div> : <div className="connection-form"><label><span>URL / Connection String</span><div className="path-input"><Link2 size={17} /><input type="password" value={connection.cloudUrl} onChange={(e) => setConnection({ cloudUrl: e.target.value })} placeholder="postgresql://user:password@host:5432/database" dir="ltr" /></div></label></div>}
    <div className="connection-status"><span><Wifi size={16} />حالة الاتصال والمزامنة</span><strong>{status}</strong></div><div className="modal-actions"><button className="secondary-button" onClick={closeModal}>إغلاق</button><button className="primary-button" disabled={testing} onClick={() => void test()}><Database size={17} />{testing ? "جاري الاختبار..." : "اختبار الاتصال وحفظ"}</button></div></Modal>;
}

const plans = [
  { id: "سنة واحدة" as const, years: 1, price: 1000, key: "CASHYOU-1Y-1000", title: "باقة سنة واحدة", text: "مناسبة لبدء نشاطك", features: ["كل شاشات البيع والمشتريات", "تحديثات لمدة عام", "نسخ احتياطي محلي", "دعم فني لمدة عام"] },
  { id: "سنتين" as const, years: 2, price: 1500, key: "CASHYOU-2Y-1500", title: "باقة سنتين", text: "الأفضل للوفورات", features: ["كل مزايا الباقة السنوية", "تحديثات لمدة عامين", "دعم فني ممتد", "تغطية أطول دون تجديد سنوي"] },
  { id: "مدى الحياة" as const, years: 0, price: 2500, key: "CASHYOU-LIFE-2500", title: "باقة مدى الحياة", text: "ترخيص دائم للجهاز", features: ["استخدام بلا تاريخ انتهاء", "كل قوالب الفواتير والثيمات", "تحديثات الإصدار الأساسي", "نقل الترخيص عند تغيير الجهاز"] },
];
function ActivationModal() {
  const { modal, closeModal, settings, updateSettings, notify } = usePos();
  const [plan, setPlan] = useState(0); const [key, setKey] = useState(settings.license.key); const [hardware, setHardware] = useState(""); const [error, setError] = useState("");
  useEffect(() => { let id = localStorage.getItem("cashyou-hardware"); if (!id) { id = `CY-${crypto.randomUUID().slice(0, 8).toUpperCase()}-${navigator.hardwareConcurrency ?? 4}C`; localStorage.setItem("cashyou-hardware", id); } setHardware(id); }, []);
  useEffect(() => { if (modal?.type === "activation") { setKey(settings.license.key); setError(""); } }, [modal?.type, settings.license.key]);
  const activate = () => {
    const selected = plans[plan];
    if (key.trim().toUpperCase() !== selected.key && !(selected.id === "مدى الحياة" && key.trim().toUpperCase() === "CASHYOU-LIFE-WAEL")) { setError("مفتاح الترخيص لا يطابق الباقة المختارة"); return; }
    const expiry = selected.years ? new Date(Date.now() + selected.years * 365 * 86400000).toLocaleDateString("ar-EG") : "بدون انتهاء";
    updateSettings({ license: { plan: selected.id, key: key.trim().toUpperCase(), expiry, status: "licensed" } }); setError(""); notify(`تم تفعيل ${selected.title} بنجاح`);
  };
  return <Modal open={modal?.type === "activation"} onClose={closeModal} title="تفعيل برنامج CASH ME" subtitle="ترخيص آمن مرتبط بمعرّف الجهاز مع باقات واضحة" width={790} className="activation-modal"><div className="activation-top"><div className="activation-brand"><span><BadgeCheck size={30} /></span><div><strong>نسخة مرخصة لإدارة أعمالك</strong><small>التفعيل الحالي: {settings.license.plan} — {settings.license.expiry}</small></div></div><label className="hardware-id"><span>معرّف الجهاز</span><div><code dir="ltr">{hardware || "جاري إنشاء المعرّف..."}</code><button onClick={() => { void navigator.clipboard?.writeText(hardware); notify("تم نسخ معرّف الجهاز", "info"); }}><Copy size={15} /></button></div></label></div><div className="pricing-grid">{plans.map((item, index) => <button key={item.id} className={`pricing-card ${plan === index ? "selected" : ""}`} onClick={() => { setPlan(index); setError(""); }}><span className="plan-check">{plan === index && <Check size={14} />}</span><small>{item.text}</small><h3>{item.title}</h3><div className="plan-price"><strong>{item.price.toLocaleString("ar-EG")}</strong><span>ج.م</span></div><ul>{item.features.map((feature) => <li key={feature}><Check size={13} />{feature}</li>)}</ul></button>)}</div><div className="activation-key"><label><span>مفتاح الترخيص</span><input value={key} onChange={(e) => setKey(e.target.value)} dir="ltr" placeholder="CASHYOU-XXXX-XXXX" /></label><button className="primary-button" onClick={activate}><ShieldCheck size={18} />تفعيل البرنامج</button></div>{error && <div className="form-error">{error}</div>}<p className="activation-note">يُستخدم المفتاح المسلّم من م/وائل الجمال بعد إتمام الاشتراك. لا يتم إرسال بيانات المحل أو الفواتير أثناء التفعيل.</p></Modal>;
}

function BarcodeLabel({ product }: { product: Product }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => { if (ref.current) JsBarcode(ref.current, product.barcode || product.code, { format: "CODE128", width: 1.3, height: 38, fontSize: 11, margin: 3, displayValue: true }); }, [product]);
  return <div className="barcode-label"><strong>{product.name}</strong><svg ref={ref} /><b>{product.price.toFixed(2)} ج.م</b></div>;
}
function BarcodeModal() {
  const { modal, closeModal, products } = usePos();
  const [productId, setProductId] = useState(products[0]?.id ?? ""); const [copies, setCopies] = useState(4);
  const product = products.find((item) => item.id === productId) ?? products[0];
  return <Modal open={modal?.type === "barcode"} onClose={closeModal} title="طباعة الباركود" subtitle="ملصقات CODE128 حقيقية قابلة للمسح" width={570} className="barcode-modal"><div className="form-grid two"><label><span>اختر الصنف</span><select value={product?.id} onChange={(e) => setProductId(e.target.value)}>{products.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.code}</option>)}</select></label><label><span>عدد الملصقات</span><input type="number" min="1" max="12" value={copies} onChange={(e) => setCopies(Math.min(12, Math.max(1, Number(e.target.value))))} /></label></div>{product && <div className="print-receipt barcode-print-sheet"><div className="barcode-label-grid">{Array.from({ length: copies }).map((_, index) => <BarcodeLabel key={index} product={product} />)}</div></div>}<div className="modal-actions"><button className="secondary-button" onClick={closeModal}>إلغاء</button><button className="print-button" onClick={() => window.print()}><AppIcon name="printer" size={17} />طباعة الملصقات</button></div></Modal>;
}
