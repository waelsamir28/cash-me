import type { AppSettings, Category, Invoice, Party, PosUser, Product } from "./types";

export const seedCategories: Category[] = [
  { id: "grocery", name: "بقالة وتموين", color: "#2563eb" },
  { id: "drinks", name: "مشروبات", color: "#0891b2" },
  { id: "dairy", name: "ألبان وبيض", color: "#7c3aed" },
  { id: "snacks", name: "حلويات وسناكس", color: "#db2777" },
  { id: "cleaning", name: "منظفات", color: "#059669" },
  { id: "personal", name: "عناية شخصية", color: "#ea580c" },
  { id: "frozen", name: "مجمدات", color: "#0284c7" },
  { id: "home", name: "مستلزمات منزلية", color: "#65a30d" },
];

const p = (id: string, code: string, barcode: string, name: string, categoryId: string, unit: string, price: number, cost: number, stock: number, minStock = 5): Product => ({ id, code, barcode, name, categoryId, unit, price, cost, stock, minStock, unitsPerBox: 12, boxPrice: Math.round(price * 12 * 100) / 100 });

export const seedProducts: Product[] = [
  p("p01", "1001", "6221001001", "أرز مصري فاخر", "grocery", "كيلو", 42, 36, 180, 30),
  p("p02", "1002", "6221001002", "سكر ناعم", "grocery", "كيلو", 38, 34, 145, 25),
  p("p03", "1003", "6221001003", "زيت عباد الشمس", "grocery", "زجاجة", 105, 91, 72, 15),
  p("p04", "1004", "6221001004", "مكرونة إسباجتي", "grocery", "كيس", 18, 13, 210, 30),
  p("p05", "1005", "6221001005", "مكرونة أقلام", "grocery", "كيس", 18, 13, 188, 30),
  p("p06", "1006", "6221001006", "دقيق فاخر", "grocery", "كيلو", 32, 27, 90, 20),
  p("p07", "1007", "6221001007", "عدس أصفر", "grocery", "كيلو", 58, 49, 64, 12),
  p("p08", "1008", "6221001008", "فول مدشوش", "grocery", "كيس", 32, 26, 83, 15),
  p("p09", "1009", "6221001009", "صلصة طماطم", "grocery", "برطمان", 28, 21, 66, 12),
  p("p10", "1010", "6221001010", "تونة قطع", "grocery", "علبة", 72, 60, 48, 10),
  p("p11", "1011", "6221001011", "شاي فتلة", "drinks", "علبة", 95, 79, 55, 10),
  p("p12", "1012", "6221001012", "قهوة سريعة التحضير", "drinks", "برطمان", 145, 119, 32, 8),
  p("p13", "1013", "6221001013", "مياه معدنية", "drinks", "زجاجة", 10, 6, 320, 48),
  p("p14", "1014", "6221001014", "عصير برتقال", "drinks", "علبة", 25, 18, 94, 20),
  p("p15", "1015", "6221001015", "مشروب غازي كولا", "drinks", "زجاجة", 30, 22, 116, 24),
  p("p16", "1016", "6221001016", "مشروب غازي برتقال", "drinks", "زجاجة", 30, 22, 86, 24),
  p("p17", "1017", "6221001017", "نسكافيه بالبندق", "drinks", "ظرف", 12, 8, 150, 24),
  p("p18", "1018", "6221001018", "لبن بودرة", "drinks", "كيس", 125, 104, 36, 8),
  p("p19", "1019", "6221001019", "لبن كامل الدسم", "dairy", "كرتونة", 38, 32, 74, 16),
  p("p20", "1020", "6221001020", "زبادي طبيعي", "dairy", "كوب", 12, 8, 98, 20),
  p("p21", "1021", "6221001021", "جبنة مثلثات", "dairy", "علبة", 58, 47, 44, 10),
  p("p22", "1022", "6221001022", "جبنة رومي", "dairy", "كيلو", 260, 220, 22, 5),
  p("p23", "1023", "6221001023", "زبدة بلدي", "dairy", "كيلو", 340, 295, 16, 4),
  p("p24", "1024", "6221001024", "بيض أبيض", "dairy", "كرتونة", 155, 138, 28, 8),
  p("p25", "1025", "6221001025", "شوكولاتة بالبندق", "snacks", "قطعة", 25, 18, 120, 24),
  p("p26", "1026", "6221001026", "بسكويت شاي", "snacks", "عبوة", 15, 10, 144, 24),
  p("p27", "1027", "6221001027", "ويفر بالفانيليا", "snacks", "قطعة", 12, 8, 160, 24),
  p("p28", "1028", "6221001028", "رقائق بطاطس بالملح", "snacks", "كيس", 15, 10, 108, 20),
  p("p29", "1029", "6221001029", "مصاصة فواكه", "snacks", "قطعة", 5, 2, 240, 40),
  p("p30", "1030", "6221001030", "حلاوة طحينية", "snacks", "علبة", 68, 54, 34, 8),
  p("p31", "1031", "6221001031", "مسحوق غسيل أوتوماتيك", "cleaning", "كيس", 185, 155, 38, 8),
  p("p32", "1032", "6221001032", "سائل غسيل الأطباق", "cleaning", "زجاجة", 62, 49, 54, 12),
  p("p33", "1033", "6221001033", "منظف أرضيات باللافندر", "cleaning", "زجاجة", 75, 58, 42, 8),
  p("p34", "1034", "6221001034", "كلور مركز", "cleaning", "زجاجة", 32, 24, 68, 12),
  p("p35", "1035", "6221001035", "مناديل مطبخ", "cleaning", "رول", 45, 34, 60, 12),
  p("p36", "1036", "6221001036", "صابون غسيل", "cleaning", "قطعة", 22, 16, 80, 16),
  p("p37", "1037", "6221001037", "شامبو للشعر", "personal", "زجاجة", 125, 98, 30, 6),
  p("p38", "1038", "6221001038", "بلسم مرطب", "personal", "زجاجة", 115, 89, 26, 6),
  p("p39", "1039", "6221001039", "معجون أسنان بالنعناع", "personal", "علبة", 58, 43, 58, 12),
  p("p40", "1040", "6221001040", "فرشاة أسنان ناعمة", "personal", "قطعة", 35, 24, 72, 12),
  p("p41", "1041", "6221001041", "صابون يدين سائل", "personal", "زجاجة", 65, 48, 36, 8),
  p("p42", "1042", "6221001042", "خضروات مشكلة مجمدة", "frozen", "كيس", 58, 44, 48, 10),
  p("p43", "1043", "6221001043", "بطاطس نصف مقلية", "frozen", "كيس", 95, 76, 30, 8),
  p("p44", "1044", "6221001044", "فراخ بانيه", "frozen", "كيس", 175, 146, 20, 5),
  p("p45", "1045", "6221001045", "آيس كريم فانيليا", "frozen", "علبة", 88, 67, 24, 6),
  p("p46", "1046", "6221001046", "أكياس تفريز", "home", "رول", 28, 19, 65, 12),
  p("p47", "1047", "6221001047", "ورق ألومنيوم", "home", "رول", 72, 55, 34, 8),
  p("p48", "1048", "6221001048", "فويل تغليف طعام", "home", "رول", 64, 47, 37, 8),
  p("p49", "1049", "6221001049", "أكواب ورقية", "home", "عبوة", 48, 35, 52, 10),
  p("p50", "1050", "6221001050", "أعواد قطن", "home", "علبة", 30, 21, 4, 10),
];

export const seedParties: Party[] = [
  { id: "c0", type: "customer", name: "عميل نقدي", phone: "—", address: "بيع مباشر من المحل", balance: 0 },
  { id: "c1", type: "customer", name: "أحمد محمود", phone: "01012345670", address: "شارع الجمهورية", balance: 1250 },
  { id: "c2", type: "customer", name: "سارة محمد", phone: "01123456781", address: "حي الزهور", balance: 0 },
  { id: "c3", type: "customer", name: "محمود علي", phone: "01234567892", address: "شارع النيل", balance: 480 },
  { id: "c4", type: "customer", name: "مطعم الضيافة", phone: "01098765432", address: "المنطقة التجارية", balance: 3250 },
  { id: "c5", type: "customer", name: "كافيه ريفيرا", phone: "01187654321", address: "كورنيش النيل", balance: 750 },
  { id: "s0", type: "supplier", name: "مورد نقدي", phone: "—", address: "شراء مباشر", balance: 0 },
  { id: "s1", type: "supplier", name: "شركة النور للتموين", phone: "0224567890", address: "العبور - المنطقة الصناعية", balance: 8400 },
  { id: "s2", type: "supplier", name: "المتحدة للمشروبات", phone: "0225678901", address: "القاهرة الجديدة", balance: 2300 },
  { id: "s3", type: "supplier", name: "الصفا للألبان", phone: "0226789012", address: "مدينة بدر", balance: 0 },
  { id: "s4", type: "supplier", name: "دلتا للمنظفات", phone: "0403456789", address: "طنطا", balance: 1650 },
];

/**
 * أول تشغيل: لا يوجد مالك بعد — شاشتا «إنشاء حساب المالك» و«تسجيل الدخول».
 * هؤلاء موظفون تجريبيون للعرض فقط، ويستطيع المالك مسحهم من شاشة المستخدمين.
 */
export const seedUsers: PosUser[] = [
  { id: "u2", name: "أحمد سامي", username: "ahmed", password: "123456", role: "كاشير", active: true },
  { id: "u3", name: "منى خالد", username: "mona", password: "123456", role: "محاسب", active: true },
  { id: "u4", name: "كريم عادل", username: "karim", password: "123456", role: "مخزن", active: false },
];

const summary = (background: string, numberColor: string): { background: string; numberColor: string; width: number; height: number; align: "center"; fontSize: number } => ({ background, numberColor, width: 150, height: 64, align: "center", fontSize: 22 });

export const defaultSettings: AppSettings = {
  store: {
    name: "CASH ME للتجارة",
    englishName: "CASH ME",
    phone: "01222355769",
    address: "القاهرة - شارع التحرير",
    taxNumber: "123-456-789",
    commercialNumber: "98765",
    logo: "",
    banner: { enabled: true, showLogo: true, title: "CASH ME", subtitle: "إدارة أسرع.. بيع أذكى.. أرباح أوضح", height: 112, width: 100, radius: 16, offer: true, offerText: "خصم 10% على كل فاتورة فوق 500 ج.م — العرض ساري هذا الأسبوع", background: "linear-gradient(120deg,#7c2d12,#9a3412 42%,#ea580c)", image: "" },
  },
  appearance: {
    barFrom: "#0a1b34", barTo: "#123a6b", barGradient: true,
    barTextColor: "#ffffff", barButtonColor: "#123a6b", barButtonTextColor: "#ffffff",
    railTextColor: "#dbe7f5", footerFrom: "#0a1b34", footerTo: "#123a6b", footerTextColor: "#ffffff",
    homeBackground: "", loginBackground: "", minimizeImage: "", homeBackgroundDim: 0, tourImages: ["", "", "", "", ""],
    minimizeFrom: "#eef3f9", minimizeTo: "#cfe0f2",
    railEnabled: true, railFrom: "#050e1c", railTo: "#0a1b34", railWidth: 96, panelColor: "#ffffff", panelTitleColor: "#0a1b34", railItems: [{ id: "home", visible: true }, { id: "sale", visible: true }, { id: "purchase", visible: true }, { id: "products", visible: true }, { id: "parties", visible: true }, { id: "invoices", visible: true }, { id: "reports", visible: true }, { id: "users", visible: true }, { id: "activation", visible: true }], railShowSearch: true, railShowSettings: true, theme: "sky", fontFamily: "cairo", fontScale: 100, fontWeight: 600, letterSpacing: 0, buttonStyle: "rounded", primaryColor: "#ea580c", hoverColor: "#c2410c", pressedColor: "#9a3412", textColor: "#ffffff" },
  cards: { style: "light", background: "#ffffff", textColor: "#1e293b", accentColor: "#ea580c", iconBackground: "#fff3e8", radius: 12, gap: 10, width: 150, height: 128, titleSize: 12, iconSize: 26, shadow: true, border: true, order: [] },
  menu: {
    backgroundColor: "#ffffff", textColor: "#1e293b", buttonColor: "#eff6ff", opacity: 98,
    items: ["home", "sale", "purchase", "saleReturn", "purchaseReturn", "products", "parties", "invoices", "reports", "users", "settings", "database", "activation"].map((id) => ({ id, visible: true })),
  },
  summary: { net: summary("#1e293b", "#ffffff"), paid: summary("#fef08a", "#166534"), remaining: summary("#fef9c3", "#15803d"), previous: summary("#e2e8f0", "#334155"), after: summary("#dbeafe", "#1d4ed8") },
  animations: { screen: "fade", menu: "dropdown", buttons: "lift" },
  paymentMethods: ["نقدي", "بطاقة بنكية", "فودافون كاش", "انستاباي"],
  barcode: { width: 50, height: 32, style: "rounded", showName: true, showCode: true },
  invoice: { template: "thermal", header: "شكراً لتعاملكم معنا", footer: "البضاعة المباعة تُرد خلال 14 يوماً بحالتها الأصلية", showLogo: true, showTax: true, showBarcode: true, showQr: true, fontFamily: "cairo", logoPosition: "center", storeNamePosition: "center", accent: "#0a1b34", inkColor: "#111827", paperTint: "#ffffff", logoSize: 56 },
  saleTheme: { barFrom: "#0a1b34", barTo: "#123a6b", barText: "#ffffff", stripBg: "#e9eef6", inputBg: "#ffffff", inputText: "#1e293b", inputBorder: "#cbd5e1", cardBg: "#ffffff", cardText: "#1e293b", cardPrice: "#1d4ed8", tableHeadBg: "#e2e8f0", tableHeadText: "#334155", tableAlt: "#f8fbfe", btnNew: "#e2e8f0", btnPay: "#f97316", btnPrint: "#15803d", btnSave: "#22c55e", screenBg: "#e8eef5" },
  autoBackup: { enabled: false, folder: "", hours: 24, keep: 10 },
  keys: { barcode: "F3", search: "Ctrl+K" },
  visibility: { globalSearch: true, sound: true, fullscreen: true, customerScreen: true, category: true, paymentMethod: true, instruction: true, invoiceNumber: true, productGrid: true, banner: true, previousBalance: true, afterBalance: true, login: false, windowControls: true },
  login: { enabled: false, welcome: "مرحباً بك في CASH ME", username: "wael", password: "123456" },
  connection: { mode: "local", localPath: "C:\\CASHYOU\\Data\\cashyou.db", cloudUrl: "", lastStatus: "النظام متصل" },
  license: { plan: "سنة واحدة", key: "", expiry: "حد 20 لكل نوع — 15 يوم", status: "trial", trialStartedAt: "" },
  security: { autoLockMinutes: 10, pins: {} },
};

const line = (productId: string, qty: number) => {
  const product = seedProducts.find((item) => item.id === productId)!;
  return { productId, code: product.code, name: product.name, unit: product.unit, qty, price: product.price, total: qty * product.price, factor: 1, saleUnit: "piece" as const };
};

export function seedInvoices(): Invoice[] {
  const now = Date.now();
  const definitions = [
    { type: "sale" as const, partyId: "c0", partyName: "عميل نقدي", items: [line("p13", 4), line("p14", 2)], paid: 90, days: 0 },
    { type: "sale" as const, partyId: "c1", partyName: "أحمد محمود", items: [line("p01", 3), line("p03", 1), line("p19", 2)], paid: 200, days: 0 },
    { type: "purchase" as const, partyId: "s1", partyName: "شركة النور للتموين", items: [line("p04", 20), line("p05", 15)], paid: 500, days: 1 },
    { type: "sale" as const, partyId: "c4", partyName: "مطعم الضيافة", items: [line("p03", 4), line("p01", 10), line("p02", 5)], paid: 800, days: 1 },
    { type: "saleReturn" as const, partyId: "c2", partyName: "سارة محمد", items: [line("p17", 2)], paid: 24, days: 2 },
    { type: "sale" as const, partyId: "c5", partyName: "كافيه ريفيرا", items: [line("p12", 2), line("p17", 10), line("p13", 12)], paid: 530, days: 3 },
    { type: "purchaseReturn" as const, partyId: "s4", partyName: "دلتا للمنظفات", items: [line("p06", 2)], paid: 64, days: 4 },
  ];
  return definitions.map((item, index) => {
    const net = item.items.reduce((sum, current) => sum + current.total, 0);
    const previousBalance = 0;
    const direction = item.type === "sale" || item.type === "purchase" ? 1 : -1;
    return { id: index + 1, number: 4009 + index, type: item.type, partyId: item.partyId, partyName: item.partyName, paymentMethod: "نقدي", paymentType: item.paid >= net ? "نقدي" : "آجل", items: item.items, net, paid: item.paid, previousBalance, balanceAfter: previousBalance + direction * (net - item.paid), overpaymentMode: null, createdAt: new Date(now - item.days * 86400000 - index * 3600000).toISOString(), userName: "م. وائل الجمال", sourceInvoiceId: null };
  });
}
