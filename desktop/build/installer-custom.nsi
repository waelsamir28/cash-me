; ============================================================================
;  CASH ME — مثبّت عادي (تصميم فاتح، شاشات أكبر 1100×750)
;  لا MUI إطلاقاً
;  يُستخدم عبر electron-builder:   nsis.script = build/installer-custom.nsi
;  electron-builder يمرّر: APP_64, BUILD_RESOURCES_DIR, APP_EXECUTABLE_FILENAME,
;  PRODUCT_NAME, VERSION، و -X OutFile / -X Unicode على سطر الأوامر.
;
;  شاشة واحدة تدير أربع حالات: ترحيب → مكان التثبيت → التثبيت → النهاية
; ============================================================================

; ملاحظة: electron-builder يضمّن هذا الملف أكثر من مرة في نفس التصريف،
; لذا نحمي التعريفات والأقسام بعلامة.
!ifndef CASHME_CUSTOM_NSI
!define CASHME_CUSTOM_NSI

Icon "${BUILD_RESOURCES_DIR}\\icon.ico"
UninstallIcon "${BUILD_RESOURCES_DIR}\\icon.ico"

!include "LogicLib.nsh"
!include "nsDialogs.nsh"
!include "FileFunc.nsh"

; ---------- يمكن تغيير هذه القيم بسهولة ----------
!define CASHME_W 1100
!define CASHME_H 750
!define CASHME_ART 380
!define CASHME_HDR 64
!define CASHME_BARW 528
!define CASHME_SIGN "تنفيذ م/ وائل الجمال | 01222355769"

; ألوان التصميم الفاتح (الأمر الأهم للظهور السليم)
!define CASHME_BG      0xF5F5F5   ; خلفية النافذة
!define CASHME_HEADER  0xFFFFFF   ; خلفية الهيدر
!define CASHME_TEXT    0x333333   ; لون النصوص الأساسية
!define CASHME_SUB     0x666666   ; لون النصوص الثانوية
!define CASHME_STATUS  0x1A73E8   ; لون شريط الحالة (أزرق افتراضي)
!define CASHME_EDITBG  0xFFFFFF   ; خلفية حقل النص
!define CASHME_EDITFG  0x333333   ; لون نص الحقل

!define ID_NEXT 1201
!define ID_BACK 1202
!define ID_CANCEL 1203
!define ID_BROWSE 1204
!define ID_FINISH 1205

Var Step            ; 0 ترحيب، 1 مجلد، 2 تثبيت، 3 نهاية
Var ArtDir
Var Bg
Var Hdr
Var Panel
Var LblTitle
Var LblSub
Var LblStatus
Var LabStep
Var BtnNext
Var BtnBack
Var BtnCancel
Var BtnBrowse
Var DirBox
Var BarTrack
Var BarFill
Var FontSize
Var FontWeight
Var FontHandle
Var BmpNext
Var BmpInstall
Var BmpFinish
Var BmpBack
Var BmpCancel
Var BmpBrowse

; دالة مساعدة لتحميل صورة زر وتعيينها عبر BM_SETIMAGE (0x00F7)
Function LoadBtnBmp
  ; $0 = path -> $1 = HBITMAP
  System::Call 'user32::LoadImage(p 0, t "$0", i 0, i 0, i 0, i 0x10) p .$1'
FunctionEnd

; ---------------------------------------------------------------------------
;  الخطوط والألوان
; ---------------------------------------------------------------------------
Function MakeFont
  System::Call 'gdi32::CreateFont(i $FontSize, i 0, i 0, i 0, i $FontWeight, i 0, i 0, i 0, i 1, i 0, i 0, i 5, i 0, t "$0") p .$FontHandle'
FunctionEnd

; $0 = x, $1 = y, $2 = w, $3 = h, $4 = font size, $5 = weight, $6 = text, $7 = font name
; → $8 = hwnd
Function MakeLabel
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "$6", i 0x50000000, i $0, i $1, i $2, i $3, p $HWNDPARENT, p 0, p 0, p 0) p .$8'
  StrCpy $FontSize $4
  StrCpy $FontWeight $5
  StrCpy $0 $7
  Call MakeFont
  System::Call 'user32::SendMessage(p $8, i ${WM_SETFONT}, p $FontHandle, i 1)'
FunctionEnd

Function SetLabelText
  ; $9 = hwnd، $6 = text
  System::Call 'user32::SetWindowText(p $9, t "$6")'
FunctionEnd

; ---------------------------------------------------------------------------
;  إنشاء عناصر الشاشة (مرة واحدة)
; ---------------------------------------------------------------------------
Function CreateUi
  InitPluginsDir
  SetOutPath "$PLUGINSDIR"
  StrCpy $ArtDir "$PLUGINSDIR"

  File /oname=hdr.bmp          "${BUILD_RESOURCES_DIR}\\art\\hdr.bmp"
  File /oname=panel-0.bmp      "${BUILD_RESOURCES_DIR}\\art\\panel-welcome.bmp"
  File /oname=panel-1.bmp      "${BUILD_RESOURCES_DIR}\\art\\panel-directory.bmp"
  File /oname=panel-2.bmp      "${BUILD_RESOURCES_DIR}\\art\\panel-install.bmp"
  File /oname=panel-3.bmp      "${BUILD_RESOURCES_DIR}\\art\\panel-finish.bmp"
  File /oname=content.bmp      "${BUILD_RESOURCES_DIR}\\art\\content.bmp"
  File /oname=bar-track.bmp    "${BUILD_RESOURCES_DIR}\\art\\bar-track.bmp"
  File /oname=bar-fill.bmp     "${BUILD_RESOURCES_DIR}\\art\\bar-fill.bmp"
  File /oname=btn-next.bmp     "${BUILD_RESOURCES_DIR}\\art\\btn-next.bmp"
  File /oname=btn-primary.bmp  "${BUILD_RESOURCES_DIR}\\art\\btn-primary.bmp"
  File /oname=btn-finish.bmp   "${BUILD_RESOURCES_DIR}\\art\\btn-finish.bmp"
  File /oname=btn-back.bmp     "${BUILD_RESOURCES_DIR}\\art\\btn-back.bmp"
  File /oname=btn-secondary.bmp "${BUILD_RESOURCES_DIR}\\art\\btn-secondary.bmp"
  File /oname=btn-browse.bmp   "${BUILD_RESOURCES_DIR}\\art\\btn-browse.bmp"
  File /oname=cairo-regular.ttf "${BUILD_RESOURCES_DIR}\\fonts\\cairo-regular.ttf"
  File /oname=cairo-bold.ttf    "${BUILD_RESOURCES_DIR}\\fonts\\cairo-bold.ttf"
  File /oname=7za.exe          "${BUILD_RESOURCES_DIR}\\tools\\7za.exe"
  System::Call 'gdi32::AddFontResourceEx(t "$PLUGINSDIR\\cairo-regular.ttf", i 0, i 0)'
  System::Call 'gdi32::AddFontResourceEx(t "$PLUGINSDIR\\cairo-bold.ttf", i 0, i 0)'

  ; النافذة بحجم 1100×750 وغير قابلة للتحجيم (ضبط الأسلوب ضروري لظهور الواجهة)
  System::Call 'user32::SetWindowPos(p $HWNDPARENT, p 0, i 0, i 0, i ${CASHME_W}, i ${CASHME_H}, i 0x0002|0x0004)'
  System::Call 'user32::SetWindowLong(p $HWNDPARENT, i -16, i 0x10CF0000)'
  SetCtlColors $HWNDPARENT ${CASHME_BG} ${CASHME_TEXT}

  ; خلفية منطقة المحتوى (أول عنصر ليظهر خلف الباقي)
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x5000000D, i ${CASHME_ART}, i ${CASHME_HDR}, i 680, i 650, p $HWNDPARENT, p 0, p 0, p 0) p .$Bg'
  System::Call 'user32::SendMessage(p $Bg, i ${WM_SETTEXT}, i 0, t "$ArtDir\\content.bmp")'

  ; الشريط العلوي
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x5000000D, i 0, i 0, i ${CASHME_W}, i ${CASHME_HDR}, p $HWNDPARENT, p 0, p 0, p 0) p .$Hdr'
  System::Call 'user32::SendMessage(p $Hdr, i ${WM_SETTEXT}, i 0, t "$ArtDir\\hdr.bmp")'

  ; لوحة الصورة الجانبية
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x5000000D, i 0, i ${CASHME_HDR}, i ${CASHME_ART}, i 650, p $HWNDPARENT, p 0, p 0, p 0) p .$Panel'

  ; العنوان الرئيسي
  StrCpy $0 422
  StrCpy $1 130
  StrCpy $2 640
  StrCpy $3 56
  StrCpy $4 28
  StrCpy $5 700
  StrCpy $6 "مرحباً بك في CASH ME"
  StrCpy $7 "Cairo ME"
  Call MakeLabel
  StrCpy $LblTitle $8
  SetCtlColors $LblTitle ${CASHME_TEXT} ${CASHME_BG}

  ; العنوان الفرعي
  StrCpy $0 422
  StrCpy $1 200
  StrCpy $2 640
  StrCpy $3 150
  StrCpy $4 15
  StrCpy $5 400
  StrCpy $6 ""
  StrCpy $7 "Cairo ME"
  Call MakeLabel
  StrCpy $LblSub $8
  SetCtlColors $LblSub ${CASHME_SUB} ${CASHME_BG}

  ; شريط التقدّم
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x5000000D, i 422, i 560, i ${CASHME_BARW}, i 12, p $HWNDPARENT, p 0, p 0, p 0) p .$BarTrack'
  System::Call 'user32::SendMessage(p $BarTrack, i ${WM_SETTEXT}, i 0, t "$ArtDir\\bar-track.bmp")'
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x5000000D, i 422, i 560, i 0, i 12, p $HWNDPARENT, p 0, p 0, p 0) p .$BarFill'

  StrCpy $0 422
  StrCpy $1 524
  StrCpy $2 640
  StrCpy $3 28
  StrCpy $4 13
  StrCpy $5 400
  StrCpy $6 "جاري التحضير…"
  StrCpy $7 "Cairo ME"
  Call MakeLabel
  StrCpy $LblStatus $8
  SetCtlColors $LblStatus ${CASHME_STATUS} ${CASHME_BG}

  StrCpy $0 422
  StrCpy $1 620
  StrCpy $2 640
  StrCpy $3 24
  StrCpy $4 12
  StrCpy $5 400
  StrCpy $6 "★ شاشة بيع بالباركود وأصناف غير محدودة"
  StrCpy $7 "Cairo ME"
  Call MakeLabel
  StrCpy $LabStep $8
  SetCtlColors $LabStep ${CASHME_SUB} ${CASHME_BG}

  ; تحميل صور الأزرار
  StrCpy $0 "$ArtDir\\btn-next.bmp"
  Call LoadBtnBmp
  StrCpy $BmpNext $1
  StrCpy $0 "$ArtDir\\btn-primary.bmp"
  Call LoadBtnBmp
  StrCpy $BmpInstall $1
  StrCpy $0 "$ArtDir\\btn-finish.bmp"
  Call LoadBtnBmp
  StrCpy $BmpFinish $1
  StrCpy $0 "$ArtDir\\btn-back.bmp"
  Call LoadBtnBmp
  StrCpy $BmpBack $1
  StrCpy $0 "$ArtDir\\btn-secondary.bmp"
  Call LoadBtnBmp
  StrCpy $BmpCancel $1
  StrCpy $0 "$ArtDir\\btn-browse.bmp"
  Call LoadBtnBmp
  StrCpy $BmpBrowse $1

  ; الأزرار (BS_BITMAP = 0x0080 → 0x50010080) — مواقع معدلة لحجم 1100×750
  System::Call 'user32::CreateWindowEx(i 0, t "BUTTON", t "متابعة", i 0x50010080, i 870, i 660, i 160, i 46, p $HWNDPARENT, i ${ID_NEXT}, p 0, p 0) p .$BtnNext'
  SetCtlColors $BtnNext ${CASHME_TEXT} ${CASHME_BG}
  System::Call 'user32::SendMessage(p $BtnNext, i 0x00F7, i 0, p $BmpNext)'

  System::Call 'user32::CreateWindowEx(i 0, t "BUTTON", t "رجوع", i 0x50010080, i 750, i 660, i 100, i 46, p $HWNDPARENT, i ${ID_BACK}, p 0, p 0) p .$BtnBack'
  SetCtlColors $BtnBack ${CASHME_TEXT} ${CASHME_BG}
  System::Call 'user32::SendMessage(p $BtnBack, i 0x00F7, i 0, p $BmpBack)'

  System::Call 'user32::CreateWindowEx(i 0, t "BUTTON", t "إلغاء", i 0x50010080, i 620, i 660, i 110, i 46, p $HWNDPARENT, i ${ID_CANCEL}, p 0, p 0) p .$BtnCancel'
  SetCtlColors $BtnCancel ${CASHME_TEXT} ${CASHME_BG}
  System::Call 'user32::SendMessage(p $BtnCancel, i 0x00F7, i 0, p $BmpCancel)'

  System::Call 'user32::CreateWindowEx(i 0, t "BUTTON", t "تغيير…", i 0x50010080, i 930, i 370, i 110, i 44, p $HWNDPARENT, i ${ID_BROWSE}, p 0, p 0) p .$BtnBrowse'
  SetCtlColors $BtnBrowse ${CASHME_TEXT} ${CASHME_BG}
  System::Call 'user32::SendMessage(p $BtnBrowse, i 0x00F7, i 0, p $BmpBrowse)'

  ; حقل مجلد التثبيت
  System::Call 'user32::CreateWindowEx(i 0, t "EDIT", t "$INSTDIR", i 0x50800080, i 422, i 370, i 490, i 46, p $HWNDPARENT, p 0, p 0, p 0) p .$DirBox'
  StrCpy $FontSize 14
  StrCpy $FontWeight 400
  StrCpy $0 "Cairo ME"
  Call MakeFont
  System::Call 'user32::SendMessage(p $DirBox, i ${WM_SETFONT}, p $FontHandle, i 1)'
  SetCtlColors $DirBox ${CASHME_EDITFG} ${CASHME_EDITBG}

  ; ربط الأزرار بالمعالجات
  ${NSD_OnClick} $BtnNext   OnNext
  ${NSD_OnClick} $BtnBack   OnBack
  ${NSD_OnClick} $BtnCancel OnCancel
  ${NSD_OnClick} $BtnBrowse OnBrowse
FunctionEnd

; ---------------------------------------------------------------------------
;  رسم الحالة الحالية
; ---------------------------------------------------------------------------
Function PaintStep
  System::Call 'user32::SendMessage(p $Panel, i ${WM_SETTEXT}, i 0, t "$ArtDir\\panel-$Step.bmp")'
  System::Call 'user32::SetWindowPos(p $Panel, p 0, i 0, i ${CASHME_HDR}, i ${CASHME_ART}, i 650, i 0x0014)'
  System::Call 'user32::SendMessage(p $Hdr, i ${WM_SETTEXT}, i 0, t "$ArtDir\\hdr.bmp")'

  ${If} $Step == 0
    System::Call 'user32::ShowWindow(p $DirBox, i 0)'
    System::Call 'user32::ShowWindow(p $BtnBrowse, i 0)'
    System::Call 'user32::ShowWindow(p $BarTrack, i 0)'
    System::Call 'user32::ShowWindow(p $BarFill, i 0)'
    System::Call 'user32::ShowWindow(p $BtnBack, i 0)'
    System::Call 'user32::ShowWindow(p $BtnCancel, i 0)'
    System::Call 'user32::ShowWindow(p $BtnNext, i 1)'
    System::Call 'user32::SendMessage(p $BtnNext, i 0x00F7, i 0, p $BmpNext)'
    System::Call 'user32::SetWindowText(p $BtnNext, t "متابعة")'
    System::Call 'user32::SetWindowText(p $LblTitle, t "مرحباً بك في CASH ME")'
    System::Call 'user32::SetWindowText(p $LblSub, t "نظام المبيعات ونقاط البيع الأسرع في مصر.$\r$\n$\r$\n• شاشة بيع بالباركود وتقارير أرباح لحظية$\r$\n• فواتير حرارية 80mm و A4 بتصميم باسم متجرك$\r$\n• نسخ احتياطي واستعادة بضغطة واحدة$\r$\n$\r$\nالتثبيت يستغرق أقل من دقيقة، والبرنامج يعمل بدون إنترنت.")'
    System::Call 'user32::SetWindowText(p $LblStatus, t "الإصدار ${VERSION} — جاهز للتثبيت")'
    System::Call 'user32::SetWindowText(p $LabStep, t "${CASHME_SIGN}")'
  ${ElseIf} $Step == 1
    System::Call 'user32::ShowWindow(p $DirBox, i 1)'
    System::Call 'user32::ShowWindow(p $BtnBrowse, i 1)'
    System::Call 'user32::ShowWindow(p $BarTrack, i 0)'
    System::Call 'user32::ShowWindow(p $BarFill, i 0)'
    System::Call 'user32::ShowWindow(p $BtnBack, i 1)'
    System::Call 'user32::ShowWindow(p $BtnCancel, i 1)'
    System::Call 'user32::SendMessage(p $BtnNext, i 0x00F7, i 0, p $BmpInstall)'
    System::Call 'user32::SetWindowText(p $BtnNext, t "تثبيت الآن")'
    System::Call 'user32::SetWindowText(p $LblTitle, t "اختر مكان التثبيت")'
    System::Call 'user32::SetWindowText(p $LblSub, t "يمكنك ترك المجلد الافتراضي أو اختيار مجلد آخر.$\r$\n$\r$\nالمساحة المطلوبة حوالي 120 ميجابايت، ولا يحتاج البرنامج صلاحيات مدير.")'
    System::Call 'user32::SetWindowText(p $LblStatus, t "مجلد التثبيت الحالي")'
    System::Call 'user32::SetWindowText(p $LabStep, t "الخطوة 2 من 3")'
  ${ElseIf} $Step == 2
    System::Call 'user32::ShowWindow(p $DirBox, i 0)'
    System::Call 'user32::ShowWindow(p $BtnBrowse, i 0)'
    System::Call 'user32::ShowWindow(p $BarTrack, i 1)'
    System::Call 'user32::ShowWindow(p $BarFill, i 1)'
    System::Call 'user32::ShowWindow(p $BtnBack, i 0)'
    System::Call 'user32::ShowWindow(p $BtnCancel, i 0)'
    System::Call 'user32::ShowWindow(p $BtnNext, i 0)'
    System::Call 'user32::SetWindowText(p $LblTitle, t "جاري التثبيت…")'
    System::Call 'user32::SetWindowText(p $LblSub, t "لحظات قليلة ويصبح البرنامج جاهزاً على جهازك.$\r$\n$\r$\nلا تغلق النافذة حتى تنتهي العملية.")'
    System::Call 'user32::SetWindowText(p $LblStatus, t "جاري نسخ ملفات البرنامج…")'
    System::Call 'user32::SetWindowText(p $LabStep, t "الخطوة 3 من 3")'
  ${Else}
    System::Call 'user32::ShowWindow(p $DirBox, i 0)'
    System::Call 'user32::ShowWindow(p $BtnBrowse, i 0)'
    System::Call 'user32::ShowWindow(p $BarTrack, i 1)'
    System::Call 'user32::ShowWindow(p $BarFill, i 1)'
    System::Call 'user32::ShowWindow(p $BtnBack, i 0)'
    System::Call 'user32::ShowWindow(p $BtnCancel, i 0)'
    System::Call 'user32::ShowWindow(p $BtnNext, i 1)'
    System::Call 'user32::SendMessage(p $BtnNext, i 0x00F7, i 0, p $BmpFinish)'
    System::Call 'user32::SetWindowText(p $BtnNext, t "إنهاء")'
    System::Call 'user32::SetWindowText(p $LblTitle, t "تم تثبيت CASH ME بنجاح")'
    System::Call 'user32::SetWindowText(p $LblSub, t "البرنامج جاهز للعمل الآن.$\r$\n$\r$\nاضغط «إنهاء» لتظهر لك جولة سريعة بالصور تشرح أهم الشاشات، ثم يُفتح البرنامج تلقائياً على شاشة إنشاء حساب المالك.")'
    System::Call 'user32::SetWindowText(p $LblStatus, t "البرنامج جاهز — اضغط إنهاء")'
    System::Call 'user32::SetWindowText(p $LabStep, t "${CASHME_SIGN}")'
  ${EndIf}
FunctionEnd

Function SetProgress
  ; $R0 = percent
  System::Call 'user32::SendMessage(p $BarFill, i ${WM_SETTEXT}, i 0, t "$ArtDir\\bar-fill.bmp")'
  IntOp $R1 $R0 * ${CASHME_BARW}
  IntOp $R1 $R1 / 100
  System::Call 'user32::SetWindowPos(p $BarFill, p 0, i 422, i 560, i $R1, i 12, i 0x0014)'
  System::Call 'user32::UpdateWindow(p $HWNDPARENT)'
FunctionEnd

; ---------------------------------------------------------------------------
;  الأزرار
; ---------------------------------------------------------------------------
Function OnBrowse
  ${If} $Step == 1
    nsDialogs::SelectFolderDialog "اختر مجلد التثبيت" "$LOCALAPPDATA\\Programs"
    Pop $R2
    ${If} $R2 != "error"
      StrCpy $INSTDIR "$R2\\CASH ME"
      System::Call 'user32::SetWindowText(p $DirBox, t "$INSTDIR")'
    ${EndIf}
  ${EndIf}
FunctionEnd

Function OnCancel
  MessageBox MB_YESNO|MB_ICONQUESTION "هل تريد إلغاء التثبيت؟" IDNO done
  Quit
  done:
FunctionEnd

Function OnBack
  ${If} $Step == 1
    StrCpy $Step 0
    Call PaintStep
  ${EndIf}
FunctionEnd

Function OnNext
  ${If} $Step == 0
    StrCpy $Step 1
    Call PaintStep
  ${ElseIf} $Step == 1
    StrCpy $Step 2
    Call PaintStep
    Call DoInstall
  ${ElseIf} $Step == 3
    HideWindow
    Exec '"$INSTDIR\\${APP_EXECUTABLE_FILENAME}" --tour'
    Quit
  ${EndIf}
FunctionEnd

; ---------------------------------------------------------------------------
;  التثبيت
; ---------------------------------------------------------------------------
Function DoInstall
  System::Call 'user32::SetWindowText(p $LblStatus, t "جاري فك ضغط ملفات البرنامج…")'
  StrCpy $0 8
  Call SetProgress

  CreateDirectory "$INSTDIR"
  SetOutPath "$PLUGINSDIR"
  File /oname=cashme-app.7z "${APP_64}"

  HideWindow
  ExecWait '"$PLUGINSDIR\\7za.exe" x "$PLUGINSDIR\\cashme-app.7z" -o"$INSTDIR" -y' $R3
  BringToFront
  Delete "$PLUGINSDIR\\cashme-app.7z"
  StrCpy $0 80
  Call SetProgress

  System::Call 'user32::SetWindowText(p $LblStatus, t "إنشاء الاختصارات…")'
  CreateShortCut "$DESKTOP\\CASH ME.lnk" "$INSTDIR\\${APP_EXECUTABLE_FILENAME}" "" "$INSTDIR\\${APP_EXECUTABLE_FILENAME}" 0
  CreateDirectory "$SMPROGRAMS\\CASH ME"
  CreateShortCut "$SMPROGRAMS\\CASH ME\\CASH ME.lnk" "$INSTDIR\\${APP_EXECUTABLE_FILENAME}" "" "$INSTDIR\\${APP_EXECUTABLE_FILENAME}" 0
  WriteUninstaller "$INSTDIR\\Uninstall CASH ME.exe"
  CreateShortCut "$SMPROGRAMS\\CASH ME\\إزالة CASH ME.lnk" "$INSTDIR\\Uninstall CASH ME.exe"

  System::Call 'user32::SetWindowText(p $LblStatus, t "تسجيل البرنامج في النظام…")'
  WriteRegStr HKCU "Software\\CASH ME" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\CASH ME" "DisplayName" "${PRODUCT_NAME} ${VERSION}"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\CASH ME" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\CASH ME" "Publisher" "${CASHME_SIGN}"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\CASH ME" "DisplayIcon" "$INSTDIR\\${APP_EXECUTABLE_FILENAME}"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\CASH ME" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\CASH ME" "UninstallString" '"$INSTDIR\\Uninstall CASH ME.exe"'
  WriteRegDWORD HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\CASH ME" "NoModify" 1
  WriteRegDWORD HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\CASH ME" "NoRepair" 1

  StrCpy $0 100
  Call SetProgress
  Sleep 350
  StrCpy $Step 3
  Call PaintStep
FunctionEnd

; ---------------------------------------------------------------------------
;  الصفحة الوحيدة
; ---------------------------------------------------------------------------
Function ShowMain
  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}
  System::Call 'user32::ShowWindow(p $0, i 0)'

  StrCpy $Step 0
  Call CreateUi
  Call PaintStep
FunctionEnd

Function LeaveMain
FunctionEnd

Page custom ShowMain LeaveMain

; ---------------------------------------------------------------------------
;  الإزالة
; ---------------------------------------------------------------------------
Section "Install"
  ; التثبيت يتم من الواجهة أعلاه
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\\CASH ME.lnk"
  RMDir /r "$SMPROGRAMS\\CASH ME"
  DeleteRegKey HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\CASH ME"
  DeleteRegKey HKCU "Software\\CASH ME"
  RMDir /r "$INSTDIR"
SectionEnd

!endif ; CASHME_CUSTOM_NSI
