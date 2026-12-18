import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { AppError } from "@/lib/affiliate/config.server";
import { decryptToken, encryptToken } from "@/lib/affiliate/crypto.server";
import { q } from "@/lib/affiliate/db.server";
import { clickaduHost, TEMPLATES } from "./templates";
import { kunciHeaderGalaksion, putusanAuth } from "./galaksion.server";

export { kunciHeaderGalaksion, putusanAuth };

const BLOCKED_HEADERS = new Set([
  "authorization",
  "proxy-authorization",
  "cookie",
  "host",
  "content-length",
  "transfer-encoding",
  "connection",
]);

export type KoneksiRow = {
  id: string;
  owner_id: string;
  folder_id: string | null;
  nama: string;
  jenis: string;
  base_url: string;
  host: string;
  cara_kunci: "header" | "bearer" | "query" | "login";
  nama_param: string;
  kunci_enc: string;
  kunci_hint: string;
  path_diizinkan: string[];
  path_cek: string | null;
  boleh_tulis: boolean;
  header_tambahan: Record<string, string>;
  batas_per_jam: number;
  status: string;
  error_terakhir: string | null;
  login_path?: string | null;
  token_path?: string | null;
  akun_enc?: string | null;
  akun_hint?: string | null;
  sandi_enc?: string | null;
  sesi_token_enc?: string | null;
  sesi_token_hingga?: string | Date | null;
};

export type CallOk = {
  statusHttp: number;
  headerAman: { contentType: string | null };
  data: unknown;
  dipotong: boolean;
  host: string;
  path: string;
};

function pathRejected(): never {
  throw new AppError(400, "KONEKSI_PATH_DITOLAK", "Path tidak diizinkan untuk koneksi ini.");
}

function hostRejected(): never {
  throw new AppError(400, "KONEKSI_HOST_DITOLAK", "Alamat API ditolak (bukan https, IP privat/lokal, IP langsung, atau host tidak cocok).");
}

export function assertSafePath(path: string): string {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) pathRejected();
  const lower = path.toLowerCase();
  if (
    path.includes("..") ||
    path.includes("//") ||
    path.includes("\\") ||
    path.includes("@") ||
    path.includes("?") ||
    path.includes("#") ||
    path.includes(" ") ||
    /[\u0000-\u001f]/.test(path) ||
    lower.includes("%2e") ||
    lower.includes("%2f") ||
    lower.includes("%5c") ||
    /^[a-z][a-z0-9+.-]*:/i.test(path) ||
    path.includes("://")
  ) {
    pathRejected();
  }
  if (path.includes("{")) {
    const concrete = path.replace(/\{id\}/g, "0");
    if (concrete.includes("{") || concrete.includes("}")) pathRejected();
    if (!/\{id\}/.test(path)) pathRejected();
    const ids = path.match(/\{id\}/g) ?? [];
    if (ids.length && !path.split("/").every((part) => part !== "{id}" || true)) pathRejected();
  }
  return path;
}

export function assertIdSegments(path: string): void {
  for (const part of path.split("/")) {
    if (part.startsWith("{") || part.endsWith("}")) pathRejected();
    if (/^\d+$/.test(part) || part === "") continue;
  }
}

export function pathMatches(path: string, prefixes: string[]): string | null {
  const bare = path.split("?")[0] ?? path;
  for (const prefix of prefixes) {
    if (prefix === "*") return bare;
    if (bare === prefix) return prefix;
    const boundary = prefix.endsWith("/") ? prefix : `${prefix}/`;
    if (bare.startsWith(boundary)) return prefix;
  }
  return null;
}

function ipv4Private(ip: string): boolean {
  const parts = ip.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const a = parts[0] ?? 0;
  const b = parts[1] ?? 0;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

function ipPrivate(address: string): boolean {
  const ip = address.toLowerCase();
  if (ip.startsWith("::ffff:")) {
    const v4 = ip.slice(7);
    return isIP(v4) === 4 ? ipv4Private(v4) : true;
  }
  if (isIP(ip) === 4) return ipv4Private(ip);
  if (ip === "::" || ip === "::1") return true;
  if (ip.startsWith("fc") || ip.startsWith("fd")) return true;
  if (ip.startsWith("fe80:") || ip.startsWith("fe8") || ip.startsWith("fe9") || ip.startsWith("fea") || ip.startsWith("feb")) return true;
  return false;
}

export function assertBaseUrl(raw: string): { baseUrl: string; host: string } {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    hostRejected();
  }
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) hostRejected();
  if (url.port && url.port !== "443") hostRejected();
  const host = url.hostname.toLowerCase();
  if (!host || host.includes(":") || isIP(host) !== 0) hostRejected();
  if (!/^[a-z0-9.-]+$/.test(host) || host.startsWith(".") || host.endsWith(".")) hostRejected();
  const baseUrl = url.origin + (url.pathname === "/" ? "" : url.pathname.replace(/\/$/, ""));
  return { baseUrl, host };
}

export async function assertPublicHost(host: string): Promise<void> {
  if (isIP(host) !== 0) hostRejected();
  let records: { address: string }[];
  try {
    records = await lookup(host, { all: true });
  } catch {
    hostRejected();
  }
  if (records.length === 0 || records.some((row) => ipPrivate(row.address))) hostRejected();
}

export function composeUrl(input: {
  baseUrl: string;
  host: string;
  path: string;
  prefixes: string[];
  query?: Record<string, string | number | boolean | Array<string | number | boolean>>;
  secret?: string;
  caraKunci?: "header" | "bearer" | "query" | "login";
  namaParam?: string;
  bebasPath?: boolean;
}): URL {
  const path = assertSafePath(input.path);
  const matched = input.bebasPath ? path : pathMatches(path, input.prefixes);
  if (!matched) pathRejected();
  const base = new URL(input.baseUrl);
  const basePath = base.pathname.replace(/\/$/, "");
  const url = new URL(`${basePath}${path}`, input.baseUrl);
  const query = input.query ?? {};
  for (const [key, value] of Object.entries(query)) {
    if ((input.caraKunci === "query" || input.caraKunci === "login") && input.namaParam && key.toLowerCase() === input.namaParam.toLowerCase()) continue;
    if (!/^[A-Za-z0-9_[\]-]{1,64}$/.test(key)) pathRejected();
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) url.searchParams.append(key, String(item));
  }
  if (input.caraKunci === "query" && input.secret && input.namaParam) {
    url.searchParams.delete(input.namaParam);
    url.searchParams.append(input.namaParam, input.secret);
  }
  if (
    url.protocol !== "https:" ||
    url.hostname !== input.host ||
    (url.port !== "" && url.port !== "443") ||
    url.username !== "" ||
    url.password !== ""
  ) {
    if (url.hostname !== input.host || url.protocol !== "https:") hostRejected();
    pathRejected();
  }
  if (!input.bebasPath) {
    const prefixPath = `${basePath}${matched.startsWith("/") ? matched : `/${matched}`}`;
    const child = prefixPath.endsWith("/") ? prefixPath : `${prefixPath}/`;
    if (url.pathname !== prefixPath && !url.pathname.startsWith(child)) pathRejected();
  }
  if (/%5b/i.test(url.search)) {
    url.search = url.search.replace(/%5B/gi, "[").replace(/%5D/gi, "]");
  }
  return url;
}

function assertDigitIds(path: string): void {
  for (const part of path.split("/")) {
    if (part.includes("{") || part.includes("}")) pathRejected();
  }
}

function jsonHeaderWajib(row: KoneksiRow): boolean {
  if (row.cara_kunci === "login" || row.jenis === "galaksion") return true;
  return TEMPLATES[row.jenis]?.wajibJsonHeader === true;
}

export function sourceErrorLine(status: number, data: unknown): string {
  const code =
    status === 401 || status === 403
      ? "SOURCE_AUTH_FAILED"
      : status === 429
        ? "SOURCE_RATE_LIMITED"
        : status >= 500
          ? "SOURCE_UNAVAILABLE"
          : `SOURCE_HTTP_${status}`;
  const text = safeSourceText(data);
  const line = text ? `${code}: ${text}` : code;
  return line.slice(0, 180);
}

function safeSourceText(data: unknown): string {
  let raw = "";
  if (typeof data === "string") {
    const trimmed = data.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        return safeSourceText(JSON.parse(trimmed) as unknown);
      } catch {
        raw = trimmed;
      }
    } else raw = trimmed;
  } else if (Array.isArray(data)) {
    const first = data.find((item) => typeof item === "string");
    raw = typeof first === "string" ? first : "";
  } else if (data && typeof data === "object") {
    const rec = data as Record<string, unknown>;
    const cand = rec.message ?? rec.error ?? rec.detail ?? rec.title ?? rec.msg ?? rec.reason ?? rec.errors;
    if (typeof cand === "string") raw = cand;
    else if (Array.isArray(cand)) raw = safeSourceText(cand);
    else if (cand && typeof cand === "object") {
      const nested = cand as Record<string, unknown>;
      if (typeof nested.message === "string") raw = nested.message;
      else if (typeof nested.error === "string") raw = nested.error;
    }
  }
  raw = raw.replace(/[\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim();
  if (!raw || /<!doctype|<html/i.test(raw)) return "";
  raw = raw.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "••••");
  raw = raw.replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "••••");
  raw = raw.replace(/\b[A-Za-z0-9_+/=-]{24,}\b/g, "••••");
  raw = raw.replace(/(password|token|authorization|x-auth-token|api[_-]?key)\s*[:=]\s*\S+/gi, "$1 ••••");
  if (raw.length > 140) raw = `${raw.slice(0, 137)}…`;
  return raw;
}

export function maskSecret(text: string, secret: string, hint: string): string {
  if (!secret) return text;
  const token = `••••${hint}`;
  let out = text.split(secret).join(token);
  const encoded = encodeURIComponent(secret);
  if (encoded && encoded !== secret) out = out.split(encoded).join(token);
  return out;
}

async function countRecent(koneksiId: string): Promise<number> {
  const rows = await q<{ n: number }>(
    `select count(*)::int as n from log_panggilan_api where koneksi_id = $1 and waktu > now() - interval '1 hour'`,
    [koneksiId],
  );
  return rows[0]?.n ?? 0;
}

export async function writeCallLog(row: {
  ownerId: string;
  koneksiId: string;
  nama: string;
  asal: string;
  metode: string;
  host: string;
  path: string;
  statusHttp: number | null;
  durasiMs: number;
  kodeError: string | null;
}): Promise<void> {
  await q(
    `insert into log_panggilan_api
      (owner_id, koneksi_id, nama_koneksi, asal, metode, host, path, status_http, durasi_ms, kode_error)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [row.ownerId, row.koneksiId, row.nama, row.asal, row.metode, row.host, row.path, row.statusHttp, row.durasiMs, row.kodeError],
  );
  try {
    const { catatGalat } = await import("./galat.server");
    await catatGalat({
      sumber: "koneksi",
      refId: row.koneksiId,
      asal: row.asal,
      endpoint: row.path,
      httpStatus: row.statusHttp,
      kode: row.kodeError,
    });
  } catch {
    /* log galat tidak mengubah hasil panggilan */
  }
}

function applyCallerHeaders(headers: Headers, raw: unknown, keyName: string) {
  if (raw == null) return;
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Objek nama ke nilai" });
  }
  const entries = Object.entries(raw as Record<string, unknown>);
  if (entries.length > 10) {
    throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Maksimal 10" });
  }
  const key = keyName.toLowerCase();
  for (const [name, value] of entries) {
    if (!/^[A-Za-z0-9-]{1,64}$/.test(name)) {
      throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Nama header ditolak" });
    }
    const text = String(value ?? "");
    if (text.length > 200 || /[\r\n]/.test(text)) {
      throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Nilai terlalu panjang atau berisi baris baru" });
    }
    const lower = name.toLowerCase();
    if (BLOCKED_HEADERS.has(lower) || lower === key) continue;
    headers.set(name, text);
  }
}

function decodePart(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, " "));
  } catch {
    pathRejected();
  }
}

export function splitPathQuery(raw: string): { path: string; query: Record<string, string> } {
  if (typeof raw !== "string") pathRejected();
  const q = raw.indexOf("?");
  const hash = raw.indexOf("#");
  if (hash >= 0 && (q < 0 || hash < q)) pathRejected();
  const path = q >= 0 ? raw.slice(0, q) : raw;
  const search = q >= 0 ? raw.slice(q + 1, hash > q ? hash : undefined) : "";
  const query: Record<string, string> = {};
  if (!search) return { path, query };
  for (const part of search.split("&")) {
    if (!part) continue;
    const eq = part.indexOf("=");
    const key = decodePart(eq < 0 ? part : part.slice(0, eq));
    const value = decodePart(eq < 0 ? "" : part.slice(eq + 1));
    if (!key || /[\r\n]/.test(key) || /[\r\n]/.test(value)) pathRejected();
    if (query[key] == null) query[key] = value;
  }
  return { path, query };
}

function asRec(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function dig(data: unknown, path: string): unknown {
  let cur: unknown = data;
  for (const part of path.split(".")) {
    const rec = asRec(cur);
    if (!rec || !(part in rec)) return undefined;
    cur = rec[part];
  }
  return cur;
}

function expiryFrom(rec: Record<string, unknown>): Date | null {
  for (const key of ["expiresIn", "expireIn", "ttl", "expire"]) {
    const n = Number(rec[key]);
    if (Number.isFinite(n) && n > 0 && n < 1_000_000_000) return new Date(Date.now() + n * 1000);
  }
  const exp = rec.expires ?? rec.expiredAt ?? rec.expireAt;
  if (typeof exp === "number" && Number.isFinite(exp)) {
    if (exp > 1e12) return new Date(exp);
    if (exp > 1e9) return new Date(exp * 1000);
    if (exp > 0 && exp < 1e9) return new Date(Date.now() + exp * 1000);
  }
  if (typeof exp === "string" && exp.trim()) {
    const parsed = Date.parse(exp);
    if (Number.isFinite(parsed)) return new Date(parsed);
  }
  return null;
}

export function extractSessionToken(data: unknown, tokenPath?: string | null): { token: string; until: Date | null } | null {
  const listed = (tokenPath ?? "").split(",").map((part) => part.trim()).filter(Boolean);
  const defaults = ["token", "authToken", "data.token"];
  const paths = [...listed, ...defaults.filter((path) => !listed.includes(path))];
  let token = "";
  for (const path of paths) {
    const value = dig(data, path);
    if (typeof value === "string" && value.trim()) {
      token = value.trim();
      break;
    }
  }
  if (!token) return null;
  const rec = asRec(data);
  const nested = asRec(rec?.data);
  const until = (rec ? expiryFrom(rec) : null) ?? (nested ? expiryFrom(nested) : null);
  return { token, until };
}

function maskAll(text: string, parts: Array<{ secret: string; hint: string }>): string {
  let out = text;
  const seen = new Set<string>();
  for (const part of parts) {
    if (!part.secret || part.secret.length < 3 || seen.has(part.secret)) continue;
    seen.add(part.secret);
    out = maskSecret(out, part.secret, part.hint);
  }
  return out;
}

async function markAuthFailed(row: KoneksiRow) {
  await q(
    `update koneksi_api set status='kedaluwarsa', dicek_pada=now(), error_terakhir='SOURCE_AUTH_FAILED', sesi_token_enc=null, sesi_token_hingga=null where id=$1`,
    [row.id],
  );
  row.sesi_token_enc = null;
  row.sesi_token_hingga = null;
  row.status = "kedaluwarsa";
  row.error_terakhir = "SOURCE_AUTH_FAILED";
}

async function pulihkanSesi(row: KoneksiRow) {
  if (row.status !== "kedaluwarsa" && row.error_terakhir !== "SOURCE_AUTH_FAILED") return;
  await q(`update koneksi_api set status='valid', dicek_pada=now(), error_terakhir=null where id=$1`, [row.id]);
  row.status = "valid";
  row.error_terakhir = null;
}

async function clearSession(row: KoneksiRow) {
  await q(`update koneksi_api set sesi_token_enc=null, sesi_token_hingga=null where id=$1`, [row.id]);
  row.sesi_token_enc = null;
  row.sesi_token_hingga = null;
}

type CallAsal = "mcp" | "ui_cek" | "tarik" | "aksi" | "cron" | "otomatis";

async function readCachedToken(row: KoneksiRow): Promise<string | null> {
  if (!row.sesi_token_enc) return null;
  if (row.sesi_token_hingga) {
    const until = new Date(row.sesi_token_hingga).getTime();
    if (!Number.isFinite(until) || until <= Date.now() + 15_000) return null;
  }
  try {
    return decryptToken(row.sesi_token_enc);
  } catch {
    return null;
  }
}

async function loginHost(input: { row: KoneksiRow; asal: CallAsal; ownerId: string; simpanSesi: boolean }): Promise<string> {
  const row = input.row;
  const loginPath = String(row.login_path ?? "").trim();
  if (!loginPath) throw new AppError(400, "VALIDATION_ERROR", "Path login belum diisi", { loginPath: "Wajib untuk cara kunci login" });
  assertSafePath(loginPath);
  if (!row.akun_enc || !row.sandi_enc) throw new AppError(400, "TOKEN_INVALID", "Kunci tidak valid.");
  let email = "";
  let password = "";
  try {
    email = decryptToken(row.akun_enc);
    password = decryptToken(row.sandi_enc);
  } catch {
    throw new AppError(400, "TOKEN_INVALID", "Kunci tidak valid.");
  }
  const url = new URL(`https://${row.host}${loginPath}`);
  if (url.protocol !== "https:" || url.hostname !== row.host || url.username || url.password || (url.port && url.port !== "443")) {
    hostRejected();
  }
  await assertPublicHost(url.hostname);
  const recent = await countRecent(row.id);
  if (input.asal !== "mcp" && recent >= row.batas_per_jam) throw new AppError(429, "RATE_LIMITED", "Terlalu banyak permintaan. Coba lagi nanti.");
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  const headers = new Headers({ Accept: "application/json", "Content-Type": "application/json" });
  if (row.jenis === "galaksion") kunciHeaderGalaksion(headers, null);
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      redirect: "error",
      headers,
      body: JSON.stringify({ email, password }),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    const aborted = err instanceof Error && err.name === "AbortError";
    await writeCallLog({
      ownerId: input.ownerId,
      koneksiId: row.id,
      nama: row.nama,
      asal: input.asal,
      metode: "POST",
      host: url.hostname,
      path: url.pathname,
      statusHttp: null,
      durasiMs: Date.now() - started,
      kodeError: aborted ? "SOURCE_TIMEOUT" : "SOURCE_UNAVAILABLE",
    });
    if (aborted) throw new AppError(504, "SOURCE_TIMEOUT", "API tujuan tidak menjawab dalam 15 detik.");
    throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
  }
  clearTimeout(timer);
  const { text } = await readLimited(response);
  let data: unknown = null;
  if (response.headers.get("content-type")?.includes("json")) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      data = null;
    }
  }
  const kode =
    response.status === 401 || response.status === 403
      ? "SOURCE_AUTH_FAILED"
      : response.status >= 500
        ? "SOURCE_UNAVAILABLE"
        : response.status >= 400
          ? `HTTP_${response.status}`
          : null;
  await writeCallLog({
    ownerId: input.ownerId,
    koneksiId: row.id,
    nama: row.nama,
    asal: input.asal,
    metode: "POST",
    host: url.hostname,
    path: url.pathname,
    statusHttp: response.status,
    durasiMs: Date.now() - started,
    kodeError: kode,
  });
  if (response.status === 401 || response.status === 403) {
    if (input.simpanSesi) await markAuthFailed(row);
    throw new AppError(422, "SOURCE_AUTH_FAILED", "API tujuan menolak kunci.");
  }
  if (!response.ok) {
    if (response.status === 429) throw new AppError(429, "SOURCE_RATE_LIMITED", "API tujuan membatasi permintaan.");
    const err = new AppError(response.status >= 500 ? 502 : 422, response.status >= 500 ? "SOURCE_UNAVAILABLE" : `SOURCE_HTTP_${response.status}`, "API tujuan tidak bisa dihubungi.");
    (err as AppError & { sourceStatus?: number }).sourceStatus = response.status;
    throw err;
  }
  const picked = extractSessionToken(data, row.token_path);
  if (!picked) {
    if (input.simpanSesi) await markAuthFailed(row);
    throw new AppError(422, "SOURCE_AUTH_FAILED", "API tujuan menolak kunci.");
  }
  if (input.simpanSesi) {
    const enc = encryptToken(picked.token);
    await q(`update koneksi_api set sesi_token_enc=$2, sesi_token_hingga=$3 where id=$1`, [
      row.id,
      enc,
      picked.until,
    ]);
    row.sesi_token_enc = enc;
    row.sesi_token_hingga = picked.until;
  }
  return picked.token;
}

export async function panggilKoneksi(input: {
  row: KoneksiRow;
  secret: string;
  metode: string;
  path: string;
  query?: Record<string, string | number | boolean | Array<string | number | boolean>>;
  body?: unknown;
  header?: unknown;
  asal: CallAsal;
  basis?: "adv" | "ssp";
  ownerId: string;
  skipStatus?: boolean;
  bebasPath?: boolean;
}): Promise<CallOk> {
  if (input.row.jenis === "shopee") {
    throw new AppError(400, "VALIDATION_ERROR", "Jenis koneksi ini tidak bisa dipanggil.", { jenis: "Tidak didukung." });
  }
  const metode = input.metode.toUpperCase();
  if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(metode)) {
    throw new AppError(400, "VALIDATION_ERROR", "Metode tidak valid", { metode: "GET, POST, PUT, PATCH, atau DELETE" });
  }
  if (metode === "GET" && input.body !== undefined) {
    throw new AppError(400, "VALIDATION_ERROR", "GET tidak membawa body", { body: "Kosongkan body untuk GET" });
  }
  const split = splitPathQuery(input.path);
  const callPath = split.path;
  const query = { ...split.query, ...(input.query ?? {}) };
  if (input.basis != null && input.row.jenis !== "clickadu") {
    throw new AppError(400, "VALIDATION_ERROR", "Basis hanya untuk Clickadu", { basis: "Hanya Clickadu" });
  }
  let baseUrl = input.row.base_url;
  let host = input.row.host;
  let prefixes = input.row.path_diizinkan;
  if (input.row.jenis === "clickadu" && input.bebasPath) {
    if (input.basis != null && input.basis !== "adv" && input.basis !== "ssp") {
      throw new AppError(400, "VALIDATION_ERROR", "Basis Clickadu tidak valid", { basis: "adv atau ssp" });
    }
    const basis = input.basis ?? (input.row.host === "ssp.clickadu.com" ? "ssp" : "adv");
    const picked = clickaduHost(basis);
    if (picked.host !== "ssp.clickadu.com" && picked.host !== "adv.clickadu.com") hostRejected();
    baseUrl = picked.baseUrl;
    host = picked.host;
    prefixes = [];
  } else if (input.row.jenis === "clickadu") {
    if (input.basis != null && input.basis !== "adv" && input.basis !== "ssp") {
      throw new AppError(400, "VALIDATION_ERROR", "Basis Clickadu tidak valid", { basis: "adv atau ssp" });
    }
    const adv = clickaduHost("adv");
    const ssp = clickaduHost("ssp");
    const onAdv = pathMatches(callPath, adv.paths) != null;
    const onSsp = pathMatches(callPath, ssp.paths) != null;
    if (onAdv === onSsp) pathRejected();
    const basis = onSsp ? "ssp" : "adv";
    if (input.basis && input.basis !== basis) pathRejected();
    const picked = basis === "ssp" ? ssp : adv;
    if (picked.host !== "ssp.clickadu.com" && picked.host !== "adv.clickadu.com") hostRejected();
    baseUrl = picked.baseUrl;
    host = picked.host;
    prefixes = picked.paths;
  }
  if (callPath.includes("{id}") && !input.bebasPath) {
    throw new AppError(400, "KONEKSI_PATH_DITOLAK", "Path tidak diizinkan untuk koneksi ini.");
  }
  for (const part of callPath.split("/")) {
    if (part !== "" && /^\d+$/.test(part) === false && part.includes("%")) pathRejected();
  }
  const url = composeUrl({
    baseUrl,
    host,
    path: callPath,
    prefixes,
    query,
    secret: input.row.cara_kunci === "query" ? input.secret : undefined,
    caraKunci: input.row.cara_kunci,
    namaParam: input.row.nama_param,
    bebasPath: input.bebasPath,
  });
  if (input.row.jenis === "clickadu") {
    if (url.hostname !== "adv.clickadu.com" && url.hostname !== "ssp.clickadu.com") hostRejected();
    if (!input.bebasPath) {
      const parts = callPath.split("/").filter(Boolean);
      if (parts[0] === "v2" && parts[1] === "campaigns" && parts[2] && !/^\d+$/.test(parts[2])) pathRejected();
    }
    for (const part of url.pathname.split("/")) {
      if (part.includes("{")) pathRejected();
    }
  }
  await assertPublicHost(url.hostname);
  const login = input.row.cara_kunci === "login";
  const simpanSesi = !input.skipStatus;
  const veil: Array<{ secret: string; hint: string }> = [];
  if (!login && input.secret) veil.push({ secret: input.secret, hint: input.row.kunci_hint.trim() });
  if (login && input.row.akun_enc && input.row.sandi_enc) {
    try {
      veil.push({ secret: decryptToken(input.row.akun_enc), hint: (input.row.akun_hint ?? input.row.kunci_hint ?? "akun").toString().trim() || "akun" });
      veil.push({ secret: decryptToken(input.row.sandi_enc), hint: "sand" });
    } catch {
      /* samaran gagal tidak menghentikan panggilan */
    }
  }
  let authToken: string | null = null;
  if (login) {
    authToken = await readCachedToken(input.row);
    if (!authToken) authToken = await loginHost({ row: input.row, asal: input.asal, ownerId: input.ownerId, simpanSesi });
    veil.push({ secret: authToken, hint: "auth" });
  }
  const run = async (token: string | null): Promise<CallOk | "unauthorized"> => {
    const started = Date.now();
    const recent = await countRecent(input.row.id);
    if (input.asal !== "mcp" && recent >= input.row.batas_per_jam) {
      throw new AppError(429, "RATE_LIMITED", "Terlalu banyak permintaan. Coba lagi nanti.");
    }
    const headers = new Headers();
    headers.set("Accept", "application/json");
    const extra = input.row.header_tambahan ?? {};
    for (const [name, value] of Object.entries(extra)) {
      if (BLOCKED_HEADERS.has(name.toLowerCase())) continue;
      if (name.toLowerCase() === input.row.nama_param.toLowerCase()) continue;
      headers.set(name, value);
    }
    applyCallerHeaders(headers, input.header, input.row.nama_param);
    if (input.row.cara_kunci === "bearer") headers.set("Authorization", `Bearer ${input.secret}`);
    if (input.row.cara_kunci === "header") headers.set(input.row.nama_param, input.secret);
    if (login && token && input.row.jenis !== "galaksion") headers.set(input.row.nama_param, token);
    if (jsonHeaderWajib(input.row)) {
      headers.set("Accept", "application/json");
      headers.set("Content-Type", "application/json");
    } else if (input.body !== undefined && !headers.has("content-type")) {
      headers.set("Content-Type", "application/json");
    }
    if (input.row.jenis === "galaksion") kunciHeaderGalaksion(headers, token);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    let response: Response;
    try {
      response = await fetch(url, {
        method: metode,
        redirect: "error",
        headers,
        body: input.body === undefined || metode === "GET" ? undefined : JSON.stringify(input.body),
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timer);
      const aborted = err instanceof Error && err.name === "AbortError";
      const redirect = err instanceof Error && /redirect/i.test(err.name + err.message);
      const kode = aborted ? "SOURCE_TIMEOUT" : "SOURCE_UNAVAILABLE";
      await writeCallLog({
        ownerId: input.ownerId,
        koneksiId: input.row.id,
        nama: input.row.nama,
        asal: input.asal,
        metode,
        host: url.hostname,
        path: url.pathname,
        statusHttp: null,
        durasiMs: Date.now() - started,
        kodeError: kode,
      });
      if (aborted) throw new AppError(504, "SOURCE_TIMEOUT", "API tujuan tidak menjawab dalam 15 detik.");
      if (redirect) throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
      throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
    }
    clearTimeout(timer);
    const contentType = response.headers.get("content-type");
    const { text, cut } = await readLimited(response);
    const masked = maskAll(text, token ? [...veil, { secret: token, hint: "auth" }] : veil);
    const jsonType = Boolean(contentType?.toLowerCase().includes("json"));
    const looksJson = jsonType || /^\s*[{\[]/.test(masked);
    let data: unknown = masked.length > 100_000 ? masked.slice(0, 100_000) : masked;
    let dipotong = cut || masked.length > 100_000;
    if (looksJson && (jsonType || !cut)) {
      try {
        data = JSON.parse(masked) as unknown;
        if (!cut) dipotong = false;
      } catch {
        data = masked.slice(0, 100_000);
        dipotong = true;
      }
    }
    let kode: string | null = null;
    if (response.status === 401 || response.status === 403) kode = "SOURCE_AUTH_FAILED";
    else if (response.status === 429) kode = "SOURCE_RATE_LIMITED";
    else if (response.status >= 500) kode = "SOURCE_UNAVAILABLE";
    else if (response.status >= 400) kode = `HTTP_${response.status}`;
    await writeCallLog({
      ownerId: input.ownerId,
      koneksiId: input.row.id,
      nama: input.row.nama,
      asal: input.asal,
      metode,
      host: url.hostname,
      path: url.pathname,
      statusHttp: response.status,
      durasiMs: Date.now() - started,
      kodeError: kode,
    });
    const putusan = putusanAuth(input.row, response.status);
    if (putusan === "ulang") return "unauthorized";
    if (putusan === "tolak" && !input.skipStatus) {
      await markAuthFailed(input.row);
      throw new AppError(422, "SOURCE_AUTH_FAILED", "API tujuan menolak kunci.");
    }
    if (response.status === 429) {
      throw new AppError(429, "SOURCE_RATE_LIMITED", "API tujuan membatasi permintaan.");
    }
    if (response.status >= 500 || (response.status >= 300 && response.status < 400)) {
      const err = new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
      (err as AppError & { sourceStatus?: number }).sourceStatus = response.status;
      throw err;
    }
    return {
      statusHttp: response.status,
      headerAman: { contentType },
      data,
      dipotong,
      host: url.hostname,
      path: url.pathname,
    };
  };
  const first = await run(authToken);
  if (first !== "unauthorized") {
    if (simpanSesi && input.row.jenis === "galaksion" && first.statusHttp >= 200 && first.statusHttp < 300) await pulihkanSesi(input.row);
    return first;
  }
  if (simpanSesi) await clearSession(input.row);
  const fresh = await loginHost({ row: input.row, asal: input.asal, ownerId: input.ownerId, simpanSesi });
  const second = await run(fresh);
  if (second === "unauthorized") {
    if (simpanSesi) await markAuthFailed(input.row);
    throw new AppError(422, "SOURCE_AUTH_FAILED", "API tujuan menolak kunci.");
  }
  if (simpanSesi && input.row.jenis === "galaksion" && second.statusHttp >= 200 && second.statusHttp < 300) await pulihkanSesi(input.row);
  return second;
}

async function readLimited(response: Response): Promise<{ text: string; cut: boolean }> {
  const reader = response.body?.getReader();
  if (!reader) return { text: "", cut: false };
  const chunks: Uint8Array[] = [];
  let total = 0;
  let cut = false;
  const cap = 2_000_000;
  while (true) {
    const step = await reader.read();
    if (step.done) break;
    const value = step.value;
    if (total + value.byteLength > cap) {
      chunks.push(value.subarray(0, cap - total));
      cut = true;
      await reader.cancel();
      break;
    }
    chunks.push(value);
    total += value.byteLength;
  }
  const buf = new Uint8Array(total > cap ? cap : chunks.reduce((n, c) => n + c.byteLength, 0));
  let offset = 0;
  for (const chunk of chunks) {
    buf.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: new TextDecoder().decode(buf), cut };
}

export function assertHeaderMap(raw: unknown): Record<string, string> {
  if (raw == null) return {};
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new AppError(400, "VALIDATION_ERROR", "Header tambahan tidak valid", { headerTambahan: "Objek nama ke nilai" });
  }
  const entries = Object.entries(raw as Record<string, unknown>);
  if (entries.length > 10) {
    throw new AppError(400, "VALIDATION_ERROR", "Header tambahan tidak valid", { headerTambahan: "Maksimal 10" });
  }
  const out: Record<string, string> = {};
  for (const [name, value] of entries) {
    if (!/^[A-Za-z0-9-]{1,64}$/.test(name) || BLOCKED_HEADERS.has(name.toLowerCase())) {
      throw new AppError(400, "VALIDATION_ERROR", "Header tambahan tidak valid", { headerTambahan: "Nama header ditolak" });
    }
    const text = String(value ?? "");
    if (text.length > 200 || /[\r\n]/.test(text)) {
      throw new AppError(400, "VALIDATION_ERROR", "Header tambahan tidak valid", { headerTambahan: "Nilai terlalu panjang" });
    }
    out[name] = text;
  }
  return out;
}
