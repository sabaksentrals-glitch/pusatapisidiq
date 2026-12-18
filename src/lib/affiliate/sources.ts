/**
 * Cek token: satu GET profil.
 * Laporan ringkasan & konversi: src/lib/affiliate/shopee-pull.ts.
 * Panggilan lain: tool MCP panggil_shopee (tiga host, tanpa allowlist).
 * Auth: header Cookie dari token login yang disimpan (tidak dicatat).
 */
export const SHOPEE_PROFILE_URL = "https://affiliate.shopee.co.id/api/v3/user/profile";

export const SHOPEE_READ_ENDPOINTS: readonly string[] = [SHOPEE_PROFILE_URL];
