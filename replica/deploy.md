# KLM Cut v1.3 — Deploy preflight

Tanggal: 5 Desember 2026 · cabang uji: `release/v1.2` (berisi v1.2 + v1.3) · rilis utama: `main` (GitHub Pages + Releases "latest")

## Langkah 1 — Preflight

| Cek | Hasil |
|---|---|
| Uji end-to-end (Playwright, Chrome headless) — `tests/test4.py`, `tests/test5.py` | LULUS: hapus jeda (2 jeda terdeteksi, −3,5 dtk), urungkan, deteksi adegan (3 adegan), grading (look/kurva/HSL/LUT .cube), 9 tab inspektor, lapisan dinamis (spektrum 360 frame + progress), gaya subtitle viral + kata kunci, pecah subtitle, pelacakan gerak (45 keyframe), zoom otomatis, GIF (GIF89a 125 KB), edit transkrip, short otomatis (proyek 9:16 baru), panel Alat AI desktop & HP, ekspor MP4 480p dengan lapisan baru (1,7 MB). Tanpa error halaman. |
| Uji v1.3 (`tests/test6.py`) | LULUS: 34 templat motion baru dibuat & dirender tanpa error (semua punya slot dan musik), slot tetap sejajar ketukan setelah preset kecepatan dan penggantian media, ganti satu slot / semua slot / musik / teks, 30 preset gerak (video & foto), 14 animasi teks, ekspor MP4 templat Jedag-Jedug (1,4 MB). Regresi v1.2 (`test4.py`) tetap lulus. |
| Paritas fitur (`parity.py`) | Tidak dijalankan — proyek tidak punya `replica/features.csv`. |
| Sapuan merek (`sweep.py --avoid "CapCut,Cap Cut,ByteDance" --domains capcut.com`) | Bersih (exit 0) setelah 1 kalimat di README diganti. |
| Listing toko (`listing.py`) | Tidak berlaku — belum rilis ke Play Store/App Store. |
| Build produksi | Tidak ada langkah build (web statis). `node --check` semua JS lulus; APK & EXE dibangun di GitHub Actions. |
| Bug S1/S2 terbuka | Tidak ada yang diketahui. |
| Kebijakan privasi | Ditambahkan `web/privasi.html` (semua penyedia pihak ketiga tercantum), ditautkan di beranda. |
| Syarat layanan | Belum ada — diperlukan bila nanti dijual/diunggah ke Play Store. |
| Banner cookie | Tidak perlu — tidak ada cookie atau analitik. |
| Hapus akun | Tidak berlaku — tidak ada akun; hapus proyek di beranda menghapus data. |
| Favicon, judul, ikon | Milik KLM Cut. |

Catatan uji: fitur yang butuh internet (hapus latar AI, subtitle otomatis, TTS, Google Fonts) tidak bisa diuji di lingkungan uji; jalurnya gagal dengan pesan yang jelas bila offline.

## Langkah 2 — Layanan produksi

Tidak berlaku: aplikasi 100% di perangkat (tanpa database, tanpa Stripe, tanpa OAuth, tanpa email).

## Langkah 3 — Host & domain

- Host: GitHub Pages dari `main` → https://klmthebest10.github.io/klm-cut/ (HTTPS otomatis).
- Domain sendiri (opsional, setelah dibeli pengguna): CNAME `www` → `klmthebest10.github.io`; A `@` → 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153; lalu isi domain di Settings → Pages.

## Langkah 4 — Pantau

Tidak ada server untuk dipantau. Minggu pertama: cek tab Actions setiap push, coba alur inti (impor → hapus jeda → ekspor) di HP Android dan PC, dan pantau Issues di GitHub.

## Langkah 5 — Mobile

APK ditandatangani di GitHub Actions (sideload). Untuk Play Store: buat kunci rilis pribadi (jangan pakai kunci di repo), build AAB, akun Google Play Developer ($25 sekali), unggah ke internal testing dulu.

## Status

Pra-rilis uji dibangun dari `release/v1.2`. **Belum live** — menunggu persetujuan pengguna untuk menggabungkan ke `main` (memperbarui GitHub Pages dan rilis utama).
