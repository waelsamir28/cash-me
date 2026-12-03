# CASH ME — نظام المبيعات ونقاط البيع

نظام مبيعات ونقاط بيع (POS) عربي متكامل: أصناف، فواتير بيع وشراء، مرتجعات، مخزون، عملاء وموردين،
تحصيلات، تقارير، نسخ احتياطي، وترخيص مرتبط بالجهاز.

## التشغيل على الويب (PostgreSQL)

```bash
npm install
export DATABASE_URL="postgresql://user:password@host:5432/db"
npm run build
npm start
```

## نسخة Windows EXE (بدون أي قاعدة بيانات خارجية)

نسخة سطح المكتب تُغلَّف بـ Electron وتحتوي **PostgreSQL مدمج** (PGlite/WASM)، فيعمل البرنامج على أي جهاز Windows
بدون تثبيت سيرفر قاعدة بيانات. حجم المثبّت صغير والتثبيت سريع (بدون ضغط).

- التحميل الجاهز: <https://github.com/waelsamir28/cash-me/releases>
- البناء عبر GitHub Actions: تبويب **Actions** ← **Build CASH YOU Windows EXE** ← **Run workflow** ← نزّل الـ Artifact
  `Cash-Me-Windows-EXE`.
- أو محلياً على Windows: `npm install` ثم `npm run dist:win` (الناتج في `desktop/dist`).

## أحدث الملفات الجاهزة (v2.3.3)

- مثبّت: <https://github.com/waelsamir28/cash-me/releases/download/v2.3.3/CASH-ME-2.3.3-Setup.exe> (82.9 MB)
- نسخة محمولة: <https://github.com/waelsamir28/cash-me/releases/download/v2.3.3/CASH-ME-2.3.3-Portable.exe> (82.6 MB)

## الميزات الأساسية

- **هوية CASH ME** على كل شاشة، أيقونة البرتقالية للبرنامج والمثبّت، والشعار اللامع داخل الشاشات.
- **مثبّت عربي داكن** بأسلوب Windows 11: ترحيب، شعار، شريط ترقيم `CASH ME <الإصدار> | تنفيذ م/ وائل الجمال | 01222355769`.
- **جولة تعريفية** بعد التثبيت (5 شاشات + تخطي الكل + «ابدأ») ثم شاشة فتح ثانية، والبرنامج يفتح ملء الشاشة.
- **شاشة دخول واحدة** (إنشاء المالك + تسجيل الدخول) — أول تشغيل يفرض إنشاء حساب المالك، وكل تشغيل يطلب الدخول.
- **9 كروت رئيسية** في الوسط + «عرض كل الوحدات» + زر سحري يبدّل النمط (أبيض/ملون/زجاجي) فوراً.
- **7 خطوط عربية** (Cairo, Noto Sans Arabic, Tajawal, Readex Pro, Segoe UI, Tahoma, Traditional) بتحكم كامل في الوزن والحجم والتباعد.
- **ترخيص 3 باقات**: سنة / سنتين / مدى الحياة — شاشة الدعم الفني غير ظاهرة في القوائم وتُصدر الأكواد الثلاثة بعد إدخال كود الجهاز.
- نسخ احتياطي واستعادة، تقارير، فواتير حرارية و A4، ويعمل بالكامل بدون إنترنت.

التفاصيل الكاملة في [`desktop/README.md`](desktop/README.md).

## بنية المشروع

```
src/app/            صفحات Next.js ونقاط الـ API
src/components/     واجهة نقاط البيع (React)
src/db/             مخطط Drizzle + محرك قاعدة البيانات المدمج للنسخة المكتبية
desktop/            Electron (main.js) وإعدادات electron-builder
scripts/            تجهيز مخرجات البناء للنسخة المكتبية
tools/              مولّد أكواد التفعيل (HTML يعمل بدون إنترنت)
.github/workflows/  بناء الـ EXE + فحوصات CI
```

## قاعدة البيانات

| البيئة | كيف تعمل |
| --- | --- |
| ويب / سحابة | `DATABASE_URL` → PostgreSQL عادي عبر `pg` |
| نسخة Windows | لا يوجد `DATABASE_URL` → PostgreSQL مدمج (PGlite) محفوظ في `%APPDATA%\Cash-Me\data\database` |

الجداول تُنشأ تلقائياً عند أول تشغيل (`src/db/embedded-schema.ts`).
