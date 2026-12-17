@echo off
title ASKmessy debug
cd /d "%~dp0"
echo Node version:
node -v
echo.
echo Starting ASKmessy. Keep this window open. Messages appear below.
echo.
node server.js --app
echo.
echo ASKmessy stopped (exit code %errorlevel%).
pause
