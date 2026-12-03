; فحص سريع: يُصرّف installer-custom.nsi بنفس تعريفات electron-builder.
!define BUILD_RESOURCES_DIR_MUST_BE_PASSED
!ifndef BUILD_RESOURCES_DIR
  !error "pass -DBUILD_RESOURCES_DIR=<abs desktop/build>"
!endif
!define VERSION "9.9.9"
!define PRODUCT_NAME "CASH ME"
!define APP_EXECUTABLE_FILENAME "CASH ME.exe"
!define APP_64 "${BUILD_RESOURCES_DIR}\art\page-welcome.bmp"
!define INSTALLER_OUT_FILE "${BUILD_RESOURCES_DIR}\nsis-check-uninstaller.exe"
!define UNINSTALLER_OUT_FILE "${BUILD_RESOURCES_DIR}\nsis-check-uninstaller.exe"

Unicode true
Name "CASH ME"
OutFile "nsis-check.exe"
InstallDir "$LOCALAPPDATA\Programs\CASH ME"
RequestExecutionLevel user

!include "installer-custom.nsi"
