@echo off
rem Double-click to install or update the Devran plugins whose zip is in this folder for Claude Code.
rem To install only some, run in PowerShell: install.ps1 casework wiki-pages
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" %*
echo.
pause
