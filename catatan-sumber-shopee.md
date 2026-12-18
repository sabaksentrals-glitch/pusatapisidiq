# Catatan sumber Shopee

Cookie login menempel di server sebagai header `Cookie`. Cookie, header, nilai query, dan body tidak pernah masuk log, audit, atau pesan error.

Header yang dikirim (cek token, tarik, dan `panggil_shopee`):
- `Cookie` — token akun setelah didekripsi
- `User-Agent` — browser umum
- `Referer: https://<host>/`
- `Accept: application/json`
- `Content-Type: application/json` hanya bila ada body
- `X-CSRFToken` bila cookie berisi `csrftoken`

Host `panggil_shopee`: `affiliate` = https://affiliate.shopee.co.id, `seller` = https://seller.shopee.co.id, `shopee` = https://shopee.co.id. Path yang berisi `//`, `..`, skema, atau `@` ditolak tanpa permintaan keluar.

## Cek token
- Metode: GET
- Path: `/api/v3/user/profile`
- Host: https://affiliate.shopee.co.id
- Parameter: tidak ada
- Timeout: 10 detik
- HTTP 200 dan `code` 0 → `valid`
- `code` 30001 atau HTTP 401/403 → `kedaluwarsa`
- Bukan JSON atau tidak terjangkau pada cek token → status akun tidak diubah, HTTP 502

## Ringkasan
- Klik: GET `/api/v1/click_report/list` per tanggal WIB. Query: `click_time_s` / `click_time_e` (unix detik +07:00), `page_num`, `page_size` 500. Jumlah klik = `data.total_count` dari halaman pertama. Daftar API mentok di offset 10.000. Hari dengan `total_count` lebih dari 10.000 tidak dilanjutkan di list; dipakai Export CSV yang sama dengan tombol Export di Laporan Klik: GET `/api/v1/click_report/export`, lalu GET `/api/v1/export/list`, lalu GET `/api/v1/export/download?task_id=`. Satu ekspor per hari (batas Shopee 7 hari).
- Tidak memanggil `/api/v3/dashboard/detail`
- Pesanan, komisi, barang, dan nilai pembelian dihitung dari laporan konversi
- `komisi_kotor_idr` pada ringkasan menyimpan **komisi bersih affiliate** (angka yang sama dengan Komisi Bersih Affiliate)
- Jika laporan klik gagal (HTTP apa pun, termasuk 401/403, atau tidak terjangkau), tarikan konversi tetap jalan. `tokenStatus` tidak diubah. Klik = null, bukan 0. Hasil `sebagian` dengan kode `CLICK_REPORT_UNAVAILABLE` dan detail endpoint, httpStatus, serta code Shopee
- Jika klik dan konversi berhasil, status tarik `selesai`
- `TOKEN_EXPIRED` dan status `kedaluwarsa` hanya jika `GET /api/v3/user/profile` atau `GET /api/v3/report/list` membalas HTTP 401/403 atau `code` 30001

## Konversi
- Sumber: halaman Laporan > Konversi di https://affiliate.shopee.co.id
- Metode: GET
- Path: `/api/v3/report/list`
- Host: https://affiliate.shopee.co.id
- Waktu filter: waktu pemesanan WIB (`purchase_time_s` / `purchase_time_e`), bukan waktu selesai
- Query: `page_num` (mulai 1), `page_size` (20, sama seperti halaman), `purchase_time_s` (unix detik 00:00:00 +07:00 tanggal `dari`), `purchase_time_e` (unix detik 23:59:59 +07:00 tanggal `sampai`), `version` = 1
- Tidak mengirim `complete_time_s`, `complete_time_e`, `display_order_status`, atau filter status lain
- `data.list` adalah checkout. Tiap checkout punya `orders[]`, tiap order punya `items[]`. Satu baris = satu barang
- `total_count` adalah jumlah checkout untuk halaman berikutnya. Jeda 1–2 detik, paling banyak 200 halaman
- Rupiah API dibagi 100000 (skala internal Shopee)
- Label status pesanan hanya dari `orders[].display_order_status`: 1 = Tertunda, 3 = Dibatalkan, 4 = Belum Dibayar. Nilai lain disimpan sebagai label `Status <n>` (angka mentah ikut di label). Jangan memakai `order_status` untuk label atau komisi
- `order_status` mentah (misalnya PAID, UNPAID, CANCEL) disimpan di kolom `order_status_mentah` untuk audit saja
- Komisi bersih satu checkout = `affiliate_net_commission` / 100000, hanya bila minimal satu order di checkout itu `display_order_status` = 1. Selain itu 0. Tidak dibagi proporsional antar pesanan
- Komisi bersih checkout disimpan hanya di baris barang pertama checkout itu. Baris lain 0. `komisi_barang_idr` = `item_commission` / 100000 tiap baris
- `komisi_idr` = jumlah `item_commission` / 100000 pesanan itu, di baris barang pertama pesanan, dan hanya jika `display_order_status` pesanan itu = 1
- `komisi_kotor_idr` pada ringkasan = jumlah `komisi_bersih_idr` baris yang sama. Tidak ada rumus lain
- Tarik ulang menimpa baris pada rentang tanggal (hapus lalu upsert `order_id` + nama barang), bukan menambah duplikat
- Nilai pembelian = jumlah `actual_amount` / 100000 per barang
- Pesanan = jumlah `order_sn` unik. Barang = jumlah `qty`
- Tag_link1–5 dari `utm_content` dipotong `-` (kolom Sub_id di halaman, diekspor sebagai Tag_link). Jika ada `tag_link1`–`tag_link5` atau `sub_id1`–`sub_id5`, itu yang dipakai
- Status pesanan: 1 Tertunda, 3 Dibatalkan, 4 Belum Dibayar. Selain itu `Status <n>`. Bukan dari `order_status`
- HTTP 200 dan `code` 0 tetapi 0 baris tersimpan → status `sebagian`, kode `SHOPEE_EMPTY_SUSPECT`, bukan `selesai`. Baris lama tidak dihapus
- Gagal lain: `detail` {endpoint, httpStatus, shopeeCode, shopeeMsg} tanpa cookie

## Belum dijadikan tabel
Performa per tautan/sub_id, produk, dan riwayat komisi/pencairan belum dikunci ke tabel. Path resminya belum diverifikasi. Panggil lewat `panggil_shopee` dulu. Contoh yang boleh dicoba, tanpa jaminan:
- GET `/api/v3/payment/list`

## panggil_shopee
Semua metode dan semua path pada tiga host di atas. Tanpa allowlist dan tanpa Setujui. Batas 120 panggilan per jam per akun. Timeout 30 detik → `SOURCE_TIMEOUT`. Respons `code` 30001, HTTP 401, atau 403 dikembalikan apa adanya. `tokenStatus` menjadi `kedaluwarsa` hanya bila path-nya `/api/v3/user/profile` atau `/api/v3/report/list`.
