; ============================================================================
;  فحص سريع لتركيب نصوص المثبّت — يُصرَّف في ~20 ثانية داخل GitHub Actions
;  بدل انتظار بناء كامل (5 دقائق). الهدف: التقاط أخطاء الصياغة في
;  installer-ui.nsh قبل البناء الحقيقي.
;
;  يُشغَّل من .github/workflows/nsis-check.yml مع:
;     -DBUILD_RESOURCES_DIR=<مجلد desktop/build المطلق>
;     -X!addplugindir /x86-unicode <nsis-resources/plugins/x86-unicode>
; ============================================================================

!define CASHME_CHECK                  ; يُفهم داخل installer-ui.nsh لتخطي ضغط الملفات
!define VERSION "9.9.9"
!define PRODUCT_NAME "CASH ME"
!define PRODUCT_FILENAME "CASH ME"
!define APP_FILENAME "CASH ME"
!define APP_PACKAGE_NAME "cash-me"
!define APP_EXECUTABLE_FILENAME "CASH ME.exe"
!define INSTALL_REGISTRY_KEY "Software\CASH ME"
!define UNINSTALL_REGISTRY_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\CASH ME"
!define UNINSTALL_FILENAME "Uninstall CASH ME.exe"
!define UNINSTALL_DISPLAY_NAME "CASH ME 9.9.9"
!define SHORTCUT_NAME "CASH ME"
!define MENU_FILENAME "CASH ME"
!define APP_INSTALLER_STORE_FILE "cash-me-updater\installer.exe"
!define MUI_ICON "${BUILD_RESOURCES_DIR}\icon.ico"
!define MUI_UNICON "${BUILD_RESOURCES_DIR}\icon.ico"
!define MUI_ABORTWARNING

!ifndef BUILD_RESOURCES_DIR
  !error "BUILD_RESOURCES_DIR must be passed on the command line (-DBUILD_RESOURCES_DIR=...)"
!endif

!define COMPRESSION_METHOD "7z"
!define APP_64 "${BUILD_RESOURCES_DIR}\art\page-welcome.bmp"   ; بديل رمزي وقت الفحص
!define UNINSTALLER_OUT_FILE "${BUILD_RESOURCES_DIR}\nsis-check-uninstaller.exe"

Unicode true
Name "CASH ME"
OutFile "nsis-check.exe"
InstallDir "$LOCALAPPDATA\Programs\CASH ME"
RequestExecutionLevel user

!include "MUI2.nsh"
!include "LogicLib.nsh"      ; مطلوب لنسيج electron-builder
!include "x64.nsh"
!include "WinVer.nsh"
!include "installUtil.nsh"      ; copyFile / moveFile / handleUninstallResult
!include "installer.nsh"        ; نسيج electron-builder (installApplicationFiles + الإزالة)
!include "installer-ui.nsh"     ; واجهتنا

Section
SectionEnd
