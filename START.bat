@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title CAESAR FURNITURE

set "NODE_DIR=%~dp0node"
set "PATH=%NODE_DIR%;%PATH%"

where node >nul 2>nul
if errorlevel 1 (
  if exist "%NODE_DIR%\node.exe" goto :nodeok

  echo Node.js is not installed.
  echo Downloading a portable version into the project folder...
  echo No administrator rights are required.
  echo.
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install-portable-node.ps1"
  if errorlevel 1 goto :nodeerror
)

:nodeok
where node >nul 2>nul
if errorlevel 1 goto :nodeerror

where npm >nul 2>nul
if errorlevel 1 goto :npmerror

if not exist "node_modules\" (
  echo [1/2] Installing dependencies...
  call npm install
  if errorlevel 1 goto :error
) else (
  echo [1/2] Dependencies already installed.
)

echo [2/2] Starting CAESAR FURNITURE...
echo The browser will open automatically in a few seconds.
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 5; Start-Process 'http://localhost:3000'"
call npm run dev -- --hostname 0.0.0.0 --port 3000
goto :end

:nodeerror
echo.
echo Portable Node.js could not be installed automatically.
echo Open https://nodejs.org/en/download
echo Choose "Standalone Binary .zip" - NOT the Windows Installer.
echo Extract the ZIP so that node.exe is inside the "node" folder next to START.bat.
echo Then run START.bat again.
start "" "https://nodejs.org/en/download"
pause
goto :end

:npmerror
echo.
echo node.exe was found, but npm.cmd is missing.
echo Delete the "node" folder and run START.bat again.
pause
goto :end

:error
echo Dependency installation failed. Check your internet connection.
pause

:end
if errorlevel 1 pause
endlocal
