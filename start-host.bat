@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Pasang Node.js 24 atau lebih baru.
  pause
  exit /b 1
)
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)"
if errorlevel 1 (
  echo Project ini memerlukan Node.js 24 atau lebih baru. Cek dengan node --version.
  pause
  exit /b 1
)
node server.js
pause
