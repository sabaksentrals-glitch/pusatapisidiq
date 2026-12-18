# Kontrak API — Shopee Tarik Data (Affiliate, multi-akun)
Versi 2.0 MCP FINAL · 20 Nov 2026 17.43 WIB (app = pintu MCP; bagian 7 mengalahkan bagian lain bila bertentangan) (koreksi Reviewer 2: CSV, hapus token, peran, 429, validasi token, CSP) · Developer Backend 2
Tujuan: INTERNAL (app bro sendiri). Akun: Shopee AFFILIATE (Ipal, Rizkia, Ria, Fixdrive, Shopee 5, bisa ditambah).
Data: (a) ringkasan dashboard, (b) laporan konversi per pesanan per tanggal. Iklan & produk toko TIDAK ditarik.

## 1. Prinsip
- Semua penarikan ke Shopee dilakukan SERVER (fungsi region sin1). Browser tidak pernah memanggil Shopee.
- READ-ONLY ke Shopee: tidak ada aksi tulis apa pun (klaim, pencairan, aktivasi ShopeePay, ubah profil, buat link). Server hanya memakai daftar endpoint baca Shopee yang di-whitelist di kode; selain itu ditolak.
- Token = kunci login akun. Disimpan TERENKRIPSI AES-256-GCM dengan kunci env `SHOPEE_TOKEN_KEY` (diisi bro di Grok Secrets). Token tidak pernah dikirim balik ke frontend, tidak masuk log, error, CSV, atau respons apa pun. Frontend hanya menerima `tokenHint` (4 karakter terakhir) dan `tokenStatus`.
- Token hanya diisi bro sendiri lewat halaman Akun di app. Tidak ada token di grup, prompt, kode, atau diambil dari browser bot.
- Login app & hak akses dicek server (pola Album APK: better-auth, peran owner/admin/member). Setiap query difilter `owner_user_id = sesi.userId`; akun Shopee milik pengguna lain → 404 `NOT_FOUND` (tidak membocorkan keberadaan). Owner boleh melihat semua.
- Hak per peran: owner & admin boleh tambah/ubah/hapus akun, cek token, `POST /api/tarik`, dan ekspor; member hanya GET (akun, ringkasan, konversi). Member yang mencoba aksi lain → 403 `FORBIDDEN`.
- Format error: `{"error":{"code","message","fields"?}}`. Error = `Cache-Control: no-store`. Data = `private, no-cache` + ETag/304.
- Waktu disimpan UTC; filter tanggal & tampilan memakai WIB (Asia/Jakarta). Uang dalam rupiah bulat (integer).

## 2. Struktur data (Neon Postgres)
- `affiliate_accounts`: id uuid, owner_user_id, label text(1-40, unik per owner), token_enc text, token_hint char(4), token_status enum('valid','kedaluwarsa','belum_dicek','error','dihapus'), token_checked_at, last_pull_at, last_error_code text null, created_at, updated_at, deleted_at null.
- `affiliate_daily_summary`: account_id, tanggal date (WIB), klik int, pesanan int, komisi_kotor_idr bigint, produk_terjual int, total_pembelian_idr bigint, pembeli_baru int, ditarik_at. PK (account_id, tanggal).
- `affiliate_conversions`: account_id, order_id text, checkout_id text null, waktu_pesan timestamptz, tanggal date (WIB), status_pesanan text, nama_produk text, jumlah int, harga_idr bigint, total_pembelian_idr bigint, komisi_idr bigint, status_komisi text, ditarik_at. PK (account_id, order_id, nama_produk). Index (account_id, tanggal desc).
- `pull_jobs`: id uuid, account_ids uuid[], dari date, sampai date, status enum('antri','jalan','selesai','sebagian','gagal'), hasil jsonb (per akun: status, jumlahBaris, errorCode), started_at, finished_at.
- Upsert per PK: tarik ulang tidak membuat data dobel.

## 3. Endpoint (app)
### Akun
- `GET /api/akun` → 200 `{ "items":[{ "id","label","tokenHint","tokenStatus","tokenCheckedAt","lastPullAt","lastErrorCode" }] }`
- Validasi token: di-trim spasi/baris baru di ujung, wajib 20 karakter s/d 8 KB; salah → 400 `VALIDATION_ERROR` `fields.token`. Token yang gagal didekripsi (mis. `SHOPEE_TOKEN_KEY` diganti) → akun `token_status`=error, `lastErrorCode`=TOKEN_INVALID (perlu token baru), bukan 500.
- `POST /api/akun` body `{ "label", "token" }` → 201 `{ "item" }`. Server langsung cek token; gagal → 400 `TOKEN_INVALID`, akun tidak disimpan.
- `PATCH /api/akun/:id` body `{ "label"?, "token"? }` → 200 `{ "item" }` (ganti token → dicek ulang).
- `DELETE /api/akun/:id` → 204 (soft delete: `token_enc` dan `token_hint` dikosongkan (NULL), `token_status`=dihapus; data tarikan tetap tersimpan tanpa token).
- `POST /api/akun/:id/cek-token` → 200 `{ "tokenStatus","tokenCheckedAt" }`. Hanya cek, tidak menarik data.

### Tarik data
- `POST /api/tarik` body `{ "akun": ["id",...] | "semua", "dari":"YYYY-MM-DD", "sampai":"YYYY-MM-DD" }` (rentang maks 31 hari, `sampai` ≤ hari ini) → 202 `{ "jobId" }`.
- `GET /api/tarik/:jobId` → 200 `{ "id","status","hasil":[{ "accountId","label","status","jumlahBaris","errorCode" }],"startedAt","finishedAt" }`. Frontend polling tiap 3 detik selama `antri/jalan`.
- Status `sebagian` = sebagian akun gagal (mis. token mati), akun lain tetap tersimpan.

### Data (dari database app, bukan langsung Shopee)
- `GET /api/ringkasan?akun=<id|semua>&dari=&sampai=` → 200 `{ "total":{ "klik","pesanan","komisiKotorIdr","produkTerjual","totalPembelianIdr","pembeliBaru" }, "perAkun":[{ "accountId","label","klik","pesanan","komisiKotorIdr","produkTerjual","totalPembelianIdr","pembeliBaru","lastPullAt" }], "perHariPerAkun":[{ "tanggal","accountId","label","klik","pesanan","komisiKotorIdr","produkTerjual","totalPembelianIdr","pembeliBaru" }] }`
- `GET /api/konversi?akun=<id|semua>&dari=&sampai=&status=&q=&cursor=&limit=50` (limit maks 200) → 200 `{ "items":[{ "accountId","label","orderId","waktuPesan","statusPesanan","namaProduk","jumlah","totalPembelianIdr","komisiIdr","statusKomisi" }], "nextCursor":"string|null" }`
- `GET /api/ekspor.csv?jenis=ringkasan|konversi&akun=&dari=&sampai=` → 200 `text/csv; charset=utf-8` dengan BOM. Kolom tanpa token. Anti rumus: sel teks yang diawali `=`, `+`, `-`, `@`, tab, atau CR diberi awalan `'`; semua sel di-quote sesuai RFC 4180.

## 4. Kode error
| HTTP | code | Pesan |
|---|---|---|
| 400 | VALIDATION_ERROR | per kolom di `fields` (label kosong, tanggal salah, rentang > 31 hari) |
| 400 | TOKEN_INVALID | Token tidak valid. Ambil token baru lalu tempel ulang. |
| 401 | UNAUTHENTICATED | Silakan masuk dulu. |
| 403 | FORBIDDEN | Kamu tidak punya akses untuk tindakan ini. |
| 404 | NOT_FOUND | Data tidak ditemukan. |
| 409 | LABEL_EXISTS | Nama akun sudah dipakai. |
| 409 | PULL_RUNNING | Penarikan masih berjalan, tunggu selesai. |
| 422 | TOKEN_EXPIRED | Token akun ini kedaluwarsa. Perbarui di halaman Akun. (token_status → kedaluwarsa) |
| 429 | SHOPEE_RATE_LIMITED | Shopee membatasi permintaan. Coba lagi beberapa menit lagi. |
| 502 | SHOPEE_UNAVAILABLE | Shopee sedang tidak bisa dihubungi. |
| 503 | DB_NOT_CONNECTED / CONFIG_MISSING | Layanan belum siap. |
| 500 | INTERNAL | Terjadi kesalahan, coba lagi. (tanpa detail teknis) |
Error per akun di dalam job memakai code yang sama di `hasil[].errorCode`.

## 5. Aturan penarikan (pelan & aman)
- Satu job aktif per owner (`PULL_RUNNING`). Akun diproses BERGANTIAN, jeda acak 3–6 detik antar akun dan 1–2 detik antar halaman.
- Respons 401/403 Shopee → akun ditandai `kedaluwarsa`, akun berikutnya tetap jalan. 429 dari Shopee → SELURUH job berhenti (IP server sama), status job `sebagian`, akun yang belum diproses ditandai `errorCode: SHOPEE_RATE_LIMITED`; data akun yang sudah selesai tetap tersimpan.
- Tidak ada penarikan otomatis terjadwal sampai bro minta. Hanya tombol "Tarik sekarang".
- Header permintaan seperti browser biasa; tanpa rotasi IP/proxy.
- Detail endpoint Shopee Affiliate yang dipanggil server ditentukan saat implementasi dan dicatat di `catatan-sumber-shopee.md` (baca saja).

## 6. Keamanan & konfigurasi
- Secrets: `NEON_DATABASE_URL`, `SHOPEE_TOKEN_KEY` (32 byte acak) hanya di Grok Secrets.
- `SHOPEE_TOKEN_KEY` atau DB kosong di produksi → 503 `CONFIG_MISSING`/`DB_NOT_CONNECTED`, tidak ada cadangan memori.
- Log server tidak mencetak body request `/api/akun` maupun header Cookie.
- Header: nosniff, X-Frame-Options DENY, Referrer-Policy strict-origin-when-cross-origin, CSP `default-src 'self'; frame-ancestors 'none'` (ditambah sumber lain hanya jika framework butuh, dicatat di sini).
- Rate limit app: `POST /api/tarik` maks 6/jam per owner; `POST /api/akun` dan cek-token maks 20/jam.

## 7. v2.0 — App sebagai pintu MCP (keputusan bro & ASISTEN UTAMA 20 Nov 17.38 WIB)
Grok Bot yang menarik & mengolah data lewat MCP (pola sama dengan konektor keuangansidiq). App hanya menyimpan akun + token dan melayani MCP.

### 7.1 Tampilan (Frontend) — SATU halaman
- Login admin (owner/admin; member tidak dipakai).
- Daftar akun: label, badge `tokenStatus` (valid / kedaluwarsa→"perlu token baru" / belum_dicek / error / dihapus), `tokenHint`, `lastPullAt`.
- Form tambah akun & ganti token, tombol Cek token, tombol Hapus.
- Dashboard, tabel data, tombol Tarik, polling, dan ekspor CSV DIHAPUS dari UI.
- Endpoint UI yang dipakai hanya: `GET/POST /api/akun`, `PATCH/DELETE /api/akun/:id`, `POST /api/akun/:id/cek-token`. Endpoint `/api/tarik`, `/api/ringkasan`, `/api/konversi`, `/api/ekspor.csv` di bagian 3 TIDAK dibuat; fungsinya pindah ke tool MCP.

### 7.2 Endpoint MCP
- `POST /mcp`: MCP Streamable HTTP (JSON-RPC 2.0, respons `application/json`, tanpa sesi/SSE). `GET /mcp` → 405.
- Auth: `Authorization: Bearer <MCP_API_KEY>`. `MCP_API_KEY` (acak ≥ 32 karakter) diisi bro di Grok Secrets; bro sendiri yang memasang connector di Grok Bot. Dicek server dengan timing-safe compare. Tanpa/salah kunci → HTTP 401 `UNAUTHENTICATED` (tanpa detail); `MCP_API_KEY` kosong → 503 `CONFIG_MISSING` (tidak pernah terbuka tanpa kunci).
- Kunci MCP bertindak sebagai OWNER. Rate limit 60 panggilan/menit per IP. `tarik_sekarang` ikut batas 6/jam + aturan bagian 5 (jeda antar akun, satu job aktif, 429 → seluruh job berhenti).
- Audit `mcp_audit` (id, at, ip, tool, ok, error_code). Argumen/hasil tidak dicatat.

### 7.3 Tools (5 + 1 pendukung)
| Tool | Argumen | Hasil |
|---|---|---|
| `daftar_akun` | - | `[{id,label,tokenHint,tokenStatus,tokenCheckedAt,lastPullAt,lastErrorCode}]` |
| `cek_token` | `akun` (id/label) | `{label,tokenStatus,tokenCheckedAt}` |
| `tarik_sekarang` | `akun` (id/label/"semua"), `dari`, `sampai` (YYYY-MM-DD WIB, maks 31 hari, sampai ≤ hari ini) | `{jobId}` (async) |
| `status_tarik` | `jobId` | `{status: antri/jalan/selesai/sebagian/gagal, hasil:[{label,status,jumlahBaris,errorCode}]}` |
| `ringkasan` | `akun`? (default semua), `dari`, `sampai` | `{total:{klik,pesanan,komisiKotorIdr,produkTerjual,totalPembelianIdr,pembeliBaru}, perHariPerAkun:[...]}` |
| `konversi` | `akun`?, `dari`, `sampai`, `status`?, `cursor`?, `limit`? (maks 200) | `{items:[{label,tanggal,orderId,namaProduk,jumlah,totalPembelianIdr,komisiIdr,statusPesanan,statusKomisi}], nextCursor}` |
- `ringkasan`/`konversi` membaca data yang sudah tersimpan di DB app (hasil `tarik_sekarang`), bukan langsung Shopee.
- Label akun dicocokkan tanpa beda huruf besar/kecil.
- TIDAK ADA tool untuk menambah/mengubah/menghapus akun, mengisi/melihat token, atau aksi tulis apa pun ke Shopee (klaim, pencairan, ShopeePay). Hasil tool tidak pernah berisi token, hanya `tokenHint`.
- Error tool: hasil `isError: true` berisi `{"error":{"code","message"}}` dengan kode bagian 4. Argumen salah → JSON-RPC `-32602`; tool tak dikenal → `-32601`.

### 7.4 Secrets (diisi bro di Grok Secrets)
`NEON_DATABASE_URL` (atau DB bawaan), `SHOPEE_TOKEN_KEY` (32 byte acak), `MCP_API_KEY` (acak ≥ 32 karakter).
