; ============================================================================
;  ملف تجريبي لفحص تركيب نصوص المثبّت بسرعة (makensis فقط، بدون حزم التطبيق)
;  يُشغَّل من .github/workflows/nsis-check.yml أو يدوياً:
;     makensis /INPUTCHARSET UTF8 desktop/build/nsis-check.nsi
;  الهدف: كشف أخطاء الصياغة في installer-ui.nsh خلال ثوانٍ بدل دقائق.
; ============================================================================

!define CASHME_CHECK              ; يُفهم داخل installer-ui.nsh لتخطي ضغط الملفات
!define VERSION "9.9.9"
!define PRODUCT_NAME "CASH ME"
!define PRODUCT_FILENAME "CASH ME"
!define APP_FILENAME "CASH ME"
!define APP_EXECUTABLE_FILENAME "CASH ME.exe"
!define APP_PACKAGE_NAME "cash-me"
!define UNINSTALL_REGISTRY_KEY "Software\CASH ME"
!define INSTALL_REGISTRY_KEY "Software\CASH ME"
!define MUI_ABORTWARNING
!ifndef BUILD_RESOURCES_DIR
  !error "BUILD_RESOURCES_DIR must be passed on the command line (-DBUILD_RESOURCES_DIR=...)"
!endif
!define APP_64 "${BUILD_RESOURCES_DIR}\art\page-welcome.bmp"   ; بديل رمزي وقت الفحص

Unicode true
Name "CASH ME"
OutFile "nsis-check.exe"
InstallDir "$LOCALAPPDATA\Programs\CASH ME"
RequestExecutionLevel user

!include "MUI2.nsh"

; مقتطف من نسيج electron-builder المطلوب ليعمل السكربت
!define MUI_PAGE_CUSTOMFUNCTION_PRE CashMeCheckPre
Function CashMeCheckPre
FunctionEnd

!include installer-ui.nsh

Section
SectionEnd
