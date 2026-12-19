# Live Host Studio

Aplikasi lokal untuk Fanny, host VTuber AI di TikTok LIVE. Fondasi versi 1 ini memindahkan alur demo yang sudah dipakai ke repo tersendiri dan membuka jalan untuk game lain. Panel, avatar, Ollama, suara, koneksi TikTok, simulasi lokal, dan overlay tetap dapat digunakan.

## Menjalankan di Windows

1. Gunakan Node.js 24 atau lebih baru (`node --version`). Jalankan Ollama dan pastikan model `qwen3:4b-instruct` tersedia (`ollama pull qwen3:4b-instruct`). Model `qwen2.5:7b-instruct` tetap dapat dipilih secara manual.
2. Tutup `start-host.bat` dari project demo. Kedua aplikasi memakai port `8787` dan tidak bisa berjalan bersamaan.
3. Di folder `C:\live-host-studio`, jalankan `setup.bat` sekali untuk memasang dependensi, lalu `start-host.bat`.
4. Buka `http://127.0.0.1:8787`. Overlay untuk LIVE Studio tetap `http://127.0.0.1:8787/overlay`.
5. Di halaman utama, pilih game, pilih jendela jika pembacanya tersedia, lalu hubungkan akun saat LIVE. Tombol **Jeda Fanny** menghentikan respons otomatis sementara tanpa memutus koneksi. Untuk profil baru, buka **Atur game** di bawah kendali siaran.
6. Pembacaan Wins otomatis hanya tersedia untuk Country Push; game lain memakai fakta yang disimpan tanpa klaim melihat layar.

Untuk game baru, pilih **Zombie Runner** di panel. Delapan aksi gift dari pengaturan Asure yang diberikan operator sudah tercatat di [panduan Zombie Runner](docs/ZOMBIE-RUNNER.md). Panel akan menyembunyikan penanda skor Country Push saat game lain dipilih.

`npm test` menjalankan tes lokal tanpa LIVE. Jangan jalankan tes ketika aplikasi sedang terbuka karena tes memakai port yang sama.

## Data dan batasan

- Profil game dan hingga 500 respons terakhir tersimpan lokal di `data/studio.sqlite`. Folder `data/` diabaikan Git. Untuk mencadangkan data, tutup aplikasi dulu dan salin folder tersebut.
- Pengaturan karakter dan contoh koreksi dari demo masih berada di penyimpanan browser pada `127.0.0.1:8787`; gunakan profil browser yang sama jika ingin memakai pengaturan lama.
- Fanny tidak belajar dengan mengubah bobot model secara otomatis. Riwayat membantu operator memilih koreksi respons secara sadar.
- Buka **Riwayat respons** untuk menandai **Bagus** atau **Kurang pas**. Jawaban bagus dan koreksi menjadi contoh untuk pertanyaan mirip pada game yang sama. Koreksi untuk pertanyaan yang persis sama bisa mengganti jawaban tetap. Penilaian Kurang pas tanpa koreksi hanya tersimpan untuk evaluasi. Skor, gift terbaru, dan informasi LIVE tetap memakai data saat ini.
- Pembaca layar Country Push hanya mengenali sebagian HUD. Koneksi TikTok pihak ketiga dapat gagal atau dibatasi oleh layanan luar.
- Suara Gadis Neural memerlukan internet. Ollama berjalan lokal.

## Struktur

- `public/app.js` dan `public/app.css`: panel kontrol dan alur bicara yang dipindahkan dari demo.
- `src/core/game-profiles.js`: profil bawaan dan validasi profil game.
- `src/storage/database.js`: penyimpanan SQLite untuk profil game dan riwayat respons.
- `server.js`: server lokal, Ollama, suara, OCR, dan konektor LIVE.
- `hud-reader.js`: pembaca indikator Country Push.
- `overlay.html`: tampilan avatar untuk LIVE Studio.

Lihat `docs/ROADMAP.md` untuk pengembangan berikutnya. Ini fondasi versi 1; respons dan pembacaan semua game masih perlu dikembangkan.
