"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Barcode, Camera, Home, Monitor, Package, PackageOpen, PauseCircle, Plus, Search, Trash2 } from "lucide-react";
import { invoiceTitles, summaryLabels, type Invoice, type InvoiceLine, type InvoiceType, type Product, type SummaryKey } from "@/lib/types";
import { usePos } from "./store";
import { AppIcon } from "./AppIcon";
import { Modal } from "./ui";
import { Receipt } from "./Receipt";

const outgoing = (type: InvoiceType) => type === "sale" || type === "purchaseReturn";
const isSaleSide = (type: InvoiceType) => type === "sale" || type === "saleReturn" || type === "quote";
const isReturn = (type: InvoiceType) => type === "saleReturn" || type === "purchaseReturn";
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const lineKey = (line: InvoiceLine) => `${line.productId}-${line.factor || 1}`;
const lineFactor = (line: InvoiceLine) => line.factor || 1;

export function InvoiceWorkspace({ type }: { type: InvoiceType }) {
  const { products, parties, settings, invoices, currentUser, navigate, openModal, saveInvoice, notify, saving, beep, categories, smartDraft, clearSmartDraft, saleDraft, clearSaleDraft, saveHold, locked } = usePos();
  const saleSide = isSaleSide(type);
  const returnMode = isReturn(type);
  const initialDraft = type === "purchase" ? smartDraft : type === "sale" ? saleDraft : null;
  const [lines, setLines] = useState<InvoiceLine[]>(initialDraft?.lines ?? []);
  const defaultParty = parties.find((party) => party.id === (saleSide ? "c0" : "s0")) ?? parties.find((party) => party.type === (saleSide ? "customer" : "supplier"));
  const [partyId, setPartyId] = useState(initialDraft?.partyId ?? defaultParty?.id ?? "");
  const [paymentMethod, setPaymentMethod] = useState(settings.paymentMethods[0] ?? "نقدي");
  const [paymentType, setPaymentType] = useState<"نقدي" | "آجل">("نقدي");
  const [paid, setPaid] = useState(0);
  const [barcode, setBarcode] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(0);
  const [overOpen, setOverOpen] = useState(false);
  const [overMode, setOverMode] = useState<"change" | "credit" | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [unitProduct, setUnitProduct] = useState<Product | null>(null);
  const [sourceInvoiceId, setSourceInvoiceId] = useState<number | null>(null);
  const barcodeRef = useRef<HTMLInputElement>(null);
  const party = parties.find((item) => item.id === partyId);
  const net = round(lines.reduce((sum, line) => sum + line.total, 0));
  const previousBalance = party?.balance ?? 0;
  const balanceDirection = type === "sale" || type === "quote" || type === "purchase" ? 1 : -1;
  const creditedPaid = overMode === "change" ? Math.min(paid, net) : paid;
  const balanceAfter = round(previousBalance + balanceDirection * (net - creditedPaid));
  const remaining = round(Math.max(0, net - paid));
  const nextNumber = Math.max(4015, ...invoices.map((invoice) => invoice.number)) + 1;
  const pageSize = 12;
  const sourceInvoices = invoices.filter((invoice) => invoice.type === (type === "saleReturn" ? "sale" : "purchase"));
  const sourceInvoice = invoices.find((invoice) => invoice.id === sourceInvoiceId) ?? null;

  const filteredProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === "all" || product.categoryId === category;
    const query = itemSearch.trim().toLowerCase();
    return matchesCategory && (!query || product.name.toLowerCase().includes(query) || product.code.includes(query) || product.barcode.includes(query));
  }), [products, category, itemSearch]);
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const visibleProducts = filteredProducts.slice(page * pageSize, page * pageSize + pageSize);
  useEffect(() => { setPage(0); }, [category, itemSearch]);
  useEffect(() => { if (page >= totalPages) setPage(totalPages - 1); }, [page, totalPages]);

  const unitPrice = useCallback((product: Product) => saleSide ? product.price : product.cost, [saleSide]);
  const commitProduct = useCallback((product: Product, factor = 1) => {
    if (returnMode && sourceInvoice && !sourceInvoice.items.some((line) => line.productId === product.id)) {
      notify("هذا الصنف غير موجود في الفاتورة الأصلية المختارة", "error"); return;
    }
    const factorKey = `${product.id}-${factor}`;
    const existing = lines.find((line) => lineKey(line) === factorKey);
    const projectedBase = lines.filter((line) => line.productId === product.id).reduce((sum, line) => sum + line.qty * lineFactor(line), 0) + factor;
    if (outgoing(type) && projectedBase > product.stock) {
      notify(`الرصيد المتاح من ${product.name} هو ${product.stock} ${product.unit}`, "error"); beep(210); return;
    }
    const price = factor > 1 ? (saleSide ? (product.boxPrice || product.price * factor) : product.cost * factor) : unitPrice(product);
    setLines((current) => {
      const found = current.find((line) => lineKey(line) === factorKey);
      if (found) return current.map((line) => lineKey(line) === factorKey ? { ...line, qty: line.qty + 1, total: round((line.qty + 1) * line.price) } : line);
      return [...current, { productId: product.id, code: product.code, name: product.name, unit: factor > 1 ? `دستة (${factor})` : product.unit, qty: 1, price, total: price, factor, saleUnit: factor > 1 ? "box" : "piece" }];
    });
    setUnitProduct(null); beep(740);
    if (!existing && factor > 1) notify(`تمت إضافة دستة من ${product.name}`, "info");
  }, [lines, type, notify, beep, unitPrice, returnMode, sourceInvoice, saleSide]);

  const addProduct = useCallback((product: Product) => {
    if (saleSide && product.unitsPerBox > 1) setUnitProduct(product);
    else commitProduct(product, 1);
  }, [saleSide, commitProduct]);

  const maxReturnQuantity = useCallback((target: InvoiceLine) => {
    if (!sourceInvoice) return Infinity;
    const original = sourceInvoice.items.find((line) => lineKey(line) === lineKey(target));
    if (!original) return 0;
    const returned = invoices.filter((invoice) => invoice.type === type && invoice.sourceInvoiceId === sourceInvoice.id).flatMap((invoice) => invoice.items).filter((line) => lineKey(line) === lineKey(target)).reduce((sum, line) => sum + line.qty, 0);
    return Math.max(0, original.qty - returned);
  }, [sourceInvoice, invoices, type]);

  const updateLine = (targetKey: string, field: "qty" | "price", rawValue: number) => {
    const value = Math.max(field === "qty" ? .01 : 0, Number.isFinite(rawValue) ? rawValue : 0);
    const target = lines.find((line) => lineKey(line) === targetKey);
    if (!target) return;
    const product = products.find((item) => item.id === target.productId);
    const otherBase = lines.filter((line) => line.productId === target.productId && lineKey(line) !== targetKey).reduce((sum, line) => sum + line.qty * lineFactor(line), 0);
    if (field === "qty" && product && outgoing(type) && otherBase + value * lineFactor(target) > product.stock) {
      notify(`لا يمكن تجاوز الرصيد المتاح: ${product.stock}`, "error"); return;
    }
    if (field === "qty" && returnMode && sourceInvoice && value > maxReturnQuantity(target)) {
      notify(`الكمية المتاحة للمرتجع من هذه الفاتورة هي ${maxReturnQuantity(target)}`, "error"); return;
    }
    setLines((current) => current.map((line) => lineKey(line) === targetKey ? { ...line, [field]: value, total: round(value * (field === "qty" ? line.price : line.qty)) } : line));
  };

  const chooseSourceInvoice = (id: number) => {
    const source = invoices.find((invoice) => invoice.id === id);
    setSourceInvoiceId(id); setPaid(0); setOverMode(null);
    if (!source) { setLines([]); return; }
    setPartyId(source.partyId);
    const returnedInvoices = invoices.filter((invoice) => invoice.type === type && invoice.sourceInvoiceId === source.id);
    const selectedLines = source.items.map((original) => {
      const returned = returnedInvoices.flatMap((invoice) => invoice.items).filter((line) => lineKey(line) === lineKey(original)).reduce((sum, line) => sum + line.qty, 0);
      const qty = Math.max(0, original.qty - returned);
      return { ...original, factor: lineFactor(original), saleUnit: original.saleUnit ?? "piece", qty, total: round(qty * original.price) };
    }).filter((line) => line.qty > 0);
    setLines(selectedLines);
    notify(selectedLines.length ? `تم تحميل أصناف الفاتورة ${source.number} والكميات المتاحة للمرتجع` : "تم إرجاع كل كميات هذه الفاتورة مسبقاً", selectedLines.length ? "success" : "info");
  };

  const submitBarcode = () => {
    const query = barcode.trim();
    if (!query) return;
    const product = products.find((item) => item.barcode === query || item.code === query) ?? filteredProducts[0];
    if (!product) { notify("لم يتم العثور على صنف بهذا الكود", "error"); beep(210); return; }
    addProduct(product); setBarcode(""); setItemSearch("");
  };

  /** كود قادم من ماسح الكاميرا — مطابقة صارمة للكود بدون الرجوع لأول صنف في القائمة. */
  const applyScannedCode = (code: string) => {
    const query = code.trim();
    if (!query) return;
    const product = products.find((item) => item.barcode === query || item.code === query);
    if (!product) { notify(`لم يتم العثور على صنف بالباركود ${query}`, "error"); beep(210); return; }
    addProduct(product);
  };

  const reset = useCallback(() => {
    setLines([]); setPaid(0); setBarcode(""); setItemSearch(""); setCategory("all"); setPage(0); setOverMode(null); setOverOpen(false); setPreviewInvoice(null); setPreviewOpen(false); setSourceInvoiceId(null); setUnitProduct(null);
    const fallback = parties.find((item) => item.id === (saleSide ? "c0" : "s0"));
    if (fallback) setPartyId(fallback.id);
    if (type === "purchase") clearSmartDraft();
    if (type === "sale") clearSaleDraft();
  }, [parties, saleSide, type, clearSmartDraft, clearSaleDraft]);

  const buildInvoice = useCallback((): Invoice => ({
    id: 0, number: nextNumber, type, partyId, partyName: party?.name ?? (saleSide ? "عميل نقدي" : "مورد نقدي"), paymentMethod, paymentType,
    items: lines, net, paid, previousBalance, balanceAfter, overpaymentMode: overMode, createdAt: new Date().toISOString(), userName: currentUser.name,
    sourceInvoiceId: returnMode ? sourceInvoiceId : null,
  }), [nextNumber, type, partyId, party?.name, saleSide, paymentMethod, paymentType, lines, net, paid, previousBalance, balanceAfter, overMode, currentUser.name, returnMode, sourceInvoiceId]);

  const validate = () => {
    if (!lines.length) { notify("أضف صنفاً واحداً على الأقل قبل الحفظ", "info"); return false; }
    if (returnMode && !sourceInvoiceId) { notify("اختر الفاتورة الأصلية أولاً حتى يتم ربط المرتجع بها", "error"); return false; }
    if (type !== "quote" && paid < net && (partyId === "c0" || partyId === "s0")) { notify(`اختر ${saleSide ? "عميلاً" : "مورداً"} مسجلاً لحفظ فاتورة آجلة`, "error"); return false; }
    if (type !== "quote" && paid > net && !overMode) { setOverOpen(true); notify("حدد طريقة التعامل مع المبلغ الزائد أولاً", "info"); return false; }
    return true;
  };
  const persist = async () => { if (!validate()) throw new Error("راجع بيانات الفاتورة"); return saveInvoice(buildInvoice()); };
  const saveOnly = async () => {
    if (saving || !validate()) return;
    try { await saveInvoice(buildInvoice()); reset(); } catch (error) { notify(error instanceof Error ? error.message : "تعذر الحفظ", "error"); }
  };
  const hold = async () => {
    if (!lines.length) { notify("أضف صنفاً واحداً على الأقل قبل التعليق", "info"); return; }
    try {
      await saveHold({ docType: type, partyId, partyName: party?.name ?? (saleSide ? "عميل نقدي" : "مورد نقدي"), paymentMethod, paymentType, items: lines, net, userName: currentUser.name });
      notify("تم تعليق المستند — استعده لاحقاً من شاشة الفواتير المعلقة", "success");
      reset();
      navigate("home");
    } catch (error) { notify(error instanceof Error ? error.message : "تعذر تعليق المستند", "error"); }
  };
  const showPreview = () => { if (!validate()) return; setPreviewInvoice(buildInvoice()); setPreviewOpen(true); };
  const printAndSave = async () => {
    try {
      const saved = await persist(); setPreviewInvoice(saved);
      window.setTimeout(() => { window.print(); setPreviewOpen(false); reset(); }, 180);
    } catch (error) { notify(error instanceof Error ? error.message : "تعذر حفظ وطباعة الفاتورة", "error"); }
  };

  useEffect(() => {
    if (paid <= net) { if (overMode) setOverMode(null); return; }
    if (net <= 0 || overMode) return;
    const timer = setTimeout(() => setOverOpen(true), 350);
    return () => clearTimeout(timer);
  }, [paid, net, overMode]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (locked) { event.preventDefault(); event.stopPropagation(); return; }
      const barcodeKey = (settings.keys?.barcode ?? "F3").toUpperCase();
      if (event.key.toUpperCase() === barcodeKey) { event.preventDefault(); barcodeRef.current?.focus(); }
      if (event.key === "F4") { event.preventDefault(); reset(); notify("تم تجهيز فاتورة جديدة", "info"); }
      if (event.key === "F5") { event.preventDefault(); void saveOnly(); }
      if (event.key === "F10") { event.preventDefault(); showPreview(); }
      if (event.key === "F12") { event.preventDefault(); setPaid(net); setPaymentType("نقدي"); }
    };
    window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler);
  });

  const summaryValues: Record<SummaryKey, number> = { net, paid, remaining, previous: previousBalance, after: balanceAfter };
  const visibleSummaryKeys = (Object.keys(summaryValues) as SummaryKey[]).filter((key) => key === "net" || key === "paid" || key === "remaining" || (key === "previous" ? settings.visibility.previousBalance : settings.visibility.afterBalance));
  const change = round(Math.max(0, paid - net));

  const saleTheme = settings.saleTheme;
  const saleVars = { "--sale-bar-from": saleTheme.barFrom, "--sale-bar-to": saleTheme.barTo, "--sale-bar-text": saleTheme.barText, "--sale-strip-bg": saleTheme.stripBg, "--sale-input-bg": saleTheme.inputBg, "--sale-input-text": saleTheme.inputText, "--sale-input-border": saleTheme.inputBorder, "--sale-card-bg": saleTheme.cardBg, "--sale-card-text": saleTheme.cardText, "--sale-card-price": saleTheme.cardPrice, "--sale-table-head": saleTheme.tableHeadBg, "--sale-table-head-text": saleTheme.tableHeadText, "--sale-table-alt": saleTheme.tableAlt, "--sale-btn-new": saleTheme.btnNew, "--sale-btn-pay": saleTheme.btnPay, "--sale-btn-print": saleTheme.btnPrint, "--sale-btn-save": saleTheme.btnSave, "--sale-screen-bg": saleTheme.screenBg ?? "#e8eef5" } as CSSProperties;
  return <section className="invoice-screen" style={saleVars}>
    <header className="invoice-title-banner">
      <div className="invoice-title-actions"><button className="invoice-home" onClick={() => navigate("home")}><Home size={16} /><span>الرئيسية</span></button><button className={`payment-toggle ${paymentType === "آجل" ? "credit" : ""}`} onClick={() => { const next = paymentType === "نقدي" ? "آجل" : "نقدي"; setPaymentType(next); if (next === "آجل") setPaid(0); }}><i />{paymentType}<small>/ {paymentType === "نقدي" ? "آجل" : "نقدي"}</small></button>{settings.visibility.customerScreen && <button className="customer-screen-button" onClick={() => openModal("customerScreen", buildInvoice())}><Monitor size={15} />شاشة الزبون</button>}</div>
      <h1>{invoiceTitles[type]}</h1>{settings.visibility.invoiceNumber && <div className="invoice-number"><small>{type === "quote" ? "عرض سعر رقم" : "فاتورة رقم"}</small><strong>{nextNumber}</strong></div>}
    </header>

    <div className="invoice-input-strip">
      {returnMode && <label className="compact-field source-invoice-field"><span>الفاتورة الأصلية</span><div><select value={sourceInvoiceId ?? ""} onChange={(event) => chooseSourceInvoice(Number(event.target.value))}><option value="" disabled>اختر الفاتورة</option>{sourceInvoices.map((invoice) => <option key={invoice.id} value={invoice.id}>#{invoice.number} — {invoice.partyName} — {invoice.net.toFixed(2)} ج.م</option>)}</select></div></label>}
      <label className="compact-field party-field"><span>{saleSide ? "العميل" : "المورد"}</span><div><select disabled={returnMode && Boolean(sourceInvoice)} value={partyId} onChange={(event) => setPartyId(event.target.value)}>{parties.filter((item) => item.type === (saleSide ? "customer" : "supplier")).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button className="strip-add" onClick={() => openModal("addParty", { type: saleSide ? "customer" : "supplier" })} title="إضافة سريعة"><Plus size={16} /></button></div></label>
      <label className="compact-field barcode-field"><span>الكود / الباركود <kbd>{settings.keys?.barcode ?? "F3"}</kbd></span><div><Barcode size={18} /><input ref={barcodeRef} value={barcode} onChange={(event) => setBarcode(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") submitBarcode(); }} placeholder="امسح أو اكتب الكود" /><button type="button" className="strip-add camera-add" title="مسح بالكاميرا" onClick={() => openModal("cameraScan", { onScan: applyScannedCode })}><Camera size={16} /></button></div></label>
      <label className="compact-field search-field"><span>بحث الصنف</span><div><Search size={16} /><input value={itemSearch} onChange={(event) => setItemSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && filteredProducts[0]) addProduct(filteredProducts[0]); }} placeholder="اسم الصنف أو كوده" /></div><button className="strip-add item-add" onClick={() => openModal("addProduct", { categoryId: category === "all" ? undefined : category })} title="إضافة صنف"><Plus size={16} /></button></label>
      {settings.visibility.category && <label className="compact-field category-field"><span>التصنيفات</span><div><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">كل التصنيفات</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button className="strip-add neutral" onClick={() => openModal("addCategory")} title="إضافة تصنيف"><Plus size={15} /></button></div></label>}
      {settings.visibility.paymentMethod && <label className="compact-field payment-field"><span>طريقة الدفع</span><div><select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>{settings.paymentMethods.map((method) => <option key={method}>{method}</option>)}</select><button className="strip-add" onClick={() => openModal("payments")} title="طرق الدفع"><Plus size={15} /></button></div></label>}
    </div>
    {settings.visibility.instruction && <div className="instruction-banner">{returnMode && !sourceInvoice ? "اختر الفاتورة الأصلية لعرض أصنافها وكمياتها المتاحة للمرتجع" : "امسح الباركود بالماسح الليزري في خانة الكود أو اضغط صنفاً من القائمة"}</div>}

    <div className="invoice-main-split">
      <section className="invoice-table-column"><div className="invoice-table-wrap"><table className="invoice-table"><thead><tr><th className="delete-col">×</th><th>الإجمالي</th><th>السعر</th><th>الكمية</th><th>الوحدة</th><th className="name-col">اسم الصنف</th></tr></thead><tbody>{lines.map((line) => <tr key={lineKey(line)}>
        <td><button className="delete-line" onClick={() => setLines((current) => current.filter((item) => lineKey(item) !== lineKey(line)))} title="حذف الصنف"><Trash2 size={14} /></button></td><td className="line-total">{line.total.toFixed(2)}</td><td><input className="table-number-input" type="number" min="0" step="0.25" value={line.price} onChange={(event) => updateLine(lineKey(line), "price", Number(event.target.value))} /></td><td><input className="table-number-input qty" type="number" min="0.01" step="1" value={line.qty} onChange={(event) => updateLine(lineKey(line), "qty", Number(event.target.value))} /></td><td><span className={lineFactor(line) > 1 ? "box-unit-chip" : ""}>{line.unit}</span></td><td className="product-name-cell">{line.name}</td>
      </tr>)}{Array.from({ length: Math.max(0, 12 - lines.length) }).map((_, index) => <tr className="empty-row" key={`empty-${index}`}><td /><td /><td /><td /><td /><td /></tr>)}</tbody></table></div><div className="table-caption"><span>{lines.length} صنف بالفاتورة</span><span>إجمالي الكميات: {lines.reduce((sum, line) => sum + line.qty, 0).toLocaleString("ar-EG")}</span><span>{sourceInvoice ? `مرتجع من فاتورة #${sourceInvoice.number}` : "الجدول فقط قابل للتمرير"}</span></div></section>

      {settings.visibility.productGrid && <section className="touch-products-column"><div className="touch-grid-header"><span>قائمة الأصناف</span><small>{category === "all" ? "جميع التصنيفات" : categories.find((item) => item.id === category)?.name}</small></div><div className="touch-products-grid">{visibleProducts.map((product) => <button key={product.id} className={`touch-product ${outgoing(type) && product.stock <= 0 ? "out-of-stock" : ""}`} data-motion={settings.animations.buttons} onClick={() => addProduct(product)}><span className="touch-product-stock">{product.stock} {product.unit}</span><strong>{product.name}</strong><b>{unitPrice(product).toFixed(2)} <small>ج.م</small></b>{saleSide && product.unitsPerBox > 1 && <em>قطعة / دستة</em>}<i style={{ background: categories.find((item) => item.id === product.categoryId)?.color }} /></button>)}</div><div className="touch-pagination"><button disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))}><AppIcon name="previous" size={14} />السابق</button><span>{page + 1} / {totalPages} — {filteredProducts.length} صنف</span><button disabled={page >= totalPages - 1} onClick={() => setPage((value) => Math.min(totalPages - 1, value + 1))}>التالي<AppIcon name="next" size={14} /></button></div></section>}
    </div>

    <div className="invoice-bottom-fixed"><div className="financial-summary-row">{visibleSummaryKeys.map((key) => { const style = settings.summary[key]; return <div key={key} className={`financial-box align-${style.align} ${key === "paid" ? "editable" : ""}`} style={{ background: style.background, color: style.numberColor, height: style.height, flexBasis: style.width, flexGrow: 1 }}><span>{summaryLabels[key]}</span>{key === "paid" ? <input aria-label="المدفوع" type="number" min="0" step="0.01" value={paid} onFocus={(event) => event.target.select()} onChange={(event) => { setPaid(Math.max(0, Number(event.target.value))); setOverMode(null); }} style={{ color: style.numberColor, fontSize: style.fontSize }} /> : <strong style={{ color: key === "remaining" && remaining > 0 ? "#b91c1c" : style.numberColor, fontSize: style.fontSize }}>{summaryValues[key].toLocaleString("ar-EG", { minimumFractionDigits: 2 })}<small> ج.م</small></strong>}</div>; })}</div><div className="invoice-action-bar"><button className="action-hold" disabled={!lines.length} onClick={() => void hold()}><PauseCircle size={15} /><span>تعليق</span></button><button className="action-new" onClick={() => { reset(); notify("تم تجهيز فاتورة جديدة", "info"); }}><kbd>F4</kbd><span>فاتورة جديدة</span></button><button className="action-full-pay" disabled={!net} onClick={() => { setPaid(net); setPaymentType("نقدي"); setOverMode(null); }}><kbd>F12</kbd><span>دفع كامل</span></button><button className="action-save-print" disabled={saving || !lines.length} onClick={showPreview}><kbd>F10</kbd><span>حفظ وطباعة</span></button><button className="action-save" disabled={saving || !lines.length} onClick={() => void saveOnly()}><kbd>F5</kbd><span>{saving ? "جاري الحفظ..." : "حفظ"}</span></button></div></div>

    <Modal open={Boolean(unitProduct)} onClose={() => setUnitProduct(null)} title="اختر وحدة البيع" subtitle={unitProduct?.name} width={440} className="unit-choice-modal">{unitProduct && <div className="unit-choice-grid"><button onClick={() => commitProduct(unitProduct, 1)}><Package size={30} /><strong>قطعة</strong><span>{unitProduct.unit}</span><b>{unitProduct.price.toFixed(2)} ج.م</b></button><button onClick={() => commitProduct(unitProduct, unitProduct.unitsPerBox)}><PackageOpen size={30} /><strong>دستة (علبة)</strong><span>{unitProduct.unitsPerBox} قطعة</span><b>{(unitProduct.boxPrice || unitProduct.price * unitProduct.unitsPerBox).toFixed(2)} ج.م</b></button></div>}</Modal>
    <Modal open={overOpen} onClose={() => setOverOpen(false)} title="المبلغ المدفوع أكبر من الفاتورة" subtitle="اختر كيفية التعامل مع الباقي" width={460} className="overpayment-modal"><div className="overpayment-values">{([["الرصيد السابق", previousBalance], ["إجمالي الفاتورة", net], ["المدفوع", paid], ["الباقي", change]] as [string, number][]).map(([label, value]) => <div key={label} className={label === "الباقي" ? "change" : ""}><span>{label}</span><strong>{value.toFixed(2)}<small> ج.م</small></strong></div>)}</div><div className="overpayment-actions"><button className="change-button" onClick={() => { setOverMode("change"); setOverOpen(false); notify(`تم تجهيز باقي ${change.toFixed(2)} ج.م للعميل`, "info"); }}>تسليم الباقي للعميل</button><button className="credit-button" onClick={() => { if (partyId === "c0" || partyId === "s0") { notify(`اختر ${saleSide ? "عميلاً" : "مورداً"} مسجلاً أولاً لإضافة الباقي إلى رصيده`, "error"); return; } setOverMode("credit"); setOverOpen(false); notify("سيُضاف الباقي إلى رصيد الحساب"); }}>تنزيل من الحساب / إضافة للرصيد</button></div></Modal>
    <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="معاينة طباعة الفاتورة" subtitle="راجع الإيصال ثم اضغط طباعة للحفظ وإرساله للطابعة" width={settings.invoice.template === "a4" ? 760 : 500} className="print-preview-modal">{previewInvoice && <Receipt invoice={previewInvoice} />}<div className="modal-actions print-actions"><button className="secondary-button" onClick={() => setPreviewOpen(false)}>إلغاء</button><button className="print-button" disabled={saving} onClick={() => void printAndSave()}><AppIcon name="printer" size={18} />{saving ? "جاري الحفظ..." : "طباعة"}</button></div></Modal>
  </section>;
}
