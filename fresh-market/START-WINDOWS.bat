@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or not on PATH.
  echo Install Node.js 20.9 or newer, then run this file again.
  pause
  exit /b 1
)
if not exist ".env" (
  echo First, copy .env.example to .env and set a private admin email and password.
  echo Then run START-WINDOWS.bat again.
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo Installing dependencies. Internet connection is needed for the first setup.
  call npm install
  if errorlevel 1 (
    echo Dependency installation failed.
    pause
    exit /b 1
  )
)
start "" cmd /c "timeout /t 3 /nobreak ^>nul ^& start http://127.0.0.1:3000"
call npm run dev -- --hostname 0.0.0.0 --port 3000
endlocal
