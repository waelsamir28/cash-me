export interface ModuleDefinition {
  id: string;
  title: string;
  icon: string;
  color: string;
  target?: string;
  modal?: string;
  group: "العمليات الرئيسية" | "المخزون والأصناف" | "الحسابات والخزينة" | "التقارير والتحليلات" | "إعدادات النظام";
}

export const modules: ModuleDefinition[] = [
  { id: "quickSale", title: "فاتورة بيع سريع", icon: "receipt", color: "#1d4ed8", target: "sale", group: "العمليات الرئيسية" },
  { id: "sale", title: "فاتورة مبيعات", icon: "receipt", color: "#2563eb", target: "sale", group: "العمليات الرئيسية" },
  { id: "purchase", title: "فاتورة مشتريات", icon: "shopping", color: "#059669", target: "purchase", group: "العمليات الرئيسية" },
  { id: "customers", title: "العملاء", icon: "users", color: "#0284c7", target: "module:customers", group: "العمليات الرئيسية" },
  { id: "suppliers", title: "الموردين", icon: "truck", color: "#0d9488", target: "module:suppliers", group: "العمليات الرئيسية" },
  { id: "invoices", title: "سجل الفواتير", icon: "files", color: "#4f46e5", target: "invoices", group: "العمليات الرئيسية" },
  { id: "quote", title: "عرض سعر", icon: "card", color: "#0891b2", target: "quote", group: "العمليات الرئيسية" },
  { id: "holds", title: "الفواتير المعلقة", icon: "clipboard", color: "#b45309", target: "holds", group: "العمليات الرئيسية" },
  { id: "cashPurchase", title: "الشراء النقدي", icon: "cash", color: "#7c3aed", target: "module:cashPurchase", group: "العمليات الرئيسية" },
  { id: "priceCheck", title: "كشف السعر", icon: "scan", color: "#0891b2", target: "module:priceCheck", group: "العمليات الرئيسية" },
  { id: "lastPrint", title: "طباعة آخر فاتورة", icon: "printer", color: "#475569", target: "invoices", group: "العمليات الرئيسية" },
  { id: "products", title: "المخازن والأصناف", icon: "boxes", color: "#db2777", target: "products", group: "المخزون والأصناف" },
  { id: "manageProducts", title: "إضافة / إدارة الأصناف", icon: "packagePlus", color: "#be185d", target: "products", group: "المخزون والأصناف" },
  { id: "addProduct", title: "إضافة صنف", icon: "packagePlus", color: "#9333ea", target: "products", group: "المخزون والأصناف" },
  { id: "productCard", title: "كارت الصنف", icon: "card", color: "#c026d3", target: "module:productCard", group: "المخزون والأصناف" },
  { id: "stockCount", title: "جرد المخزون", icon: "clipboard", color: "#0f766e", target: "module:stockCount", group: "المخزون والأصناف" },
  { id: "saleReturn", title: "مرتجع مبيعات", icon: "return", color: "#e11d48", target: "saleReturn", group: "المخزون والأصناف" },
  { id: "purchaseReturn", title: "مرتجع مشتريات", icon: "return", color: "#be123c", target: "purchaseReturn", group: "المخزون والأصناف" },
  { id: "treasury", title: "الخزينة واليومية", icon: "wallet", color: "#7c3aed", target: "module:treasury", group: "الحسابات والخزينة" },
  { id: "installments", title: "الأقساط", icon: "calendar", color: "#6d28d9", target: "module:installments", group: "الحسابات والخزينة" },
  { id: "expenses", title: "المصروفات", icon: "expense", color: "#dc2626", target: "module:expenses", group: "الحسابات والخزينة" },
  { id: "barcodePrint", title: "طباعة الباركود", icon: "barcode", color: "#9333ea", target: "module:barcode", group: "المخزون والأصناف" },
  { id: "shortages", title: "النواقص", icon: "alert", color: "#ea580c", target: "module:shortages", group: "التقارير والتحليلات" },
  { id: "smartPurchase", title: "الشراء الذكي", icon: "shopping", color: "#059669", target: "module:smartPurchase", group: "المخزون والأصناف" },
  { id: "salesReport", title: "تقرير المبيعات", icon: "chart", color: "#d97706", target: "module:salesReport", group: "التقارير والتحليلات" },
  { id: "profitReport", title: "تقرير الأرباح", icon: "trending", color: "#ca8a04", target: "module:profitReport", group: "التقارير والتحليلات" },
  { id: "owner", title: "لوحة المالك", icon: "presentation", color: "#16a34a", target: "module:owner", group: "التقارير والتحليلات" },
  { id: "stockMoves", title: "حركات المخزون", icon: "moves", color: "#c2410c", target: "module:stockMoves", group: "التقارير والتحليلات" },
  { id: "activity", title: "سجل النشاط", icon: "activity", color: "#15803d", target: "module:activity", group: "التقارير والتحليلات" },
  { id: "settings", title: "الإعدادات والمظهر", icon: "palette", color: "#2563eb", target: "settings", group: "إعدادات النظام" },
  { id: "users", title: "المستخدمون والصلاحيات", icon: "shield", color: "#334155", target: "users", group: "إعدادات النظام" },
  { id: "screenNotes", title: "ملاحظات الشاشات", icon: "note", color: "#0f766e", target: "module:screenNotes", group: "إعدادات النظام" },
  { id: "backup", title: "النسخ الاحتياطي", icon: "backup", color: "#0f766e", target: "module:database", group: "إعدادات النظام" },
  { id: "database", title: "ربط قاعدة البيانات", icon: "database", color: "#0369a1", target: "module:database", group: "إعدادات النظام" },
  { id: "activation", title: "تفعيل البرنامج", icon: "badge", color: "#d97706", target: "module:activation", group: "إعدادات النظام" },
  { id: "reports", title: "التقارير", icon: "chart", color: "#7c3aed", target: "reports", group: "التقارير والتحليلات" },
  { id: "parties", title: "العملاء والموردين", icon: "users", color: "#0891b2", target: "parties", group: "العمليات الرئيسية" },
  { id: "settingsHome", title: "الإعدادات", icon: "settings", color: "#475569", target: "settings", group: "إعدادات النظام" },
];

export const menuLabels: Record<string, { title: string; icon: string }> = {
  home: { title: "الرئيسية", icon: "home" },
  sale: { title: "فاتورة بيع سريع", icon: "receipt" },
  purchase: { title: "فاتورة مشتريات", icon: "shopping" },
  saleReturn: { title: "مرتجع مبيعات", icon: "return" },
  purchaseReturn: { title: "مرتجع مشتريات", icon: "return" },
  products: { title: "إضافة / إدارة الأصناف", icon: "boxes" },
  parties: { title: "العملاء والموردون", icon: "users" },
  invoices: { title: "سجل الفواتير", icon: "files" },
  reports: { title: "التقارير", icon: "chart" },
  users: { title: "المستخدمون والصلاحيات", icon: "shield" },
  settings: { title: "الإعدادات", icon: "settings" },
  database: { title: "ربط قاعدة البيانات", icon: "database" },
  activation: { title: "تفعيل البرنامج", icon: "badge" },
};

export const groups = ["العمليات الرئيسية", "المخزون والأصناف", "الحسابات والخزينة", "التقارير والتحليلات", "إعدادات النظام"] as const;
