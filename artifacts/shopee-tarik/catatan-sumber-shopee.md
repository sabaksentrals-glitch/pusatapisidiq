# Catatan Sumber Shopee

Endpoint Shopee Affiliate yang dipanggil server (read-only) akan diimplementasi di fungsi region sin1.

Contoh (untuk diisi saat implementasi nyata):
- Dashboard summary: GET https://affiliate.shopee.co.id/api/v1/... 
- Conversion report: GET https://affiliate.shopee.co.id/api/v1/conversions?...

Header seperti browser biasa, jeda 3-6 detik antar akun, 1-2 detik antar halaman.
Respons 401/403 → token_status = kedaluwarsa.
429 → seluruh job berhenti.
