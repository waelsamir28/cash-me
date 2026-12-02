; CASH YOU custom MUI theme. Evaluated before electron-builder emits its pages.
!macro customHeader
  !ifdef MUI_BGCOLOR
    !undef MUI_BGCOLOR
  !endif
  !define MUI_BGCOLOR "101827"
  !ifdef MUI_TEXTCOLOR
    !undef MUI_TEXTCOLOR
  !endif
  !define MUI_TEXTCOLOR "E2E8F0"
  !ifdef MUI_HEADER_TRANSPARENT_TEXT
    !undef MUI_HEADER_TRANSPARENT_TEXT
  !endif
  !define MUI_HEADER_TRANSPARENT_TEXT
  !ifdef MUI_WELCOMEPAGE_TITLE
    !undef MUI_WELCOMEPAGE_TITLE
  !endif
  !define MUI_WELCOMEPAGE_TITLE "مرحباً بك في CASH YOU"
  !ifdef MUI_WELCOMEPAGE_TEXT
    !undef MUI_WELCOMEPAGE_TEXT
  !endif
  !define MUI_WELCOMEPAGE_TEXT "سيقوم هذا المعالج بتثبيت كاش يو لإدارة المبيعات ونقاط البيع. اضغط التالي للمتابعة.$\r$\n$\r$\nيُنصح بإغلاق البرامج الأخرى قبل بدء التثبيت."
  !ifdef MUI_INSTFILESPAGE_TEXT
    !undef MUI_INSTFILESPAGE_TEXT
  !endif
  !define MUI_INSTFILESPAGE_TEXT "جارٍ نسخ ملفات CASH YOU وتجهيزها. قد تستغرق هذه الخطوة بعض الوقت؛ اترك المعالج مفتوحاً وسيكتمل التثبيت تلقائياً."
  !ifdef MUI_FINISHPAGE_TITLE
    !undef MUI_FINISHPAGE_TITLE
  !endif
  !define MUI_FINISHPAGE_TITLE "اكتمل تثبيت CASH YOU — الإصدار 1.9.1"
  !ifdef MUI_FINISHPAGE_TEXT
    !undef MUI_FINISHPAGE_TEXT
  !endif
  !define MUI_FINISHPAGE_TEXT "تم تثبيت البرنامج بنجاح. عند تشغيله ستظهر لك جولة تعريفية قصيرة ثم شاشة تسجيل الدخول أو إنشاء مستخدم جديد.$\r$\n$\r$\nتصميم وتنفيذ م/ وائل الجمال | 01222355769"
!macroend
