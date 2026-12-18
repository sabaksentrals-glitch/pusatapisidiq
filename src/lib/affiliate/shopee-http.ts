import { AppError, type ShopeeDetail } from "./config.server.ts";
import { publicDetail } from "./shopee-token.ts";

export const SHOPEE_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const SHOPEE_HOSTS = {
  affiliate: "affiliate.shopee.co.id",
  seller: "seller.shopee.co.id",
  shopee: "shopee.co.id",
} as const;

export type ShopeeHostKey = keyof typeof SHOPEE_HOSTS;

const METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);
const BLOCKED_HEADERS = new Set(["cookie", "host", "authorization"]);
const TEXT_MAX = 200_000;
const READ_MAX = 2_000_000;

export type ShopeeCallDetail = {
  endpoint: string;
  httpStatus: number;
  shopeeCode: number | "NON_JSON" | null;
  shopeeMsg: string;
};

export type ShopeeCallResult = {
  httpStatus: number;
  header: { "content-type": string | null };
  body: unknown;
  detail: ShopeeCallDetail;
  expired: boolean;
  limited: boolean;
  /** Isi terpotong karena melewati batas unduh. Jangan dianggap lengkap. */
  terpotong: boolean;
};

export function csrfToken(cookie: string): string | null {
  for (const part of cookie.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    if (part.slice(0, idx).trim() !== "csrftoken") continue;
    const value = part.slice(idx + 1).trim();
    if (!value || /[\r\n]/.test(value)) return null;
    return value;
  }
  return null;
}

export function buildShopeeHeaders(cookie: string, host: string, hasBody: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    Cookie: cookie,
    Referer: `https://${host}/`,
    "User-Agent": SHOPEE_UA,
  };
  const csrf = csrfToken(cookie);
  if (csrf) headers["X-CSRFToken"] = csrf;
  if (hasBody) headers["Content-Type"] = "application/json";
  return headers;
}

export function assertShopeeTarget(hostKeyRaw: string, path: string): { hostKey: ShopeeHostKey; host: string; path: string } {
  const hostKey = hostKeyRaw.trim().toLowerCase();
  if (!Object.hasOwn(SHOPEE_HOSTS, hostKey)) {
    throw new AppError(400, "VALIDATION_ERROR", "Host tidak diizinkan", {
      host: "affiliate, seller, atau shopee",
    });
  }
  if (typeof path !== "string" || path.length < 2 || path.length > 512 || !path.startsWith("/") || path.startsWith("//")) {
    throw new AppError(400, "VALIDATION_ERROR", "Path tidak valid", { path: "Harus diawali satu garis miring" });
  }
  const lower = path.toLowerCase();
  if (
    path.includes("..") ||
    path.includes("@") ||
    path.includes("\\") ||
    path.includes("://") ||
    /^[a-z][a-z0-9+.-]*:/i.test(path) ||
    lower.includes("%2e") ||
    lower.includes("%2f") ||
    lower.includes("%5c") ||
    lower.includes("%40") ||
    /[\s?#\u0000-\u001f]/.test(path)
  ) {
    throw new AppError(400, "VALIDATION_ERROR", "Path tidak valid", { path: "Path ditolak" });
  }
  const host = SHOPEE_HOSTS[hostKey as ShopeeHostKey];
  let url: URL;
  try {
    url = new URL(path, `https://${host}/`);
  } catch {
    throw new AppError(400, "VALIDATION_ERROR", "Path tidak valid", { path: "Path ditolak" });
  }
  if (
    url.protocol !== "https:" ||
    url.hostname !== host ||
    url.port !== "" ||
    url.username !== "" ||
    url.password !== "" ||
    url.pathname !== path ||
    url.pathname.includes("..")
  ) {
    throw new AppError(400, "VALIDATION_ERROR", "Path tidak valid", { path: "Path ditolak" });
  }
  return { hostKey: hostKey as ShopeeHostKey, host, path: url.pathname };
}

export function shopeeLogValues(row: {
  ownerId: string;
  accountId: string;
  label: string;
  asal: string;
  metode: string;
  host: string;
  path: string;
  statusHttp: number | null;
  durasiMs: number;
  kodeError: string | null;
}): unknown[] {
  return [row.ownerId, row.accountId, row.label, row.asal, row.metode, row.host, row.path, row.statusHttp, row.durasiMs, row.kodeError];
}

export async function logShopeeCall(row: {
  ownerId: string;
  accountId: string;
  label: string;
  asal: string;
  metode: string;
  host: string;
  path: string;
  statusHttp: number | null;
  durasiMs: number;
  kodeError: string | null;
}): Promise<void> {
  const values = shopeeLogValues(row);
  const { q } = await import("./db.server.ts");
  await q(
    `insert into log_panggilan_api
      (owner_id, koneksi_id, nama_koneksi, asal, metode, host, path, status_http, durasi_ms, kode_error)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    values,
  );
  try {
    const { catatGalat } = await import("@/lib/koneksi/galat.server");
    await catatGalat({
      sumber: "shopee",
      refId: row.accountId,
      asal: row.asal,
      endpoint: row.path,
      httpStatus: row.statusHttp,
      kode: row.kodeError,
    });
  } catch {
    /* log galat tidak mengubah hasil panggilan */
  }
}

export async function assertShopeeHourlyLimit(accountId: string): Promise<void> {
  const { q } = await import("./db.server.ts");
  const rows = await q<{ n: number }>(
    `select count(*)::int as n from log_panggilan_api
     where koneksi_id = $1 and asal = 'shopee' and waktu > now() - interval '1 hour'`,
    [accountId],
  );
  if ((rows[0]?.n ?? 0) >= 120) {
    throw new AppError(429, "RATE_LIMITED", "Terlalu banyak permintaan. Coba lagi nanti.");
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function shopeeCodeOf(body: unknown, json: boolean): number | "NON_JSON" | null {
  if (!json) return "NON_JSON";
  const code = asRecord(body)?.code;
  if (typeof code === "number" && Number.isFinite(code)) return code;
  if (typeof code === "string" && /^-?\d+$/.test(code.trim())) return Number(code.trim());
  return null;
}

function shopeeMsgOf(body: unknown): string {
  const rec = asRecord(body);
  const msg = typeof rec?.msg === "string" ? rec.msg : typeof rec?.message === "string" ? rec.message : "";
  return publicDetail({ httpStatus: 0, shopeeCode: null, shopeeMsg: msg }).shopeeMsg;
}

function normalizeMethod(raw: string): string {
  const metode = raw.trim().toUpperCase();
  if (!METHODS.has(metode)) {
    throw new AppError(400, "VALIDATION_ERROR", "Metode tidak valid", {
      metode: "GET, POST, PUT, PATCH, atau DELETE",
    });
  }
  return metode;
}

function queryPairs(raw: unknown): Array<[string, string]> {
  if (raw == null) return [];
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new AppError(400, "VALIDATION_ERROR", "Query tidak valid", { query: "Objek" });
  }
  const pairs: Array<[string, string]> = [];
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^[\w.-]{1,64}$/.test(key)) {
      throw new AppError(400, "VALIDATION_ERROR", "Query tidak valid", { query: "Nama parameter ditolak" });
    }
    if (value == null) continue;
    const text =
      typeof value === "string" || typeof value === "number" || typeof value === "boolean"
        ? String(value)
        : JSON.stringify(value);
    if (text.length > 2000 || /[\r\n]/.test(text)) {
      throw new AppError(400, "VALIDATION_ERROR", "Query tidak valid", { query: "Nilai ditolak" });
    }
    pairs.push([key, text]);
  }
  return pairs;
}

function bodyText(raw: unknown, metode: string): string | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (metode === "GET") {
    throw new AppError(400, "VALIDATION_ERROR", "GET tidak membawa body", { body: "Kosongkan body untuk GET" });
  }
  if (typeof raw === "string") {
    if (raw.length > 1_000_000) throw new AppError(400, "VALIDATION_ERROR", "Body terlalu besar", { body: "Maksimal 1 MB" });
    return raw;
  }
  if (typeof raw === "object") return JSON.stringify(raw);
  throw new AppError(400, "VALIDATION_ERROR", "Body tidak valid", { body: "Objek, array, atau string JSON" });
}

function extraHeaders(raw: unknown): Record<string, string> {
  if (raw == null) return {};
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Objek nama ke nilai" });
  }
  const entries = Object.entries(raw as Record<string, unknown>);
  if (entries.length > 10) {
    throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Maksimal 10" });
  }
  const out: Record<string, string> = {};
  for (const [name, value] of entries) {
    if (!/^[A-Za-z0-9-]{1,64}$/.test(name)) {
      throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Nama header ditolak" });
    }
    if (BLOCKED_HEADERS.has(name.toLowerCase())) continue;
    const text = String(value ?? "");
    if (text.length > 200 || /[\r\n]/.test(text)) {
      throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Nilai ditolak" });
    }
    out[name] = text;
  }
  return out;
}

async function readLimited(response: Response, max = READ_MAX): Promise<{ text: string; terpotong: boolean }> {
  if (!response.body) {
    const text = await response.text();
    return text.length > max ? { text: text.slice(0, max), terpotong: true } : { text, terpotong: false };
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let terpotong = false;
  while (true) {
    const step = await reader.read();
    if (step.done) break;
    const value = step.value;
    if (!value?.byteLength) continue;
    if (size + value.byteLength > max) {
      chunks.push(value.subarray(0, Math.max(0, max - size)));
      terpotong = true;
      await reader.cancel().catch(() => undefined);
      break;
    }
    chunks.push(value);
    size += value.byteLength;
  }
  const merged = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0));
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: new TextDecoder().decode(merged), terpotong };
}

function presentBody(text: string, contentType: string | null, utuh: boolean): { body: unknown; json: boolean } {
  const trimmed = text.trim();
  const looksJson = (contentType ?? "").toLowerCase().includes("json") || trimmed.startsWith("{") || trimmed.startsWith("[");
  if (looksJson && trimmed) {
    try {
      return { body: JSON.parse(trimmed) as unknown, json: true };
    } catch {
      /* teks */
    }
  }
  return { body: !utuh && text.length > TEXT_MAX ? text.slice(0, TEXT_MAX) : text, json: false };
}

export async function shopeeFetch(input: {
  cookie: string;
  hostKey: string;
  metode?: string;
  path: string;
  query?: unknown;
  body?: unknown;
  header?: unknown;
  timeoutMs?: number;
  /** Batas byte isi. Default 2 MB. CSV klik butuh lebih besar. */
  batasByte?: number;
  /** Jangan potong teks non-JSON ke 200 ribu karakter. */
  utuh?: boolean;
  accept?: string;
  /** Ikuti satu redirect HTTPS. Cookie hanya ikut ke host Shopee. */
  ikutRedirect?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<ShopeeCallResult> {
  const metode = normalizeMethod(input.metode ?? "GET");
  const target = assertShopeeTarget(input.hostKey, input.path);
  const payload = bodyText(input.body, metode);
  const url = new URL(`https://${target.host}${target.path}`);
  for (const [key, value] of queryPairs(input.query)) url.searchParams.append(key, value);
  if (url.hostname !== target.host || url.protocol !== "https:") {
    throw new AppError(400, "VALIDATION_ERROR", "Host tidak diizinkan", { host: "Host ditolak" });
  }
  const headers = { ...extraHeaders(input.header), ...buildShopeeHeaders(input.cookie, target.host, payload !== undefined) };
  if (input.accept) headers.Accept = input.accept;
  const endpoint = `${metode} ${target.path}`;
  const fetchImpl = input.fetchImpl ?? fetch;
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: metode,
      headers,
      body: payload,
      redirect: "manual",
      signal: AbortSignal.timeout(input.timeoutMs ?? 30_000),
    });
    let hop = 0;
    while (input.ikutRedirect && hop < 3 && response.status >= 300 && response.status < 400) {
      const loc = response.headers.get("location");
      if (!loc) break;
      const next = new URL(loc, url);
      if (next.protocol !== "https:") break;
      const host = next.hostname;
      const sama =
        host === target.host ||
        host.endsWith(".shopee.co.id") ||
        host.endsWith(".shopeemobile.com") ||
        host.endsWith(".shopee.io");
      response = await fetchImpl(next, {
        method: "GET",
        headers: sama ? headers : { Accept: input.accept ?? "*/*", "User-Agent": SHOPEE_UA },
        redirect: "manual",
        signal: AbortSignal.timeout(input.timeoutMs ?? 30_000),
      });
      hop += 1;
    }
  } catch (err) {
    const aborted = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    const detail = publicSafe({ endpoint, httpStatus: 0, shopeeCode: null, shopeeMsg: "" });
    if (aborted) {
      throw new AppError(504, "SOURCE_TIMEOUT", "Shopee tidak menjawab dalam 30 detik.", undefined, toProbe(detail));
    }
    throw new AppError(502, "SHOPEE_UNAVAILABLE", "Shopee sedang tidak bisa dihubungi.", undefined, toProbe(detail));
  }
  const contentType = response.headers.get("content-type");
  let text = "";
  let terpotong = false;
  try {
    const read = await readLimited(response, input.batasByte && input.batasByte > 0 ? input.batasByte : READ_MAX);
    text = read.text;
    terpotong = read.terpotong;
  } catch {
    text = "";
  }
  const parsed = presentBody(text, contentType, Boolean(input.utuh));
  const shopeeCode = shopeeCodeOf(parsed.body, parsed.json);
  const detail = publicSafe({
    endpoint,
    httpStatus: response.status,
    shopeeCode,
    shopeeMsg: parsed.json ? shopeeMsgOf(parsed.body) : "",
  });
  const expired = response.status === 401 || response.status === 403 || shopeeCode === 30001;
  return {
    httpStatus: response.status,
    header: { "content-type": contentType },
    body: parsed.body,
    detail,
    expired,
    limited: response.status === 429,
    terpotong,
  };
}

function publicSafe(detail: ShopeeCallDetail): ShopeeCallDetail {
  const safe = publicDetail({ httpStatus: detail.httpStatus, shopeeCode: detail.shopeeCode, shopeeMsg: detail.shopeeMsg });
  return { endpoint: detail.endpoint, httpStatus: safe.httpStatus, shopeeCode: safe.shopeeCode, shopeeMsg: safe.shopeeMsg };
}

function toProbe(detail: ShopeeCallDetail): ShopeeDetail {
  return { httpStatus: detail.httpStatus, shopeeCode: detail.shopeeCode, shopeeMsg: detail.shopeeMsg };
}

export async function markShopeeExpired(accountId: string): Promise<void> {
  const { q } = await import("./db.server.ts");
  await q(
    `update affiliate_accounts
     set token_status = 'kedaluwarsa', last_error_code = 'TOKEN_EXPIRED', token_checked_at = now(), updated_at = now()
     where id = $1 and deleted_at is null`,
    [accountId],
  );
}
