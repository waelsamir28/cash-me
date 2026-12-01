# Cash-Me — كاش مي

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
- البناء عبر GitHub Actions: تبويب **Actions** ← **Build Cash-Me Windows EXE** ← **Run workflow** ← نزّل الـ Artifact
  `Cash-Me-Windows-EXE`.
- أو محلياً على Windows: `npm install` ثم `npm run dist:win` (الناتج في `desktop/dist`).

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
