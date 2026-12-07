@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title CAESAR FURNITURE

set "NODE_DIR=%~dp0node"
set "PATH=%NODE_DIR%;%PATH%"
set "NODE_VERSION=v22.14.0"

where node >nul 2>nul
if errorlevel 1 (
  if exist "%NODE_DIR%\node.exe" goto :nodeok

  echo Node.js is not installed.
  echo Downloading portable Node.js into the project folder...
  echo No administrator rights or PowerShell are required.
  echo.

  where powershell >nul 2>nul && powershell -NoProfile -ExecutionPolicy Bypass -Command "$v=(Invoke-RestMethod https://nodejs.org/dist/index.json | Where-Object { $_.lts -and $_.files -contains 'win-x64-zip' } | Select-Object -First 1).version; Invoke-WebRequest ('https://nodejs.org/dist/'+$v+'/node-'+$v+'-win-x64.zip') -OutFile '%~dp0node-portable.zip'"
  if not exist "%~dp0node-portable.zip" (
    certutil -urlcache -split -f "https://nodejs.org/dist/%NODE_VERSION%/node-%NODE_VERSION%-win-x64.zip" "%~dp0node-portable.zip"
  )
  if not exist "%~dp0node-portable.zip" goto :nodeerror

  tar -xf "%~dp0node-portable.zip" -C "%~dp0"
  if errorlevel 1 goto :nodeerror
  move /y "%~dp0node-%NODE_VERSION%-win-x64" "%NODE_DIR%" >nul 2>nul
  if not exist "%NODE_DIR%\node.exe" goto :nodeerror
  del /q "%~dp0node-portable.zip" >nul 2>nul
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
start "" /b cmd /c "timeout /t 5 /nobreak >nul & start http://localhost:3000"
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
