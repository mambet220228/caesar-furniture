@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title CAESAR FURNITURE

set "PORT=3000"
set "HOSTNAME=0.0.0.0"
set "NODE_ENV=production"
set "NODE_EXE=%~dp0offline-runtime\node\node.exe"
set "APP_DIR=%~dp0caesar-offline"

if not exist "%NODE_EXE%" (
  echo Offline Node.js runtime is missing.
  echo Re-extract the complete caesar-furniture.zip archive.
  pause
  exit /b 1
)

if not exist "%APP_DIR%\server.js" (
  echo Offline application files are missing.
  echo Re-extract the complete caesar-furniture.zip archive.
  pause
  exit /b 1
)

echo Starting CAESAR FURNITURE...
echo The browser will open automatically in a few seconds.
echo Keep this window open while using the site.
echo.
start "" /b cmd /c "timeout /t 5 /nobreak >nul & start http://localhost:%PORT%"
cd /d "%APP_DIR%"
"%NODE_EXE%" server.js
goto :end

:end
if errorlevel 1 pause
endlocal
