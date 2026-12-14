@echo off
cd /d "%~dp0"
where ollama >nul 2>nul || (echo Ollama belum ditemukan. & exit /b 1)
where node >nul 2>nul || (echo Node.js belum ditemukan. & exit /b 1)
echo Mengunduh model pembanding qwen3.5:4b jika belum ada...
ollama pull qwen3.5:4b || exit /b 1
echo.
echo Membandingkan model secara lokal. Jangan jalankan saat sedang LIVE.
node scripts\compare-models.js
if errorlevel 1 exit /b 1
echo.
echo Hasil tersimpan di perbandingan-model-lokal.txt
