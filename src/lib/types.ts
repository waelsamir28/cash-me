export type InvoiceType = "sale" | "purchase" | "saleReturn" | "purchaseReturn" | "quote";
export type PartyType = "customer" | "supplier";
export type Screen =
  | "home"
  | "sale"
  | "purchase"
  | "saleReturn"
  | "purchaseReturn"
  | "quote"
  | "holds"
  | "products"
  | "parties"
  | "invoices"
  | "reports"
  | "settings"
  | "users"
  | `module:${string}`;

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface Product {
  id: string;
  code: string;
  barcode: string;
  name: string;
  categoryId: string;
  unit: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  unitsPerBox: number;
  boxPrice: number;
}

export interface Party {
  id: string;
  type: PartyType;
  name: string;
  phone: string;
  address: string;
  balance: number;
}

export interface PosUser {
  id: string;
  name: string;
  username: string;
  password: string;
  role: "owner" | "مدير النظام" | "كاشير" | "محاسب" | "مخزن";
  active: boolean;
}

export interface InvoiceLine {
  productId: string;
  code: string;
  name: string;
  unit: string;
  qty: number;
  price: number;
  total: number;
  factor: number;
  saleUnit: "piece" | "box";
}

export interface Invoice {
  id: number;
  number: number;
  type: InvoiceType;
  partyId: string;
  partyName: string;
  paymentMethod: string;
  paymentType: "نقدي" | "آجل";
  items: InvoiceLine[];
  net: number;
  paid: number;
  previousBalance: number;
  balanceAfter: number;
  overpaymentMode: "change" | "credit" | null;
  createdAt: string;
  userName: string;
  sourceInvoiceId: number | null;
}

export interface PosRecord {
  id: number;
  kind: "expense" | "note" | "activity";
  title: string;
  amount: number;
  details: string;
  createdAt: string;
}

export type SummaryKey = "net" | "paid" | "remaining" | "previous" | "after";
export type SummaryAlign = "center" | "labelRight" | "labelLeft" | "stacked";

export interface SummaryStyle {
  background: string;
  numberColor: string;
  width: number;
  height: number;
  align: SummaryAlign;
  fontSize: number;
}

export interface AppSettings {
  store: {
    name: string;
    englishName: string;
    phone: string;
    address: string;
    taxNumber: string;
    commercialNumber: string;
    logo: string;
    banner: {
      enabled: boolean;
      showLogo: boolean;
      title: string;
      subtitle: string;
      height: number;
      /** عرض البانر كنسبة من مساحة المحتوى (60–100%) */
      width: number;
      /** زوايا البانر px */
      radius: number;
      /** شريط عروض/إعلان أسفل البانر */
      offer: boolean;
      offerText: string;
      background: string;
      image: string;
    };
  };
  appearance: {
    theme: string;
    fontFamily: string;
    fontScale: number;
    /** 300 = رفيع … 900 = عريض (يُطبَّق على العناوين والأزرار) */
    fontWeight: number;
    /** تباعد الحروف، بالسالب أو الموجب */
    letterSpacing: number;
    buttonStyle: string;
    primaryColor: string;
    hoverColor: string;
    pressedColor: string;
    textColor: string;
    /** تدرّج شريط العنوان (لونان) */
    barFrom: string;
    barTo: string;
    barGradient: boolean;
    barTextColor: string;
    barButtonColor: string;
    barButtonTextColor: string;
    railTextColor: string;
    footerFrom: string;
    footerTo: string;
    footerTextColor: string;
    homeBackground: string;
    loginBackground: string;
    /** صورة خلفية شاشة التصغير */
    minimizeImage: string;
    /** تعتيم خلفية الرئيسية بنسبة 0-85 */
    homeBackgroundDim: number;
    tourImages: string[];
    /** خلفية شاشة التصغير */
    minimizeFrom: string;
    minimizeTo: string;
    /** شريط التنقّل الجانبي */
    railEnabled: boolean;
    railFrom: string;
    railTo: string;
    railWidth: number;
    /** خلفية منطقة الكروت في الشاشة الرئيسية */
    panelColor: string;
    panelTitleColor: string;
    panelImage?: string;
    /** عناصر الشريط الجانبي وترتيبها */
    railItems: Array<{ id: string; visible: boolean }>;
    railShowSearch: boolean;
    railShowSettings: boolean;
  };
  /** مظهر كروت الشاشة الرئيسية — الألوان والمقاسات */
  cards: {
    style: "light" | "colored" | "glass";
    background: string;
    textColor: string;
    accentColor: string;
    iconBackground: string;
    radius: number;
    gap: number;
    /** عرض الكارت بالبكسل (أقل = كروت أصغر) */
    width: number;
    /** ارتفاع الكارت بالبكسل */
    height: number;
    titleSize: number;
    iconSize: number;
    shadow: boolean;
    border: boolean;
    /** ترتيب مخصص للكروت (معرّفات) — فارغ = الترتيب الطبيعي */
    order: string[];
  };
  menu: {
    backgroundColor: string;
    textColor: string;
    buttonColor: string;
    opacity: number;
    items: { id: string; visible: boolean }[];
  };
  summary: Record<SummaryKey, SummaryStyle>;
  animations: {
    screen: string;
    menu: string;
    buttons: string;
  };
  paymentMethods: string[];
  barcode: {
    width: number;
    height: number;
    style: "classic" | "rounded" | "minimal" | "bold";
    showName: boolean;
    showCode: boolean;
  };
  invoice: {
    template: "thermal" | "a4" | "a5" | "compact";
    header: string;
    footer: string;
    showLogo: boolean;
    showTax: boolean;
    showBarcode: boolean;
    /** باركود QR داخل الفاتورة (بيانات المحل والفاتورة) */
    showQr: boolean;
    /** نوع خط الفاتورة المطبوعة */
    fontFamily: string;
    /** موضع اللوجو داخل الفاتورة */
    logoPosition: "right" | "center" | "left";
    /** موضع بيانات المحل */
    storeNamePosition: "right" | "center" | "left";
    accent: string;
    inkColor: string;
    paperTint: string;
    /** حجم اللوجو داخل الفاتورة بالبكسل */
    logoSize: number;
  };
  /** ألوان شاشة البيع — تحكم كامل في كل جزء */
  saleTheme: {
    barFrom: string;
    barTo: string;
    barText: string;
    stripBg: string;
    inputBg: string;
    inputText: string;
    inputBorder: string;
    cardBg: string;
    cardText: string;
    cardPrice: string;
    tableHeadBg: string;
    tableHeadText: string;
    tableAlt: string;
    btnNew: string;
    btnPay: string;
    btnPrint: string;
    btnSave: string;
    /** خلفية شاشة البيع نفسها — أساسي للثيمات الداكنة */
    screenBg: string;
  };
  /** نسخ احتياطي تلقائي لمجلد محدد (قرص USB أو مجلد شبكة) */
  autoBackup: {
    enabled: boolean;
    folder: string;
    /** كل كم ساعة تُؤخذ نسخة */
    hours: number;
    /** كم نسخة نحتفظ بها — الأقدم يُحذف تلقائيًا */
    keep: number;
  };
  /** اختصارات لوحة المفاتيح القابلة للتخصيص */
  keys: {
    /** تركيز خانة الباركود في شاشة البيع */
    barcode: string;
    /** فتح البحث العام */
    search: string;
  };
  /** الأمان: قفل تلقائي بعد فترة خمول + أرقام سرية لكل مستخدم */
  security: {
    /** دقائق الخمول قبل القفل التلقائي — 0 يعني إيقاف القفل التلقائي */
    autoLockMinutes: number;
    /** الرقم السري للقفل لكل مستخدم (معرّف المستخدم ← رقم) */
    pins: Record<string, string>;
  };
  visibility: Record<string, boolean>;
  login: {
    enabled: boolean;
    welcome: string;
    username: string;
    password: string;
  };
  connection: {
    mode: "local" | "cloud";
    localPath: string;
    cloudUrl: string;
    lastStatus: string;
  };
  license: {
    plan: "سنة واحدة" | "سنتين" | "مدى الحياة";
    key: string;
    expiry: string;
    status: "licensed" | "trial";
    /** بداية العد التنازلي للنسخة التجريبية (15 يوماً) — يُختم عند أول تشغيل. */
    trialStartedAt?: string;
  };
}

export interface BootstrapData {
  products: Product[];
  categories: Category[];
  parties: Party[];
  invoices: Invoice[];
  users: PosUser[];
  records: PosRecord[];
  holds: HeldInvoice[];
  settings: AppSettings;
}

export const invoiceTitles: Record<InvoiceType, string> = {
  sale: "فاتورة بيع سريع",
  purchase: "فاتورة مشتريات",
  saleReturn: "مرتجع مبيعات",
  purchaseReturn: "مرتجع مشتريات",
  quote: "عرض سعر",
};

/** فاتورة معلقة — عمل متوقف في شاشة البيع يُستعاد لاحقاً. */
export interface HeldInvoice {
  id: string;
  docType: InvoiceType;
  partyId: string;
  partyName: string;
  paymentMethod: string;
  paymentType: "نقدي" | "آجل";
  items: InvoiceLine[];
  net: number;
  userName: string;
  createdAt: string;
  updatedAt: string;
}

export const summaryLabels: Record<SummaryKey, string> = {
  net: "المبلغ الصافي",
  paid: "المدفوع",
  remaining: "المتبقي",
  previous: "الرصيد السابق",
  after: "الرصيد بعد الفاتورة",
};
