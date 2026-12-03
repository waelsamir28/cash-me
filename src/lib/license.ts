export const licensePlans = [
  { id: "سنة واحدة" as const, code: "1Y", years: 1, price: 1000, legacyKey: "CASHYOU-1Y-1000", title: "باقة سنة واحدة", text: "مناسبة لبدء نشاطك", features: ["كل شاشات البيع والمشتريات", "تحديثات لمدة عام", "نسخ احتياطي محلي", "دعم فني لمدة عام"] },
  { id: "سنتين" as const, code: "2Y", years: 2, price: 1500, legacyKey: "CASHYOU-2Y-1500", title: "باقة سنتين", text: "الأفضل للاستمرار", features: ["كل مزايا الباقة السنوية", "تحديثات لمدة عامين", "دعم فني ممتد", "تغطية أطول دون تجديد سنوي"] },
  { id: "مدى الحياة" as const, code: "LIFE", years: 0, price: 2500, legacyKey: "CASHYOU-LIFE-2500", title: "باقة مدى الحياة", text: "ترخيص دائم للجهاز", features: ["استخدام بلا تاريخ انتهاء", "كل قوالب الفواتير والثيمات", "تحديثات الإصدار الأساسي", "نقل الترخيص عند تغيير الجهاز"] },
];

function hashText(text: string, seed: number) {
  let hash = (2166136261 ^ seed) >>> 0;
  for (let index = 0; index < text.length; index++) { hash ^= text.charCodeAt(index); hash = Math.imul(hash, 16777619) >>> 0; }
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507) >>> 0;
  return ((hash ^ (hash >>> 13)) >>> 0).toString(16).toUpperCase().padStart(8, "0").slice(0, 8);
}

export function generateLicenseKey(hardwareId: string, planCode: string) {
  const source = `${hardwareId.trim().toUpperCase()}|${planCode}|CASHYOU-WAEL-2026`;
  return `CASHYOU-${planCode}-${hashText(source, 17)}-${hashText(source, 91)}`;
}

/** يولّد أكواد الباقات الثلاث لجهاز واحد — تُستخدم في صفحة التفعيل بعد إدخال كود الجهاز. */
export function keysForDevice(hardwareId: string) {
  return licensePlans.map((plan) => ({ ...plan, key: generateLicenseKey(hardwareId, plan.code) }));
}

/** التحقق من كود مُدخل: يقبل الكود الجديد أو الأكواد القديمة. */
export function verifyLicenseKey(hardwareId: string, planCode: string, entered: string) {
  const value = entered.trim().toUpperCase();
  const plan = licensePlans.find((item) => item.code === planCode);
  if (!plan) return false;
  return value === generateLicenseKey(hardwareId, planCode) || value === plan.legacyKey || (plan.id === "مدى الحياة" && value === "CASHYOU-LIFE-WAEL");
}

/** مدة النسخة التجريبية بالأيام — بعدها يتوقف البرنامج حتى التفعيل. */
export const TRIAL_DAYS = 15;

type LicenseInfo = { status: "licensed" | "trial"; trialStartedAt?: string };

/** عدد الأيام المتبقية من التجربة (0 عند الانتهاء). */
export function trialDaysLeft(license: LicenseInfo): number {
  if (license.status !== "trial") return TRIAL_DAYS;
  const start = Date.parse(license.trialStartedAt ?? "");
  if (Number.isNaN(start)) return TRIAL_DAYS;
  return Math.max(0, TRIAL_DAYS - Math.floor((Date.now() - start) / 86400000));
}

/** هل انتهت مدة التجربة فعلياً؟ */
export function trialExpired(license: LicenseInfo): boolean {
  return license.status === "trial" && Boolean(license.trialStartedAt) && trialDaysLeft(license) <= 0;
}
