# Arah pengembangan Live Host Studio

## Sudah ada di fondasi versi 1

- Satu halaman kendali siaran; pengaturan game, karakter, uji respons, dan riwayat dapat dibuka saat dibutuhkan.
- Profil Country Push dan game bebas; profil baru dapat dibuat, disunting, dan dihapus.
- Pembaca HUD Country Push tetap terisolasi. Game lain tidak menerima skor atau cerita mobil yang tidak relevan.
- Riwayat respons lokal: pertanyaan/pemicu, jawaban, waktu respons, sumber, dan mood.
- Penilaian respons Bagus/Kurang pas dan koreksi lokal. Contoh relevan disisipkan ke prompt; koreksi persis dapat mengganti jawaban tetap tanpa mengubah fakta LIVE.
- Koneksi LIVE, komentar, join, follow, like, gift, suara, dan overlay yang bekerja dalam demo tetap dipertahankan.

## Tahap berikutnya

1. **Pisahkan mesin percakapan dari server dan UI.** Event masuk ke satu antrean terukur: gift penting, chat relevan, follow, like, join, kejadian game, lalu pembuka topik saat sepi. Simpan alasan pemilihan dan event yang dilewati.
2. **Perdalam evaluasi respons Fanny.** Tambahkan alasan mengapa contoh dipilih, kelompokkan kesalahan konteks, dan uji replay lintas komentar. Model tidak dilatih diam-diam dari chat LIVE.
3. **Aturan gift dan viewer wishes.** Daftar yang bisa diedit: nama gift, nilai jika diketahui, reaksi, aksi yang diperbolehkan, cooldown, dan prioritas. Viewer wishes menjadi kategori tersendiri; jangan disamakan dengan gift tanpa data event yang jelas.
4. **Suara dan ekspresi sebagai modul.** Mesin TTS dapat diganti tanpa mengubah logika respons; sinkronkan mood dengan gerak avatar, antrian suara, dan jeda bicara.
5. **Pembaca game lain.** Tiap game memiliki adapter untuk informasi yang benar-benar terlihat. Konteks visual perlu bukti, keyakinan, dan waktu terakhir terbaca sebelum Fanny boleh menyebutnya.
6. **Uji ulang sesi.** Putar ulang event siaran secara lokal untuk membandingkan respons setelah perubahan tanpa harus LIVE.

Simulasi tetap perlu dilengkapi tes singkat di laptop pengguna ketika game, Ollama, dan LIVE Studio berjalan bersamaan.
