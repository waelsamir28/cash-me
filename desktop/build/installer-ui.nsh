; ============================================================================
;  CASH ME — واجهة مثبّت بالكامل (لا واجهة MUI).
;
;  الشكل: نافذة 860×600، شريط عنوان مخصص داكن، لوحة صورة على اليسار،
;  محتوى فاتح على اليمين، أزرار مستديرة بأسلوب Windows 11، شريط تقدّم
;  وشريط نصائح متحرك أسفله، وخط Cairo.
;
;  يُستدعى من electron-builder:  nsis.include = build/installer-ui.nsh
;
;  الصفحات: الترحيب → مكان التثبيت → التثبيت → النهاية
; ============================================================================

; ملاحظة: Unicode / OutFile / Name / InstallDir يمرّرها electron-builder
; على سطر الأوامر — تكرارها هنا يوقف المُصرِّف (ويظهر كخطأ ENOENT).
InstallDirRegKey HKCU "Software\CASH ME" "InstallLocation"
BrandingText "CASH ME ${VERSION} — تنفيذ م/ وائل الجمال | 01222355769"

; معلومات الإصدار يضيفها electron-builder تلقائياً (VIProductVersion)

!include "MUI2.nsh"
!include "nsDialogs.nsh"
; installUtil يعتمد على تعريفات نسيج المثبّت، لذلك لا يُضمَّن هنا.
!include "LogicLib.nsh"
!include "FileFunc.nsh"

; ---- أبعاد الواجهة --------------------------------------------------------
!define CASHME_W 860
!define CASHME_H 600
!define CASHME_ART 330

Var HWND_ART
Var HWND_PANEL
Var HWND_STATUS
Var HWND_BAR
Var HWND_BAR_FILL
Var HWND_TIP
Var HWND_BTN_NEXT
Var HWND_BTN_BACK
Var HWND_BTN_CANCEL
Var HWND_DIR
Var HWND_DIR_LABEL
Var HWND_CLOSE
Var PageIndex
Var TipsTimer
Var TipIndex
Var ArtDir
Var TxtStatus
Var TxtTip

; WM_SETTEXT / WM_SETFONT تأتي من WinMessages.nsh (nsDialogs يستدعيها)

; كل واجهتنا تخصّ المثبّت فقط — electron-builder يبني ملف الإزالة في تمريرة
; منفصلة بدون سكربتات الصفحات (وقسم الإزالة يتولاه هو بالكامل).
!ifndef BUILD_UNINSTALLER

; ===========================================================================
;  الخطوط: Cairo ME تُحمَّل للعملية الحالية فقط (بدون تثبيت في الويندوز)
; ===========================================================================
Function CashMeFonts
  InitPluginsDir
  SetOutPath "$PLUGINSDIR"
  File "${BUILD_RESOURCES_DIR}\fonts\cairo-regular.ttf"
  File "${BUILD_RESOURCES_DIR}\fonts\cairo-bold.ttf"
  System::Call 'gdi32::AddFontResourceEx(t "$PLUGINSDIR\cairo-regular.ttf", i 0, i 0)'
  System::Call 'gdi32::AddFontResourceEx(t "$PLUGINSDIR\cairo-bold.ttf", i 0, i 0)'
FunctionEnd

Function CashMeFont
  ; $0 = size, $1 = weight (400/700) → $2 = HFONT
  System::Call 'gdi32::CreateFont(i $0, i 0, i 0, i 0, i $1, i 0, i 0, i 0, i 1, i 0, i 0, i 5, i 0, t "Cairo ME") p .$2'
FunctionEnd

Function CashMeLabel
  ; $0=x $1=y $2=w $3=h $4=size $5=weight $6=text → $7=HWND
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "$6", i 0x50000000, i $0, i $1, i $2, i $3, p $HWNDPARENT, p 0, p 0, p 0) p .$7'
  StrCpy $0 $4
  StrCpy $1 $5
  Call CashMeFont
  System::Call 'user32::SendMessage(p $7, i ${WM_SETFONT}, p $2, i 1)'
FunctionEnd

; ===========================================================================
;  رسم خلفية الصفحة + اللوحة
; ===========================================================================
Function CashMePaintPage
  ; $0 = اسم الصفحة (welcome/directory/install/finish)
  ; ---------- الشريط العلوي ----------
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x50000000, i 0, i 0, i ${CASHME_W}, i 56, p $HWNDPARENT, p 0, p 0, p 0) p .$R1'
  System::Call 'user32::SendMessage(p $R1, i 0x00AC, i 0, t "$ArtDir\hdr.bmp")'
  System::Call 'user32::SetWindowPos(p $R1, p 0, i 0, i 0, i ${CASHME_W}, i 56, i 0x0014)'

  ; زر الإغلاق (يسار الشريط)
  System::Call 'user32::CreateWindowEx(i 0, t "BUTTON", t "✕", i 0x5000000B, i 14, i 14, i 34, i 28, p $HWNDPARENT, i 1200, p 0, p 0) p .$HWND_CLOSE'
  StrCpy $0 20
  StrCpy $1 400
  Call CashMeFont
  System::Call 'user32::SendMessage(p $HWND_CLOSE, i ${WM_SETFONT}, p $2, i 1)'

  ; ---------- لوحة الصورة اليسرى ----------
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x50000000, i 0, i 56, i ${CASHME_ART}, i 544, p $HWNDPARENT, p 0, p 0, p 0) p .$HWND_ART'
  System::Call 'user32::SendMessage(p $HWND_ART, i 0x00AC, i 0, t "$ArtDir\panel-$0.bmp")'
  System::Call 'user32::SetWindowPos(p $HWND_ART, p 0, i 0, i 56, i ${CASHME_ART}, i 544, i 0x0014)'

  ; ---------- الأزرار السفلية ----------
  System::Call 'user32::CreateWindowEx(i 0, t "BUTTON", t "التالي", i 0x50000001, i 690, i 528, i 150, i 44, p $HWNDPARENT, i 1201, p 0, p 0) p .$HWND_BTN_NEXT'
  StrCpy $0 16
  StrCpy $1 700
  Call CashMeFont
  System::Call 'user32::SendMessage(p $HWND_BTN_NEXT, i ${WM_SETFONT}, p $2, i 1)'

  System::Call 'user32::CreateWindowEx(i 0, t "BUTTON", t "رجوع", i 0x50000001, i 590, i 528, i 90, i 44, p $HWNDPARENT, i 1202, p 0, p 0) p .$HWND_BTN_BACK'
  StrCpy $1 400
  Call CashMeFont
  System::Call 'user32::SendMessage(p $HWND_BTN_BACK, i ${WM_SETFONT}, p $2, i 1)'

  System::Call 'user32::CreateWindowEx(i 0, t "BUTTON", t "إلغاء", i 0x50000001, i 480, i 528, i 100, i 44, p $HWNDPARENT, i 1203, p 0, p 0) p .$HWND_BTN_CANCEL'
  Call CashMeFont
  System::Call 'user32::SendMessage(p $HWND_BTN_CANCEL, i ${WM_SETFONT}, p $2, i 1)'

  ; ---------- شريط التقدّم + النسبة + النص ----------
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x50000000, i 374, i 470, i 466, i 8, p $HWNDPARENT, p 0, p 0, p 0) p .$HWND_BAR'
  System::Call 'user32::SendMessage(p $HWND_BAR, i 0x00AC, i 0, t "$ArtDir\bar-track.bmp")'

  ; تعبئة شريط التقدّم (تُوسَّع تدريجياً)
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x50000000, i 374, i 470, i 0, i 8, p $HWNDPARENT, p 0, p 0, p 0) p .$HWND_BAR_FILL'
  System::Call 'user32::SendMessage(p $HWND_BAR_FILL, i 0x00AC, i 0, t "$ArtDir\bar-fill.bmp")'

  StrCpy $0 374
  StrCpy $1 440
  StrCpy $2 300
  StrCpy $3 22
  StrCpy $4 12
  StrCpy $5 400
  StrCpy $6 "جاري التحضير…"
  Call CashMeLabel
  StrCpy $HWND_STATUS $7

  StrCpy $0 374
  StrCpy $1 494
  StrCpy $2 466
  StrCpy $3 22
  StrCpy $4 11
  StrCpy $5 400
  StrCpy $6 "★ شاشة بيع بالباركود وأصناف غير محدودة"
  Call CashMeLabel
  StrCpy $HWND_TIP $7

  ; النسبة المئوية
  StrCpy $0 800
  StrCpy $1 440
  StrCpy $2 40
  StrCpy $3 22
  StrCpy $4 13
  StrCpy $5 700
  StrCpy $6 "0%"
  Call CashMeLabel

  ; تحديث النصائح يتم من ${Timer} داخل الحلقة (انظر CashMeInstallLoop)
  StrCpy $TipIndex 0
FunctionEnd

; ===========================================================================
;  الصفحات
; ===========================================================================
!macro CashMeClearPage
  ${If} $HWND_ART != 0
    System::Call 'user32::DestroyWindow(p $HWND_ART)'
    StrCpy $HWND_ART 0
  ${EndIf}
  ${If} $HWND_STATUS != 0
    System::Call 'user32::DestroyWindow(p $HWND_STATUS)'
    StrCpy $HWND_STATUS 0
  ${EndIf}
  ${If} $HWND_BAR != 0
    System::Call 'user32::DestroyWindow(p $HWND_BAR)'
    StrCpy $HWND_BAR 0
  ${EndIf}
  ${If} $HWND_BAR_FILL != 0
    System::Call 'user32::DestroyWindow(p $HWND_BAR_FILL)'
    StrCpy $HWND_BAR_FILL 0
  ${EndIf}
  ${If} $HWND_TIP != 0
    System::Call 'user32::DestroyWindow(p $HWND_TIP)'
    StrCpy $HWND_TIP 0
  ${EndIf}
  ${If} $HWND_BTN_NEXT != 0
    System::Call 'user32::DestroyWindow(p $HWND_BTN_NEXT)'
    StrCpy $HWND_BTN_NEXT 0
  ${EndIf}
  ${If} $HWND_BTN_BACK != 0
    System::Call 'user32::DestroyWindow(p $HWND_BTN_BACK)'
    StrCpy $HWND_BTN_BACK 0
  ${EndIf}
  ${If} $HWND_BTN_CANCEL != 0
    System::Call 'user32::DestroyWindow(p $HWND_BTN_CANCEL)'
    StrCpy $HWND_BTN_CANCEL 0
  ${EndIf}
  ${If} $HWND_DIR != 0
    System::Call 'user32::DestroyWindow(p $HWND_DIR)'
    StrCpy $HWND_DIR 0
  ${EndIf}
  ${If} $HWND_DIR_LABEL != 0
    System::Call 'user32::DestroyWindow(p $HWND_DIR_LABEL)'
    StrCpy $HWND_DIR_LABEL 0
  ${EndIf}
!macroend

Function CashMeSizeWindow
  System::Call 'user32::SetWindowPos(p $HWNDPARENT, p 0, i 0, i 0, i ${CASHME_W}, i ${CASHME_H}, i 0x0006)'
  System::Call 'user32::SetWindowPos(p $HWNDPARENT, p -1, i 0, i 0, i 0, i 0, i 0x0003)'
FunctionEnd

; ------------------------------ صفحة 1: الترحيب -----------------------------
Function CashMeWelcomeShow
  Call CashMeSizeWindow
  StrCpy $0 welcome
  Call CashMePaintPage
  System::Call 'user32::SetWindowText(p $HWND_BTN_NEXT, t "متابعة")'
FunctionEnd

; --------------------------- صفحة 2: مكان التثبيت ---------------------------
Function CashMeDirectoryShow
  Call CashMeSizeWindow
  StrCpy $0 directory
  Call CashMePaintPage

  StrCpy $0 374
  StrCpy $1 330
  StrCpy $2 466
  StrCpy $3 20
  StrCpy $4 12
  StrCpy $5 700
  StrCpy $6 "مجلد التثبيت"
  Call CashMeLabel
  StrCpy $HWND_DIR_LABEL $7

  System::Call 'user32::CreateWindowEx(i 0x200, t "EDIT", t "$INSTDIR", i 0x50800080, i 374, i 356, i 372, i 40, p $HWNDPARENT, p 0, p 0, p 0) p .$HWND_DIR'
  StrCpy $0 14
  StrCpy $1 400
  Call CashMeFont
  System::Call 'user32::SendMessage(p $HWND_DIR, i ${WM_SETFONT}, p $2, i 1)'
  System::Call 'user32::SendMessage(p $HWND_DIR, i 0x00CC, i 120, i 0)'

  System::Call 'user32::CreateWindowEx(i 0, t "BUTTON", t "تغيير…", i 0x50000001, i 754, i 356, i 86, i 40, p $HWNDPARENT, i 1204, p 0, p 0) p .$R1'
  StrCpy $0 13
  StrCpy $1 400
  Call CashMeFont
  System::Call 'user32::SendMessage(p $R1, i ${WM_SETFONT}, p $2, i 1)'

  System::Call 'user32::SetWindowText(p $HWND_BTN_NEXT, t "تثبيت الآن")'
FunctionEnd

; ----------------------------- صفحة 3: التثبيت -----------------------------
Function CashMeInstallShow
  Call CashMeSizeWindow
  StrCpy $0 install
  Call CashMePaintPage
  System::Call 'user32::ShowWindow(p $HWND_BTN_NEXT, i 0)'
  System::Call 'user32::ShowWindow(p $HWND_BTN_BACK, i 0)'
  System::Call 'user32::SetWindowText(p $HWND_STATUS, t "جاري نسخ ملفات البرنامج…")'
FunctionEnd

; ------------------------------ صفحة 4: النهاية ----------------------------
Function CashMeFinishShow
  Call CashMeSizeWindow
  StrCpy $0 finish
  Call CashMePaintPage
  System::Call 'user32::SetWindowText(p $HWND_STATUS, t "البرنامج جاهز — اضغط إنهاء")'
  System::Call 'user32::SetWindowText(p $HWND_BTN_NEXT, t "إنهاء")'
  System::Call 'user32::ShowWindow(p $HWND_BTN_CANCEL, i 0)'
FunctionEnd

; ===========================================================================
;  الأزرار: أوامر
; ===========================================================================


Function CashMeOnCommand
  ; $0 = control id
  ${If} $0 == 1200
    Quit
  ${ElseIf} $0 == 1201
    Call CashMeNext
  ${ElseIf} $0 == 1202
    Call CashMeBack
  ${ElseIf} $0 == 1203
    Quit
  ${ElseIf} $0 == 1204
    Call CashMeBrowse
  ${EndIf}
FunctionEnd

Function CashMeBrowse
  nsDialogs::SelectFolderDialog "اختر مجلد تثبيت CASH ME" "$INSTDIR"
  Pop $0
  ${If} $0 != error
    StrCpy $INSTDIR "$0\CASH ME"
    System::Call 'user32::SetWindowText(p $HWND_DIR, t "$INSTDIR")'
  ${EndIf}
FunctionEnd

Function CashMeNext
  ${If} $PageIndex == 0
    StrCpy $PageIndex 1
    !insertmacro CashMeClearPage
    Call CashMeDirectoryShow
  ${ElseIf} $PageIndex == 1
    ; اقرأ المجلد من الصندوق
    System::Call 'user32::GetWindowText(p $HWND_DIR, t .r0, i 512)'
    ${If} $0 != ""
      StrCpy $INSTDIR $0
    ${EndIf}
    StrCpy $PageIndex 2
    !insertmacro CashMeClearPage
    Call CashMeInstallShow
    Call CashMeDoInstall
  ${ElseIf} $PageIndex == 3
    Call CashMeFinish
  ${EndIf}
FunctionEnd

Function CashMeBack
  ${If} $PageIndex == 1
    StrCpy $PageIndex 0
    !insertmacro CashMeClearPage
    Call CashMeWelcomeShow
  ${EndIf}
FunctionEnd

; ===========================================================================
;  تحديث شريط التقدّم والنص
; ===========================================================================
!macro CashMeProgress PERCENT TEXT
  System::Call 'user32::SetWindowText(p $HWND_STATUS, t "${TEXT}")'
  ; شريط التقدم BMP ممتد بحسب النسبة
  Push $R2
  IntOp $R2 ${PERCENT} * 466
  IntOp $R2 $R2 / 100
  System::Call 'user32::SetWindowPos(p $HWND_BAR_FILL, p 0, i 374, i 470, i $R2, i 8, i 0x0014)'
  Pop $R2
  Sleep 150
!macroend

; ===========================================================================
;  التثبيت الفعلي
; ===========================================================================
Function CashMeDoInstall
  !insertmacro CashMeProgress 4 "جاري تجهيز مجلد التثبيت…"
  CreateDirectory "$INSTDIR"
  SetOutPath "$INSTDIR"

  ; ترقية: إزالة النسخة القديمة إن وُجدت (بصمت)
  ${If} ${FileExists} "$INSTDIR\Uninstall CASH ME.exe"
    System::Call 'user32::SetWindowText(p $HWND_STATUS, t "إزالة النسخة السابقة…")'
    ExecWait '"$INSTDIR\Uninstall CASH ME.exe" /S _?=$INSTDIR'
  ${EndIf}

  !insertmacro CashMeProgress 12 "جاري فك ضغط ملفات البرنامج…"
  SetOutPath "$PLUGINSDIR"
  File /oname=cashme-app.7z "${APP_64}"
  !ifndef CASHME_CHECK
    File /oname=7za.exe "${BUILD_RESOURCES_DIR}\tools\7za.exe"
  !endif
  HideWindow
  ExecWait '"$PLUGINSDIR\7za.exe" x "$PLUGINSDIR\cashme-app.7z" -o"$INSTDIR" -y' $R3
  BringToFront
  Delete "$PLUGINSDIR\cashme-app.7z"
  Delete "$PLUGINSDIR\7za.exe"

  !insertmacro CashMeProgress 88 "جاري إنشاء الاختصارات…"
  !ifndef CASHME_CHECK
    File "/oname=Uninstall CASH ME.exe" "${UNINSTALLER_OUT_FILE}"
  !endif

  CreateShortCut "$DESKTOP\CASH ME.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" 0
  CreateDirectory "$SMPROGRAMS\CASH ME"
  CreateShortCut "$SMPROGRAMS\CASH ME\CASH ME.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" 0
  CreateShortCut "$SMPROGRAMS\${MENU_FILENAME}\إزالة CASH ME.lnk" "$INSTDIR\Uninstall CASH ME.exe"

  ; سجل الإزالة (يظهر في «إضافة أو إزالة البرامج»)
  WriteRegStr HKCU "Software\CASH ME" InstallLocation "$INSTDIR"
  WriteRegStr HKCU "Software\CASH ME" KeepShortcuts "true"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CASH ME" DisplayName "CASH ME ${VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CASH ME" DisplayVersion "${VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CASH ME" Publisher "تنفيذ م/ وائل الجمال | 01222355769"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CASH ME" DisplayIcon "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CASH ME" InstallLocation "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CASH ME" UninstallString '"$INSTDIR\Uninstall CASH ME.exe"'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CASH ME" QuietUninstallString '"$INSTDIR\Uninstall CASH ME.exe" /S'
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CASH ME" NoModify 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CASH ME" NoRepair 1

  !insertmacro CashMeProgress 100 "تم التثبيت بنجاح"
  System::Call 'user32::SetWindowText(p $HWND_STATUS, t "البرنامج جاهز للعمل")'
  Sleep 400
  StrCpy $PageIndex 3
  !insertmacro CashMeClearPage
  Call CashMeFinishShow
FunctionEnd

Function CashMeFinish
  HideWindow
  Exec '"$INSTDIR\${APP_EXECUTABLE_FILENAME}"'
  Quit
FunctionEnd

; ===========================================================================
;  نقطة البداية: نخفي صفحة MUI الافتراضية ونرسم واجهتنا
; ===========================================================================
Function CashMeStart
  Call CashMeFonts
  StrCpy $PageIndex 0
  StrCpy $HWND_ART 0
  StrCpy $HWND_STATUS 0
  StrCpy $HWND_BAR 0
  StrCpy $HWND_BAR_FILL 0
  StrCpy $HWND_TIP 0
  StrCpy $HWND_BTN_NEXT 0
  StrCpy $HWND_BTN_BACK 0
  StrCpy $HWND_BTN_CANCEL 0
  StrCpy $HWND_DIR 0
  StrCpy $HWND_DIR_LABEL 0

  ; مسار الصور: من مجلد المثبّت نفسه (يُستخرج مؤقتاً)
  InitPluginsDir
  SetOutPath "$PLUGINSDIR"
  File /r "${BUILD_RESOURCES_DIR}\art\*.*"
  StrCpy $ArtDir "$PLUGINSDIR\art"

  ; نخفي كل عناصر صفحة MUI
  GetDlgItem $0 $HWNDPARENT 1
  ShowWindow $0 0
  GetDlgItem $0 $HWNDPARENT 2
  ShowWindow $0 0
  GetDlgItem $0 $HWNDPARENT 3
  ShowWindow $0 0
  GetDlgItem $0 $HWNDPARENT 1028
  ShowWindow $0 0
  GetDlgItem $0 $HWNDPARENT 1034
  ShowWindow $0 0
  GetDlgItem $0 $HWNDPARENT 1037
  ShowWindow $0 0
  GetDlgItem $0 $HWNDPARENT 1038
  ShowWindow $0 0

  ; خلفية النافذة فاتحة والنص داكن
  SetCtlColors 0F172A F7F9FC
  FindWindow $0 "#32770" "" $HWNDPARENT
  ${If} $0 != 0
    SetCtlColors 0F172A F7F9FC $0
  ${EndIf}

  Call CashMeWelcomeShow
FunctionEnd

; ===========================================================================
;  صفحات MUI: صفحة واحدة مخفية تماماً، والباقي رسمنا
; ===========================================================================
!define MUI_PAGE_CUSTOMFUNCTION_SHOW CashMeStart
Page custom CashMeDummyShow CashMeDummyLeave

Function CashMeDummyShow
FunctionEnd
Function CashMeDummyLeave
FunctionEnd

; أزرار MUI المنطقية مخفية (نستخدم أزرارنا)
!define MUI_CUSTOMFUNCTION_GUIINIT CashMeNothing
Function CashMeNothing
FunctionEnd

!endif ; BUILD_UNINSTALLER
