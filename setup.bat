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
echo Memasang konektor komentar, suara, dan pembaca skor game...
call npm install --omit=dev
if errorlevel 1 (
  echo Instalasi gagal. Periksa internet lalu kirim pesan kesalahan ke pendamping.
  pause
  exit /b 1
)
echo Konektor terpasang. Sekarang jalankan start-host.bat.
pause
