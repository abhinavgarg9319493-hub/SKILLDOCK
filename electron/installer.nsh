; Custom NSIS installer script for AI Skill Hub
; This file is included by electron-builder's NSIS target

!macro customHeader
  !system "echo Custom NSIS Header loaded"
!macroend

!macro customInit
  ; Check for existing installation and handle gracefully
!macroend

!macro customInstall
  ; Create additional shortcuts and registry entries if needed
  WriteRegStr HKCU "Software\AI Skill Hub" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\AI Skill Hub" "Version" "${VERSION}"
!macroend

!macro customUnInstall
  ; Clean up registry on uninstall
  DeleteRegKey HKCU "Software\AI Skill Hub"
!macroend
