export interface FontDefinition {
  id: string;
  /** الاسم الظاهر في الإعدادات */
  label: string;
  /** عائلة CSS بعد تحميل ملف الخط */
  family: string;
  /** وصف قصير */
  note: string;
  /** أوزان متاحة للعرض فقط (الخط متغير الوزن) */
  variable: boolean;
}

/**
 * الخطوط المرفقة داخل البرنامج نفسه (تعمل بدون إنترنت على جهاز العميل).
 * تُحمَّل عبر CSS الخاص بـ fontsource في globals.css.
 */
export const fonts: FontDefinition[] = [
  { id: "cairo", label: "Cairo — القاهرة", family: "CashMe Cairo", note: "متغير الوزن 200 إلى 1000", variable: true },
  { id: "noto", label: "Noto Sans Arabic — نوتو", family: "CashMe Noto", note: "متغير الوزن 100 إلى 900 — أوضح قراءة", variable: true },
  { id: "tajawal", label: "Tajawal — تجوّل", family: "CashMe Tajawal", note: "عريض وحديث", variable: false },
  { id: "readex", label: "Readex Pro — ريدكس", family: "CashMe Readex", note: "متوسط الوزن — مناسب الشاشات", variable: false },
  { id: "segoe", label: "Segoe UI — ويندوز", family: '"Segoe UI", Tahoma, Arial, sans-serif', note: "خط النظام بدون تحميل", variable: false },
  { id: "tahoma", label: "Tahoma — تاهوما", family: "Tahoma, Arial, sans-serif", note: "خط النظام القديم", variable: false },
  { id: "traditional", label: "Traditional Arabic — كلاسيكي", family: '"Traditional Arabic", Tahoma, serif', note: "خط نظام كلاسيكي", variable: false },
];

export const fontWeights = [
  { value: 300, label: "رفيع 300" },
  { value: 400, label: "عادي 400" },
  { value: 500, label: "متوسط 500" },
  { value: 600, label: "شبه عريض 600" },
  { value: 700, label: "عريض 700" },
  { value: 800, label: "أعرض 800" },
  { value: 900, label: "الأعرض 900" },
];

export function fontFamilyOf(id: string) {
  return (fonts.find((font) => font.id === id) ?? fonts[0]).family;
}
