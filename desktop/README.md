# CASH YOU — Desktop (Electron)

تغليف تطبيق الويب (Next.js) كتطبيق Windows عبر Electron + electron-builder.

## البناء محلياً

```powershell
# من جذر المشروع
npm install --no-audit --no-fund
npm run build

# تجهيز ملفات standalone
mkdir desktop\app
xcopy /E /I .next\standalone\* desktop\app\
xcopy /E /I public desktop\app\public
xcopy /E /I .next\static desktop\app\.next\static

# تثبيت Electron وبناء EXE
cd desktop
npm install --no-audit --no-fund
npm run dist
```

الناتج في `desktop/dist/`:
- `CASH YOU-1.9.1-x64.exe` (Setup)
- `CASH YOU-1.9.1-Portable.exe` (Portable)
- `latest.yml` (للتحديث التلقائي)

## البناء عبر GitHub Actions

الـWorkflow في `.github/workflows/build-windows-exe.yml` يعمل عند:
- Push على `main`
- Tag مثل `v1.9.1`
- تشغيل يدوي من تبويب Actions

ويرفع Artifact باسم `Fatora-Windows-EXE`، وينشر GitHub Release عند وجود Tag.

## تجربة التثبيت والبداية الأولى

- معالج NSIS يستخدم ألواناً داكنة ورسومات CASH YOU المخصصة (أيقونة البرنامج، ترويسة التثبيت، ولوحة ترحيب جانبية تتضمن الإصدار وبيانات التواصل). تظهر رسالة إرشادية أثناء نسخ الملفات لتوضيح أن خطوة التثبيت قد تستغرق بعض الوقت.
- عند أول تشغيل بعد التثبيت تظهر جولة تعريفية من ثلاث شاشات، مع «تخطي الكل» و«التالي» و«ابدأ الآن»، ثم شاشة تحميل افتتاحية، وبعدها شاشة واحدة لتسجيل الدخول أو إنشاء مستخدم جديد.
- ملفات التصميم القابلة للتعديل موجودة في `desktop/assets/`، وتخصيص NSIS في `desktop/assets/installer.nsh`.
