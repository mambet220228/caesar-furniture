@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title CAESAR FURNITURE - public link

echo ============================================
echo  CAESAR FURNITURE - public internet link
echo ============================================
echo.

if not exist "%~dp0cloudflared.exe" (
  echo [ERROR] cloudflared.exe is missing.
  echo Extract ALL files from caesar-furniture.zip.
  echo.
  pause
  exit /b 1
)

if not exist "%~dp0START.bat" (
  echo [ERROR] START.bat is missing.
  echo Extract ALL files from caesar-furniture.zip.
  echo.
  pause
  exit /b 1
)

echo [1/2] Starting the local CAESAR server...
start "CAESAR FURNITURE - SERVER" cmd /c "%~dp0START.bat"

echo Waiting for the server...
timeout /t 6 /nobreak >nul

echo [2/2] Creating a free Cloudflare Quick Tunnel...
echo.
echo A public https://....trycloudflare.com link will appear below.
echo Send that link to anyone. Keep BOTH windows open.
echo The link works while this computer and this window are running.
echo.

rem Force HTTP/2 over TCP 443 for wired networks that block or time out QUIC/UDP.
"%~dp0cloudflared.exe" tunnel --url http://127.0.0.1:3000 --protocol http2 --no-autoupdate
set "EXIT_CODE=%ERRORLEVEL%"

echo.
echo ============================================
echo  Public tunnel stopped. Exit code: %EXIT_CODE%
echo ============================================
echo.
pause
exit /b %EXIT_CODE%
