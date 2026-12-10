@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title CAESAR FURNITURE

set "PORT=3000"
set "HOSTNAME=0.0.0.0"
set "NODE_ENV=production"
set "NODE_EXE=%~dp0node.exe"
set "NODE_ARCHIVE=%~dp0node.tar"
set "APP_DIR=%~dp0app"
set "APP_ARCHIVE=%~dp0app.tar"

echo ============================================
echo  CAESAR FURNITURE - offline launch
echo ============================================
echo.

if not exist "%NODE_EXE%" (
  if not exist "%NODE_ARCHIVE%" (
    echo [ERROR] node.exe and node.tar are missing.
    echo Extract ALL files from caesar-furniture.zip.
    echo.
    pause
    exit /b 1
  )
  where tar >nul 2>nul
  if errorlevel 1 (
    echo [ERROR] Windows tar is not available.
    echo Extract node.exe from node.tar into this folder manually with 7-Zip.
    echo.
    pause
    exit /b 1
  )
  echo [1/4] Extracting portable Node.js...
  rem Use a relative archive path: Windows tar cannot chdir to some Cyrillic folder names.
  tar -xf node.tar
  if errorlevel 1 goto :extracterror
)

if not exist "%NODE_EXE%" (
  echo [ERROR] node.exe is still missing after extraction.
  echo Windows Defender may have blocked it.
  echo Extract node.exe from node.tar manually with 7-Zip and allow it to run.
  echo.
  pause
  exit /b 1
)

if exist "%APP_ARCHIVE%" (
  where tar >nul 2>nul
  if errorlevel 1 (
    echo [ERROR] Windows tar is not available.
    echo Extract app.tar into the "app" folder manually with 7-Zip.
    echo.
    pause
    exit /b 1
  )
  if not exist "%APP_DIR%" mkdir "%APP_DIR%"
  echo [2/4] Extracting or updating the application...
  call :extract_app
  if errorlevel 1 goto :extracterror
) else (
  if not exist "%APP_DIR%\server.js" (
    echo [ERROR] app.tar and app\server.js are missing.
    echo Extract ALL files from caesar-furniture.zip.
    echo.
    pause
    exit /b 1
  )
)

if not exist "%APP_DIR%\server.js" (
  echo [ERROR] app\server.js is still missing after extraction.
  echo Extract app.tar into the "app" folder manually with 7-Zip.
  echo.
  pause
  exit /b 1
)

echo [3/4] Checking portable Node.js...
"%NODE_EXE%" --version
if errorlevel 1 (
  echo [ERROR] node.exe cannot start.
  echo Windows Defender may have blocked the file.
  echo Extract node.exe from node.tar manually with 7-Zip and allow it to run.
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

echo [4/4] Starting the production server...
echo The browser will open automatically in a few seconds.
echo Keep this window open while using the site.
echo.
echo Phone access on the same Wi-Fi:
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /C:"IPv4"') do (
  for /f "tokens=1 delims= " %%b in ("%%a") do echo   http://%%b:%PORT%
)
echo Open one of these addresses on your phone.
echo If it does not connect, allow Node.js through Windows Firewall for Private networks.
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
pause
exit /b %EXIT_CODE%

:extract_app
rem Extract from inside app using an ASCII relative path. This avoids Windows tar
rem failing with "could not chdir" when the parent folder has a Cyrillic name.
pushd "%APP_DIR%" || exit /b 1
tar -xf ..\app.tar
set "APP_TAR_EXIT=%ERRORLEVEL%"
popd
exit /b %APP_TAR_EXIT%

:extracterror
echo.
echo [ERROR] Extraction failed.
echo Close programs using this folder and run START.bat again.
echo If the problem remains, extract node.tar and app.tar manually.
echo.
pause
exit /b 1
