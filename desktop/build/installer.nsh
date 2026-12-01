; ============================================================================
;  CASH ME — تخصيص شاشات المثبّت (نسخة داكنة بأسلوب Windows 11 + عربي RTL)
;  يُستدعى من electron-builder عبر  nsis.include = build/installer.nsh
;  الخطافات المستخدمة: customWelcomePage / customFinishPage / MUI_CUSTOMFUNCTION_GUIINIT
; ============================================================================

!define CASHME_VERSION "2.3.0"
!define CASHME_SIGN "تنفيذ م/ وائل الجمال  |  01222355769"

; --- ألوان المثبّت (BGR) ----------------------------------------------------
!define MUI_BGCOLOR      "0F172A"
!define MUI_TEXTCOLOR    "E9EEF6"
!define MUI_INSTFILESPAGE_COLORS "E9EEF6 0B121C"

BrandingText "CASH ME ${CASHME_VERSION} — ${CASHME_SIGN}"
ShowInstDetails show

; واجهة عربية من اليمين لليسار + ألوان داكنة (MUI2 يملك .onGUIInit لذلك نستخدم الخطاف)
!define MUI_CUSTOMFUNCTION_GUIINIT CashMeGuiInit
Function CashMeGuiInit
  System::Call "user32::SetProcessDefaultLayout(i 0x1)"
  SetCtlColors "E9EEF6" "0B121C"
FunctionEnd

; ============================================================================
;  صفحة الترحيب
; ============================================================================
!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "مرحباً بك في CASH ME"
  !define MUI_WELCOMEPAGE_TITLE_3LINES
  !define MUI_WELCOMEPAGE_TEXT "نظام المبيعات ونقاط البيع الأسرع في مصر.\r\n\r\n• شاشة بيع بالباركود وتقارير أرباح لحظية\r\n• فواتير حرارية 80mm و A4 بتصميم باسم متجرك\r\n• نسخ احتياطي واستعادة بضغطة واحدة\r\n\r\nالتثبيت يستغرق أقل من دقيقة، والبرنامج يعمل بدون إنترنت."
  !insertmacro MUI_PAGE_WELCOME
!macroend

; ============================================================================
;  صفحة النهاية
; ============================================================================
!macro customFinishPage
  !define MUI_FINISHPAGE_TITLE "تم تثبيت CASH ME بنجاح"
  !define MUI_FINISHPAGE_TEXT "البرنامج جاهز للعمل الآن.\r\n\r\nاضغط «إنهاء» لتظهر لك جولة سريعة بالصور تشرح أهم الشاشات، ثم يُفتح البرنامج تلقائياً على شاشة إنشاء حساب المالك.\r\n\r\n${CASHME_SIGN}"
  !define MUI_FINISHPAGE_RUN "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
  !define MUI_FINISHPAGE_RUN_TEXT "تشغيل CASH ME الآن"
  !define MUI_FINISHPAGE_NOREBOOTSUPPORT
  !insertmacro MUI_PAGE_FINISH
!macroend

!macro customUnWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "إزالة CASH ME"
  !define MUI_WELCOMEPAGE_TEXT "سيتم إزالة البرنامج من هذا الجهاز.\r\nبياناتك (الفواتير والأصناف) تبقى محفوظة في مجلد المستخدم ولا تُحذف.\r\n\r\n${CASHME_SIGN}"
  !insertmacro MUI_UNPAGE_WELCOME
!macroend
