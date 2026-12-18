const PESAN: Record<string, string> = {
  TOKEN_EXPIRED: "Token kedaluwarsa",
  TOKEN_INVALID: "Token tidak valid",
  DASHBOARD_UNAVAILABLE: "Dashboard tidak tersedia",
  CLICK_REPORT_UNAVAILABLE: "Laporan klik tidak tersedia",
  PESANAN_EXPORT_UNAVAILABLE: "Export pesanan tidak tersedia",
  SOURCE_AUTH_FAILED: "API menolak kunci",
  SOURCE_TIMEOUT: "API tidak menjawab",
  SOURCE_UNAVAILABLE: "API tidak bisa dihubungi",
  SOURCE_RATE_LIMITED: "API membatasi permintaan",
  SHOPEE_RATE_LIMITED: "Shopee membatasi permintaan",
  SHOPEE_UNAVAILABLE: "Shopee tidak bisa dihubungi",
  SHOPEE_EMPTY_SUSPECT: "Data Shopee kosong mencurigakan",
  PARTIAL_TIMEOUT: "Tarikan terpotong karena waktu habis",
  JOB_TIMEOUT: "Job tarik habis waktu",
  PULL_TIMEOUT: "Tarikan habis waktu",
  DIBATALKAN: "Tarikan dibatalkan",
  RATE_LIMITED: "Terlalu banyak permintaan",
};

const KODE_DOMAIN = [
  "TOKEN_EXPIRED",
  "TOKEN_INVALID",
  "DASHBOARD_UNAVAILABLE",
  "CLICK_REPORT_UNAVAILABLE",
  "SHOPEE_RATE_LIMITED",
  "SHOPEE_UNAVAILABLE",
  "SHOPEE_EMPTY_SUSPECT",
  "PARTIAL_TIMEOUT",
  "JOB_TIMEOUT",
] as const;

export function kodeAman(kode: string | null | undefined): string | null {
  if (!kode) return null;
  const clean = kode.replace(/[\r\n]/g, " ").trim();
  if (!/^[A-Z0-9_]{1,40}$/.test(clean)) return null;
  return clean;
}

export function pesanGalat(kode: string | null | undefined): string {
  const clean = kodeAman(kode);
  if (!clean) return "Eror";
  if (PESAN[clean]) return PESAN[clean];
  const http = /^HTTP_(\d{3})$/.exec(clean) ?? /^SOURCE_HTTP_(\d{3})$/.exec(clean);
  if (http) return `HTTP ${http[1]}`;
  return clean;
}

export function kodeDomain(kode: string | null | undefined): boolean {
  const clean = kodeAman(kode);
  return Boolean(clean && (KODE_DOMAIN as readonly string[]).includes(clean));
}

export function aksiGalat(asal: string): "cek" | "tarik" | "panggil" | "cek_otomatis" | null {
  const a = asal.trim().toLowerCase();
  if (!a || a === "daftar") return null;
  if (a.includes("otomatis")) return "cek_otomatis";
  if (a.includes("tarik") || a === "cron") return "tarik";
  if (a === "ui_cek" || a === "manual" || a === "mcp" || a.includes("cek")) return "cek";
  return "panggil";
}

export function pesanAman(kode: string | null | undefined): string {
  const text = pesanGalat(kode).replace(/[\r\n]/g, " ").trim().slice(0, 200);
  if (!text || /[=]|bearer\s+\S|spc_[a-z0-9]/i.test(text)) return "Eror";
  return text;
}

/** Path saja, tanpa query. Cookie, token, dan kunci dibuang. */
export function pathSaja(path: string): string {
  const raw = path.replace(/[\r\n]/g, " ").trim();
  const prefixed = /^(?:GET|POST|PUT|PATCH|DELETE)\s+(\/\S*)/i.exec(raw);
  let hanya = (prefixed?.[1] ?? raw).split("?")[0]?.split("#")[0] ?? "/";
  const slash = hanya.indexOf("/");
  if (!hanya.startsWith("/")) hanya = slash >= 0 ? hanya.slice(slash) : "/";
  hanya = hanya.split("?")[0] ?? "/";
  if (/cookie|token|authorization|api[_-]?key|secret|bearer/i.test(hanya)) return "/";
  return hanya.slice(0, 180) || "/";
}

export function aksiDari(asal: string, path: string): "cek" | "tarik" {
  const gabung = `${asal} ${path}`.toLowerCase();
  if (/tarik|cron|liststats|report\/list|campaign/.test(gabung)) return "tarik";
  return "cek";
}

/** Path aman untuk tabel. Query, cookie, dan token dibuang. */
export function endpointAman(metode: string, path: string): string {
  const raw = path.replace(/[\r\n]/g, " ").trim();
  const prefixed = /^(GET|POST|PUT|PATCH|DELETE)\s+(\/\S*)/i.exec(raw);
  const method = prefixed?.[1]?.toUpperCase() ?? (/^[A-Z]{3,7}$/.test(metode.toUpperCase()) ? metode.toUpperCase() : "GET");
  let hanya = (prefixed?.[2] ?? raw).split("?")[0]?.split("#")[0] ?? "/";
  if (!hanya.startsWith("/")) hanya = "/";
  if (/cookie|token|authorization|api[_-]?key|secret|bearer/i.test(hanya)) hanya = "/";
  hanya = hanya.slice(0, 80);
  return `${method} ${hanya}`;
}
