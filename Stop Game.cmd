@echo off
rem Stops only this project's dev server. Other Node programs are left alone.
setlocal
title Stopping GhettoBrawler II
set "GAME_ROOT=%~dp0"
powershell -NoProfile -Command "$root = ($env:GAME_ROOT + 'node_modules').ToLower(); $found = @(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -and $_.CommandLine.ToLower().Contains($root) -and $_.CommandLine -match 'vite\.js' }); if (-not $found) { Write-Host 'The game server is not running.'; exit 0 }; try { $found | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop }; Write-Host 'Game server stopped.' } catch { Write-Host $_; exit 1 }"
if errorlevel 1 (
  echo The server could not be stopped.
  pause
  exit /b 1
)
timeout /t 2 >nul 2>nul
