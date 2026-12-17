@echo off
title AskBetter
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  AskBetter needs Node.js, which is free. Opening the download page...
  echo  Install it, then double-click AskBetter.bat again.
  echo.
  start "" https://nodejs.org/en/download
  pause
  exit /b 1
)
node setup.js
if errorlevel 1 pause
timeout /t 6 >nul
