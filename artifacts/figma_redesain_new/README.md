# API Center Sidiq — salinan UI untuk Figma Make

Ini **bukan** kode produksi. Folder ini adalah salinan tampilan web API Center Sidiq yang sudah diubah menjadi aplikasi Vite + React sisi-klien, khusus untuk impor ke Figma Make agar AI Figma bisa mendesain ulang UI sesuai kode yang dipakai.

## Perubahan dari sumber asli

- Backend, server functions, rute `/api`, migrasi, skrip, dan berkas tes tidak ikut.
- Semua pemanggilan API dan autentikasi diganti data **contoh** (jelas berlabel). Angka bukan data asli.
- Token, kata sandi, kunci, dan cookie tidak disimpan. Nilai rahasia diabaikan dan diganti petunjuk `••••contoh`.
- Tampilan, struktur halaman/tab, komponen, dan teks Bahasa Indonesia dipertahankan sedekat mungkin dengan aslinya.

## Cara memakai pratinjau lokal

```bash
npm ci
npm run dev
```

Di Figma Make, skrip `.figma/make/*` yang menjalankan dev/build.
