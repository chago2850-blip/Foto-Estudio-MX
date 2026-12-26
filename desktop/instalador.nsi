; SPDX-License-Identifier: GPL-3.0-or-later
; Copyright (C) 2026 autores de Foto Estudio MX
; Instalador para Windows, por usuario y sin permisos de administrador
; makensis -DVER=0.8.0 -DAPP=carpeta -DOUT=instalador.exe desktop/instalador.nsi
Unicode true
!include MUI2.nsh
!include x64.nsh
!include WinVer.nsh
!include FileFunc.nsh
!define N "Foto Estudio MX"
!define EXE "Foto Estudio MX.exe"
!define UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\FotoEstudioMX"
Name "${N}"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\${N}"
SetCompressor /SOLID lzma
BrandingText "${N} ${VER}"
VIProductVersion "${VER}.0"
VIAddVersionKey /LANG=0 ProductName "${N}"
VIAddVersionKey /LANG=0 FileDescription "Instalador de ${N}"
VIAddVersionKey /LANG=0 FileVersion "${VER}"
VIAddVersionKey /LANG=0 ProductVersion "${VER}"
VIAddVersionKey /LANG=0 LegalCopyright "GPL v3.0 o superior"
!define MUI_ICON "icono.ico"
!define MUI_UNICON "icono.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEFINISHPAGE_BITMAP "lateral.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "lateral.bmp"
!define MUI_WELCOMEPAGE_TEXT "Se instalará ${N} ${VER} solo para tu usuario.$\r$\n$\r$\nTus fotos se quedan en tu computadora: la app no las sube a internet.$\r$\n$\r$\nPulsa Siguiente para continuar."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"

; Si la app está abierta, su archivo no se puede abrir para escribir
!macro Cerrada
  ${Do}
    ${IfNot} ${FileExists} "$INSTDIR\${EXE}"
      ${ExitDo}
    ${EndIf}
    ClearErrors
    FileOpen $0 "$INSTDIR\${EXE}" a
    ${IfNot} ${Errors}
      FileClose $0
      ${ExitDo}
    ${EndIf}
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Cierra ${N} y pulsa Reintentar." /SD IDCANCEL IDRETRY +2
    Abort
  ${Loop}
!macroend

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "${N} necesita Windows de 64 bits." /SD IDOK
    Abort
  ${EndIf}
  ${IfNot} ${AtLeastWin10}
    MessageBox MB_ICONSTOP "${N} necesita Windows 10 o posterior." /SD IDOK
    Abort
  ${EndIf}
  ; Carpeta fija, para que al desinstalar solo se borre lo que puso el instalador
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\${N}"
FunctionEnd

Section "${N}" S1
  SectionIn RO
  !insertmacro Cerrada
  RMDir /r "$INSTDIR"
  SetOutPath "$INSTDIR"
  File /r "${APP}/*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortcut "$SMPROGRAMS\${N}.lnk" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${UN}" DisplayName "${N}"
  WriteRegStr HKCU "${UN}" DisplayVersion "${VER}"
  WriteRegStr HKCU "${UN}" Publisher "${N}"
  WriteRegStr HKCU "${UN}" DisplayIcon "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${UN}" InstallLocation "$INSTDIR"
  WriteRegStr HKCU "${UN}" UninstallString '"$INSTDIR\Desinstalar.exe"'
  WriteRegStr HKCU "${UN}" QuietUninstallString '"$INSTDIR\Desinstalar.exe" /S'
  WriteRegDWORD HKCU "${UN}" NoModify 1
  WriteRegDWORD HKCU "${UN}" NoRepair 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${UN}" EstimatedSize "$0"
  ; Aparece en «Abrir con» sin cambiar el programa predeterminado
  WriteRegStr HKCU "Software\Classes\Applications\${EXE}" FriendlyAppName "${N}"
  WriteRegStr HKCU "Software\Classes\Applications\${EXE}\shell\open\command" "" '"$INSTDIR\${EXE}" "%1"'
  !macro Tipo E
    WriteRegStr HKCU "Software\Classes\Applications\${EXE}\SupportedTypes" ".${E}" ""
  !macroend
  !insertmacro Tipo jpg
  !insertmacro Tipo jpeg
  !insertmacro Tipo png
  !insertmacro Tipo tif
  !insertmacro Tipo tiff
  !insertmacro Tipo arw
  !insertmacro Tipo cr2
  !insertmacro Tipo cr3
  !insertmacro Tipo nef
  !insertmacro Tipo dng
  !insertmacro Tipo raf
  !insertmacro Tipo orf
  !insertmacro Tipo rw2
SectionEnd

Section "Acceso directo en el escritorio" S2
  CreateShortcut "$DESKTOP\${N}.lnk" "$INSTDIR\${EXE}"
SectionEnd

Section "Uninstall"
  !insertmacro Cerrada
  Delete "$SMPROGRAMS\${N}.lnk"
  Delete "$DESKTOP\${N}.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UN}"
  DeleteRegKey HKCU "Software\Classes\Applications\${EXE}"
SectionEnd

Function un.onInit
  ; Solo borra la carpeta fija del instalador
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\${N}"
FunctionEnd
