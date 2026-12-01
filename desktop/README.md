# CASH YOU — نسخة Windows (EXE)

تطبيق سطح المكتب لبرنامج **CASH YOU / كاش يو** مبني على Electron + Next.js، مع **قاعدة بيانات PostgreSQL مدمجة** داخل البرنامج
(PGlite — PostgreSQL الحقيقي مُجمَّع إلى WebAssembly)، فلا يحتاج العميل إلى تثبيت أي سيرفر قاعدة بيانات.

---

## 1) شكل ملفات النسخة

| الملف | الوصف |
| --- | --- |
| `CASH YOU-2.0.0-x64.exe` | ملف التثبيت (Setup) — إنشاء اختصارات على سطح المكتب وقائمة ابدأ |
| `CASH YOU-2.0.0-Portable.exe` | نسخة محمولة تعمل بالنقر المزدوج بدون تثبيت |
| `latest.yml` | معلومات آخر إصدار |
| `blockmap` | ملفات التحديث التفاضلي |

---

## 2) البناء عبر GitHub Actions (الطريقة الموصى بها)

1. افتح تبويب **Actions** في المستودع.
2. اختر **Build CASH YOU Windows EXE**.
3. اضغط **Run workflow** وحدد الفرع المطلوب.
4. بعد انتهاء التشغيل (٢–٤ دقائق) نزّل الـ Artifact باسم **CASHYOU-Windows-EXE**.
5. لنشر الإصدار للعملاء: أنشئ Tag مثل `v2.0.1` وادفعه — سيتم إنشاء **GitHub Release** تلقائيًا مع ملفات EXE
   (الوسم `v2.0.0` موجود بالفعل وهذا هو الإصدار المنشور حاليًا).
   ```bash
   git tag v2.0.1
   git push origin v2.0.1
   ```

روابط التحميل الجاهزة: <https://github.com/waelsamir28/cash-me/releases>

خطوات الـ Workflow (`../.github/workflows/build-windows-exe.yml`):

1. `npm ci` لتثبيت اعتماديات تطبيق الويب.
2. `npm run typecheck` + `npm run build` (Next.js standalone).
3. `node scripts/prepare-desktop.js` لنسخ مخرجات البناء إلى `desktop/payload`.
4. تثبيت Electron ثم `electron-builder --win nsis portable`.
5. رفع الـ EXE كـ Artifact (وعلى الـ Tag: نشر Release).

---

## 3) البناء محلياً (Windows)

```powershell
# من جذر المشروع
npm install
npm run dist:win
```

آخر خطوة تنتج الملفات داخل `desktop\dist\`.

خطوات يدوية مكافئة:

```powershell
npm install
npm run build
node scripts/prepare-desktop.js
cd desktop
npm install
npm run dist
```

---

## 4) كيف يعمل البرنامج على جهاز العميل

- عند التشغيل، Electron يفتح خادم Next.js الداخلي على منفذ محلي حر ويحمّل الواجهة داخل نافذة التطبيق
  (لا حاجة لفتح المتصفح).
- **قاعدة البيانات**: يُشغَّل PostgreSQL المدمج ويُحفظ على القرص داخل:
  `%APPDATA%\CASH YOU\data\database`
- **ملفات التشغيل**: تُنسخ إلى `%APPDATA%\CASH YOU\data\runtime` حتى تعمل حتى لو ثُبّت البرنامج داخل
  `Program Files` (مجلد غير قابل للكتابة).
- القائمة العلوية تحتوي: **فتح مجلد البيانات** (يظهر مكان قاعدة البيانات والنسخ الاحتياطية) و**إعادة تحميل**.
- للنسخ الاحتياطي: من داخل البرنامج → صفحة **قاعدة البيانات والنسخ الاحتياطي** → *تنزيل نسخة احتياطية*.
  الملف بصيغة JSON ويمكن استعادته من نفس الصفحة.

> **مهم:** لا تحذف مجلد `%APPDATA%\CASH YOU\data` لأنه يحتوي كل بيانات المتجر.
> إلغاء تثبيت البرنامج لا يحذف هذا المجلد (تم إيقاف `deleteAppDataOnUninstall`).

---

## 5) الترخيص والتفعيل

- كود الجهاز يظهر في صفحة **تفعيل البرنامج** داخل التطبيق.
- توليد أكواد التفعيل يتم عبر `tools/cashyou-activation-generator.html` (مُرفق أيضًا داخل النسخة المثبتة).
- النسخة التجريبية محدودة بـ 20 عنصرًا لكل نوع (أصناف/فواتير/عملاء/موردين/مستخدمين/تصنيفات/سجلات).

---

## 6) ملاحظات فنية

- **Electron 33** + **Next.js 16** (output: standalone) + **PGlite 0.2**.
- التطبيق يستخدم `process.execPath` مع `ELECTRON_RUN_AS_NODE=1` لتشغيل الخادم، أي لا يحتاج Node.js على جهاز العميل.
- الحماية: `contextIsolation` و`sandbox` مفعّلان، و`nodeIntegration` مغلق.
- الملفات غير موقّعة رقمياً (Code Signing)، لذلك قد يظهر تحذير SmartScreen عند أول تشغيل:
  اضغط **More info → Run anyway**، أو استخدم شهادة توقيع عبر إضافة `win.signingHashAlgorithms` و`CSC_LINK` في إعدادات
  electron-builder.
