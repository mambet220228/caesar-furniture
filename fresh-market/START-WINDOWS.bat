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
  echo Creating a local admin account and private password...
  node -e "const fs=require('node:fs');const crypto=require('node:crypto');const email='admin@localhost.test';const password=crypto.randomBytes(18).toString('base64url');fs.writeFileSync('.env','ADMIN_EMAIL='+email+'\r\nADMIN_PASSWORD='+password+'\r\n',{flag:'wx'});console.log('Admin email: '+email);console.log('Admin password (save this): '+password)"
  if errorlevel 1 (
    echo Could not create .env. Check that Node.js is available and the folder is writable.
    pause
    exit /b 1
  )
  echo Credentials are also saved locally in .env. Do not share that file.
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
echo When Next.js reports Ready, open http://127.0.0.1:3000 in your browser.
call npm run dev -- --hostname 0.0.0.0 --port 3000
endlocal
