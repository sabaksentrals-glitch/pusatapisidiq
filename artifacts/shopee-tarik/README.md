# API Center Sidiq

Pintu internal (MCP) untuk data affiliate Shopee sesuai kontrak-api.md v2.0.

## Setup (pemilik)
1. Isi sendiri di Grok Secrets:
   - `NEON_DATABASE_URL` (Neon milik sendiri)
   - `SHOPEE_TOKEN_KEY` (teks apa pun, minimal 32 karakter; kunci AES-256 = SHA-256 dari nilai ini)
   - `MCP_API_KEY` (≥32 karakter acak)
2. `npm install`
3. `npm run build`
4. `npm run dev` (atau start)

Tidak ada database bawaan Grok. Kode hanya membaca `process.env.NEON_DATABASE_URL`. Kalau kosong → 503 CONFIG_MISSING.

## Halaman
- `/` : satu halaman login + kelola akun (label, badge tokenStatus, tokenHint, cek token, hapus)

## Endpoint
- Auth: `/api/auth/*` (better-auth)
- Akun: `GET/POST /api/akun`, `PATCH/DELETE /api/akun/:id`, `POST /api/akun/:id/cek-token`
- MCP: `POST /mcp` (JSON-RPC 2.0 Streamable HTTP, no SSE)
  - Auth: `Authorization: Bearer <MCP_API_KEY>` (timing-safe)
  - `GET /mcp` → 405
  - Tools: daftar_akun, cek_token, tarik_sekarang, status_tarik, ringkasan, konversi
  - serverInfo.name = "api-center-sidiq"

## Keamanan
- Token AES-256-GCM, tidak pernah dikembalikan (hanya tokenHint)
- Read-only ke Shopee
- Rate limit & audit mcp_audit sesuai kontrak
