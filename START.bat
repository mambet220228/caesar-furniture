@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title CAESAR FURNITURE

set "PORT=3000"
set "HOSTNAME=0.0.0.0"
set "NODE_ENV=production"
set "NODE_EXE=%~dp0offline-runtime\node\node.exe"
set "APP_DIR=%~dp0caesar-offline"

echo ============================================
echo  CAESAR FURNITURE - offline launch
echo ============================================
echo.

if not exist "%NODE_EXE%" (
  echo [ERROR] Offline Node.js runtime is missing.
  echo Re-extract the complete caesar-furniture.zip archive.
  echo Do not move node.exe or delete the offline-runtime folder.
  echo.
  pause
  exit /b 1
)

if not exist "%APP_DIR%\server.js" (
  echo [ERROR] Offline application files are missing.
  echo Re-extract the complete caesar-furniture.zip archive.
  echo.
  pause
  exit /b 1
)

echo [1/3] Checking portable Node.js...
"%NODE_EXE%" --version
if errorlevel 1 (
  echo [ERROR] node.exe cannot start.
  echo Windows Defender may have blocked the file.
  echo Re-extract the archive and allow node.exe to run.
  echo.
  pause
  exit /b 1
)

netstat -ano | findstr /C:":%PORT% " | findstr /C:"LISTENING" >nul
if not errorlevel 1 (
  echo [OK] A server is already running on port %PORT%.
  echo Opening http://127.0.0.1:%PORT% ...
  start "" "http://127.0.0.1:%PORT%"
  echo.
  pause
  exit /b 0
)

echo [2/3] Starting the production server...
echo The browser will open automatically in a few seconds.
echo Keep this window open while using the site.
echo.
start "" /b cmd /c "timeout /t 5 /nobreak >nul & start http://127.0.0.1:%PORT%"
cd /d "%APP_DIR%"
"%NODE_EXE%" server.js
set "EXIT_CODE=%ERRORLEVEL%"

echo.
echo ============================================
echo  Server stopped. Exit code: %EXIT_CODE%
echo ============================================
echo.
echo If the browser showed ERR_CONNECTION_REFUSED:
echo  1. Keep this window open.
echo  2. Wait 5 seconds and refresh the browser.
echo  3. Open http://127.0.0.1:%PORT% manually.
echo.
echo If the window closed immediately, run START.bat again
echo and read the message above.
echo.
pause
exit /b %EXIT_CODE%
