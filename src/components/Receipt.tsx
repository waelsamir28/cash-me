"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import JsBarcode from "jsbarcode";
import QRCode from "qrcode";
import { invoiceTitles, type Invoice } from "@/lib/types";
import { usePos } from "./store";
import { fontFamilyOf } from "@/lib/fonts";
import { StoreLogo } from "./ui";

export function Receipt({ invoice }: { invoice: Invoice }) {
  const { settings, invoices } = usePos();
  const sourceNumber = invoice.sourceInvoiceId ? invoices.find((item) => item.id === invoice.sourceInvoiceId)?.number ?? invoice.sourceInvoiceId : null;
  const remaining = Math.max(0, invoice.net - invoice.paid);
  const big = settings.invoice.template === "a4" || settings.invoice.template === "a5";
  const logoPos = settings.invoice.logoPosition ?? "center";
  const namePos = settings.invoice.storeNamePosition ?? "center";
  const order = logoPos === "left" ? "row-reverse" : "row";
  const printStyle = {
    fontFamily: fontFamilyOf(settings.invoice.fontFamily ?? "cairo"),
    "--print-accent": settings.invoice.accent ?? "#0a1b34",
    "--print-ink": settings.invoice.inkColor ?? "#111827",
    "--print-paper": settings.invoice.paperTint ?? "#ffffff",
    "textAlign": namePos,
  } as CSSProperties;
  return <article className={`print-receipt template-${settings.invoice.template} logo-${logoPos} name-${namePos}`} dir="rtl" style={printStyle}>
    <header className="receipt-header" style={{ flexDirection: order, justifyContent: logoPos === "center" ? "center" : "flex-start", textAlign: namePos }}>
      {settings.invoice.showLogo && <StoreLogo src={settings.store.logo} size={settings.invoice.logoSize ?? (big ? 64 : 48)} />}
      <div style={{ textAlign: namePos }}><h2>{settings.store.name}</h2><h3>{settings.store.englishName}</h3><p>{settings.store.address}</p><p>هاتف: <bdi>{settings.store.phone}</bdi></p></div>
    </header>
    <div className="receipt-title"><strong>{invoiceTitles[invoice.type]}</strong><span>رقم الفاتورة: {invoice.number || "مسودة"}</span></div>
    <div className="receipt-meta"><span>التاريخ: {new Date(invoice.createdAt).toLocaleString("ar-EG")}</span><span>العميل / المورد: {invoice.partyName}</span><span>طريقة الدفع: {invoice.paymentMethod} — {invoice.paymentType}</span><span>المستخدم: {invoice.userName}</span>{sourceNumber && <span>مرتجع للفاتورة الأصلية رقم: {sourceNumber}</span>}</div>
    {settings.invoice.showTax && <div className="receipt-tax"><span>الرقم الضريبي: {settings.store.taxNumber}</span><span>السجل التجاري: {settings.store.commercialNumber}</span></div>}
    <table className="receipt-table"><thead><tr><th>م</th><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>{invoice.items.map((line, index) => <tr key={`${line.productId}-${index}`}><td>{index + 1}</td><td>{line.name}</td><td>{line.qty} {line.unit}</td><td>{line.price.toFixed(2)}</td><td>{line.total.toFixed(2)}</td></tr>)}</tbody></table>
    <div className="receipt-totals"><div><span>المبلغ الصافي</span><strong>{invoice.net.toFixed(2)} ج.م</strong></div><div><span>المدفوع</span><strong>{invoice.paid.toFixed(2)} ج.م</strong></div><div><span>المتبقي</span><strong>{remaining.toFixed(2)} ج.م</strong></div>{invoice.paid > invoice.net && <div><span>الباقي / الرصيد</span><strong>{(invoice.paid - invoice.net).toFixed(2)} ج.م</strong></div>}<div><span>الرصيد بعد الفاتورة</span><strong>{invoice.balanceAfter.toFixed(2)} ج.م</strong></div></div>
    <div className="receipt-thanks"><strong>{settings.invoice.header}</strong><p>{settings.invoice.footer}</p></div>
    {settings.invoice.showBarcode && <div className="receipt-barcode" aria-label={`باركود الفاتورة ${invoice.number}`}><InvoiceBarcode value={`CY${invoice.number || 0}`} /><span>{String(invoice.number || 0).padStart(8, "0")} Cash-Me</span></div>}
    {settings.invoice.showQr && <InvoiceQr text={[settings.store.name, settings.store.taxNumber ? `الرقم الضريبي: ${settings.store.taxNumber}` : "", `${invoice.type === "sale" ? "فاتورة بيع" : invoice.type === "purchase" ? "فاتورة شراء" : invoice.type === "quote" ? "عرض سعر" : "مرتجع"} رقم: ${invoice.number}`, `الإجمالي: ${invoice.net.toFixed(2)} ج.م`, new Date(invoice.createdAt).toLocaleDateString("ar-EG")].filter(Boolean).join("\n")} />}
  </article>;
}

/** باركود QR للفاتورة — بيانات المحل ورقم الفاتورة والإجمالي والتاريخ. */
function InvoiceQr({ text }: { text: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let active = true;
    QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", width: 150, color: { dark: "#111827", light: "#ffffff" } })
      .then((result) => { if (active) setSvg(result); })
      .catch(() => { if (active) setSvg(""); });
    return () => { active = false; };
  }, [text]);
  if (!svg) return null;
  return <div className="receipt-qr" aria-label="باركود QR للفاتورة" dangerouslySetInnerHTML={{ __html: svg }} />;
}

function InvoiceBarcode({ value }: { value: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => { if (ref.current) JsBarcode(ref.current, value, { format: "CODE128", width: 1.2, height: 27, margin: 0, displayValue: false }); }, [value]);
  return <svg ref={ref} className="invoice-barcode-svg" />;
}
