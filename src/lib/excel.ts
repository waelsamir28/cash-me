import type { AppSettings, Category, HeldInvoice, Invoice, Party, PosRecord, PosUser, Product } from "@/lib/types";
import { invoiceTitles } from "@/lib/types";

/** تاريخ ووقت بصيغة مقروءة في Excel وقابلة للفرز. */
function stamp(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16).replace("T", " ");
}

export type ExcelExportData = {
  products: Product[];
  categories: Category[];
  parties: Party[];
  invoices: Invoice[];
  users: PosUser[];
  records: PosRecord[];
  holds: HeldInvoice[];
  settings: AppSettings;
};

/**
 * تصدير شامل لكل بيانات البرنامج في ملف Excel واحد بورقة لكل جدول.
 * الاستيراد ديناميكي حتى لا يدخل في الحزمة الأساسية للبرنامج.
 */
export async function exportEverythingExcel(data: ExcelExportData) {
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();
  const categoryName = (id: string) => data.categories.find((category) => category.id === id)?.name ?? "";
  const addSheet = (name: string, rows: (string | number)[][]) => {
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    sheet["!cols"] = rows[0]?.map((_, index) => ({ wch: Math.min(42, Math.max(10, ...rows.slice(0, 200).map((row) => String(row[index] ?? "").length + 2))) })) ?? [];
    XLSX.utils.book_append_sheet(workbook, sheet, name);
  };

  addSheet("الأصناف", [
    ["الكود", "الباركود", "اسم الصنف", "التصنيف", "الوحدة", "سعر البيع", "سعر التكلفة", "المخزون", "حد الطلب", "عدد القطعة في الدزة", "سعر الدزة"],
    ...data.products.map((product) => [product.code, product.barcode, product.name, categoryName(product.categoryId), product.unit, product.price, product.cost, product.stock, product.minStock, product.unitsPerBox || 12, product.boxPrice || 0]),
  ]);

  addSheet("العملاء والموردون", [
    ["النوع", "الاسم", "الهاتف", "العنوان", "الرصيد"],
    ...data.parties.map((party) => [party.type === "customer" ? "عميل" : "مورد", party.name, party.phone, party.address, party.balance]),
  ]);

  addSheet("الفواتير", [
    ["الرقم", "النوع", "التاريخ والوقت", "العميل / المورد", "طريقة الدفع", "نقدي/آجل", "عدد الأصناف", "الصافي", "المدفوع", "المتبقي", "المستخدم"],
    ...data.invoices.map((invoice) => [invoice.number, invoiceTitles[invoice.type] ?? invoice.type, stamp(invoice.createdAt), invoice.partyName, invoice.paymentMethod, invoice.paymentType, invoice.items.length, invoice.net, invoice.paid, Math.max(0, invoice.net - invoice.paid), invoice.userName]),
  ]);

  addSheet("تفاصيل الفواتير", [
    ["رقم الفاتورة", "النوع", "التاريخ", "الكود", "الصنف", "الوحدة", "الكمية", "السعر", "الإجمالي"],
    ...data.invoices.flatMap((invoice) => invoice.items.map((line) => [invoice.number, invoiceTitles[invoice.type] ?? invoice.type, stamp(invoice.createdAt), line.code, line.name, line.unit, line.qty, line.price, line.total])),
  ]);

  addSheet("الفواتير المعلقة", [
    ["الحساب", "عدد الأصناف", "الإجمالي", "طريقة الدفع", "أنشأها", "التاريخ"],
    ...data.holds.map((hold) => [hold.partyName || "عميل نقدي", hold.items.length, hold.net, hold.paymentMethod, hold.userName, stamp(hold.createdAt)]),
  ]);

  addSheet("المستخدمون", [
    ["الاسم", "اسم المستخدم", "الدور", "نشط"],
    ...data.users.map((user) => [user.name, user.username, user.role, user.active ? "نعم" : "لا"]),
  ]);

  addSheet("الحركات", [
    ["النوع", "العنوان", "المبلغ", "التفاصيل", "التاريخ"],
    ...data.records.map((record) => [record.kind === "expense" ? "مصروف" : record.kind === "note" ? "ملاحظة" : "نشاط", record.title, record.amount, record.details, stamp(record.createdAt)]),
  ]);

  const now = new Date();
  const filename = `CASH-ME-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}.xlsx`;
  XLSX.writeFile(workbook, filename);
}