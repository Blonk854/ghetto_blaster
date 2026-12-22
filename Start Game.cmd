@echo off
rem Starts the dev server in a minimized window, then opens the game in the browser.
setlocal
title Starting GhettoBrawler II
cd /d "%~dp0"
set "GAME_ROOT=%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org and try again.
  pause
  exit /b 1
)

if not exist "node_modules\vite" (
  echo First run: installing packages...
  call npm install
  if errorlevel 1 (
    echo Installing packages failed.
    pause
    exit /b 1
  )
)

rem Exit codes: 0 = this game is running, 1 = port 3000 is free, 2 = another program has it.
powershell -NoProfile -Command "$c = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; if (-not $c) { exit 1 }; $p = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $c.OwningProcess); if ($p.CommandLine -and $p.CommandLine.ToLower().Contains(($env:GAME_ROOT + 'node_modules').ToLower())) { exit 0 }; exit 2"
if errorlevel 2 (
  echo Port 3000 is already used by another program. Close it and try again.
  pause
  exit /b 1
)
if errorlevel 1 (
  echo Starting the game...
  start "GhettoBrawler II server" /min cmd /c "npm run dev -- --strictPort"
)

powershell -NoProfile -Command "for ($i = 0; $i -lt 60; $i++) { if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) { exit 0 }; Start-Sleep -Milliseconds 500 }; exit 1"
if errorlevel 1 (
  echo The server did not start. Run "npm run dev" in this folder to see why.
  pause
  exit /b 1
)
start "" http://localhost:3000
