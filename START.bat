@echo off
setlocal
cd /d "%~dp0"
title CAESAR FURNITURE

where node >nul 2>nul
if errorlevel 1 goto :nonode

where npm >nul 2>nul
if errorlevel 1 goto :nonpm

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

:nonode
echo Node.js is not installed.
echo Download it from https://nodejs.org/ and run START.bat again.
start "" "https://nodejs.org/"
pause
goto :end

:nonpm
echo npm was not found. Reinstall Node.js from https://nodejs.org/
pause
goto :end

:error
echo Dependency installation failed. Check your internet connection.
pause

:end
if errorlevel 1 pause
endlocal
