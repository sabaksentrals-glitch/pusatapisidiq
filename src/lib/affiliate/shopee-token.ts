import { AppError, type ShopeeDetail } from "./config.server.ts";

const FORMAT_MSG = "Format cookie tidak dikenali. Pakai Export Header String atau JSON Cookie Editor.";
const SESSION_MSG = "Cookie bukan dari affiliate.shopee.co.id yang sedang login.";
const RAW_MAX = 200_000;
const HEADER_MAX = 32_768;

export type ProbeKind = "valid" | "kedaluwarsa" | "unavailable" | "limited";

export type ShopeeProbe = {
  kind: ProbeKind;
  detail: ShopeeDetail;
};

export function normalizeShopeeToken(raw: unknown): string {
  if (typeof raw !== "string") {
    if (raw && typeof raw === "object") return finish(fromParsed(raw));
    throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Token wajib diisi" });
  }
  const text = raw.replace(/^\uFEFF/, "").trim();
  if (!text) {
    throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Token wajib diisi" });
  }
  if (text.length > RAW_MAX) {
    throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Token terlalu besar" });
  }
  const header = text.startsWith("[") || text.startsWith("{") ? fromJson(text) : fromHeader(text);
  return finish(header);
}

function finish(header: string): string {
  if (header.length > HEADER_MAX) {
    throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Token terlalu besar" });
  }
  if (!hasSessionCookie(header)) {
    throw new AppError(400, "VALIDATION_ERROR", SESSION_MSG, { token: SESSION_MSG });
  }
  return header;
}

export function judgeShopeeResponse(status: number, text: string): ShopeeProbe {
  const httpStatus = Number.isFinite(status) ? Math.trunc(status) : 0;
  if (httpStatus === 401 || httpStatus === 403 || (httpStatus >= 300 && httpStatus < 400)) {
    return { kind: "kedaluwarsa", detail: publicDetail({ httpStatus, shopeeCode: null, shopeeMsg: "" }) };
  }
  if (httpStatus === 429) {
    return { kind: "limited", detail: publicDetail({ httpStatus, shopeeCode: null, shopeeMsg: "" }) };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    if (httpStatus === 200) {
      return { kind: "kedaluwarsa", detail: publicDetail({ httpStatus, shopeeCode: "NON_JSON", shopeeMsg: "" }) };
    }
    return { kind: "unavailable", detail: publicDetail({ httpStatus, shopeeCode: "NON_JSON", shopeeMsg: "" }) };
  }
  const body = asRecord(parsed);
  const code = codeOf(body?.code);
  const msg = typeof body?.msg === "string" ? body.msg : typeof body?.message === "string" ? body.message : "";
  const detail = publicDetail({ httpStatus, shopeeCode: code, shopeeMsg: msg });
  if (httpStatus !== 200) return { kind: "unavailable", detail };
  if (hasProfile(body)) return { kind: "valid", detail };
  return { kind: "kedaluwarsa", detail };
}

export function publicDetail(detail: ShopeeDetail): ShopeeDetail {
  let msg = detail.shopeeMsg.replace(/[\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim();
  if (/spc_|cookie\s*:/i.test(msg) || /[A-Za-z_][\w-]{0,32}=[^;\s]{6,}/.test(msg)) msg = "";
  if (msg.length > 80) msg = msg.slice(0, 80);
  const code = detail.shopeeCode;
  const shopeeCode = code === "NON_JSON" || code === null || (typeof code === "number" && Number.isFinite(code)) ? code : null;
  const httpStatus = Number.isFinite(detail.httpStatus) ? Math.trunc(detail.httpStatus) : 0;
  return { httpStatus, shopeeCode, shopeeMsg: msg };
}

function fromHeader(text: string): string {
  let value = text.trim();
  if (/^cookie:/i.test(value)) value = value.replace(/^cookie:\s*/i, "").trim();
  if (!/[\r\n]/.test(value)) return value;
  return value
    .split(/\r?\n+/)
    .map((line) => line.trim().replace(/;+\s*$/, ""))
    .filter(Boolean)
    .join("; ");
}

function fromJson(text: string): string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    badFormat();
  }
  return fromParsed(parsed);
}

function fromParsed(parsed: unknown): string {
  const cookies = new Map<string, string>();
  if (Array.isArray(parsed)) {
    let seen = false;
    for (const item of parsed) {
      if (!isCookieRow(item)) continue;
      seen = true;
      if (!domainOk(item.domain)) continue;
      pushCookie(cookies, item.name, item.value);
    }
    if (!seen) badFormat();
    return joinCookies(cookies);
  }
  const rec = asRecord(parsed);
  if (!rec) badFormat();
  if (isCookieRow(rec)) {
    if (domainOk(rec.domain)) pushCookie(cookies, rec.name, rec.value);
    return joinCookies(cookies);
  }
  let primitive = false;
  for (const [key, value] of Object.entries(rec)) {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      primitive = true;
      pushCookie(cookies, key, String(value));
    }
  }
  if (!primitive) badFormat();
  return joinCookies(cookies);
}

function badFormat(): never {
  throw new AppError(400, "VALIDATION_ERROR", FORMAT_MSG, { token: FORMAT_MSG });
}

function isCookieRow(value: unknown): value is { name: string; value: string; domain?: unknown } {
  const rec = asRecord(value);
  if (!rec || typeof rec.name !== "string") return false;
  if (typeof rec.value !== "string" && typeof rec.value !== "number" && typeof rec.value !== "boolean") return false;
  return true;
}

function domainOk(domain: unknown): boolean {
  if (domain == null) return true;
  const host = String(domain).trim().toLowerCase().replace(/^\.+/, "");
  if (!host) return true;
  return host === "shopee.co.id" || host.endsWith(".shopee.co.id");
}

function pushCookie(map: Map<string, string>, name: unknown, value: unknown) {
  const key = String(name ?? "").trim();
  if (!/^[\w!#$%&'*+\-.^`|~]+$/.test(key)) return;
  const text = String(value ?? "").replace(/[\r\n]/g, "");
  if (!text || text.includes(";")) return;
  map.set(key, text);
}

function joinCookies(map: Map<string, string>): string {
  return [...map.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
}

function hasSessionCookie(header: string): boolean {
  for (const part of header.split(";")) {
    const name = part.slice(0, part.indexOf("=")).trim();
    if (name === "SPC_EC" || name === "SPC_ST") return true;
  }
  return false;
}

function hostPublik(host: string): boolean {
  const nama = host.trim().toLowerCase().replace(/^\.+/, "").replace(/\.$/, "");
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(nama)) return false;
  if (nama === "localhost" || nama.endsWith(".local") || nama.endsWith(".localhost")) return false;
  if (/^(10\.|127\.|0\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(nama)) return false;
  return true;
}

function hostDariLabel(label: string): string {
  const teks = label.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0]?.split(":")[0]?.replace(/\s+/g, "") ?? "";
  return hostPublik(teks) ? teks.replace(/^www\./, "") : "";
}

export function normalizeCookieSitus(raw: unknown, label = ""): { header: string; host: string } {
  if (typeof raw !== "string") {
    if (raw && typeof raw === "object") return selesaiSitus(fromParsedBebas(raw), label);
    throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Cookie wajib diisi" });
  }
  const text = raw.replace(/^\uFEFF/, "").trim();
  if (!text) throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Cookie wajib diisi" });
  if (text.length > RAW_MAX) throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Cookie terlalu besar" });
  const parsed = text.startsWith("[") || text.startsWith("{") ? fromJsonBebas(text) : { header: fromHeader(text), hosts: [] as string[] };
  return selesaiSitus(parsed, label);
}

function selesaiSitus(parsed: { header: string; hosts: string[] }, label: string): { header: string; host: string } {
  if (!parsed.header) throw new AppError(400, "VALIDATION_ERROR", FORMAT_MSG, { token: FORMAT_MSG });
  if (parsed.header.length > HEADER_MAX) throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Cookie terlalu besar" });
  const host = parsed.hosts.find((item) => hostPublik(item)) || hostDariLabel(label);
  if (!host) {
    throw new AppError(400, "VALIDATION_ERROR", "Domain situs tidak dikenali. Pakai JSON Cookie Editor, atau tulis domain di nama akun.", {
      token: "Domain situs tidak dikenali",
    });
  }
  return { header: parsed.header, host };
}

function fromJsonBebas(text: string): { header: string; hosts: string[] } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    badFormat();
  }
  return fromParsedBebas(parsed);
}

function fromParsedBebas(parsed: unknown): { header: string; hosts: string[] } {
  const cookies = new Map<string, string>();
  const hosts: string[] = [];
  const catat = (domain: unknown) => {
    const host = String(domain ?? "").trim().toLowerCase().replace(/^\.+/, "");
    if (host) hosts.push(host.replace(/^www\./, ""));
  };
  if (Array.isArray(parsed)) {
    let seen = false;
    for (const item of parsed) {
      if (!isCookieRow(item)) continue;
      seen = true;
      catat(item.domain);
      pushCookie(cookies, item.name, item.value);
    }
    if (!seen) badFormat();
    return { header: joinCookies(cookies), hosts };
  }
  const rec = asRecord(parsed);
  if (!rec) badFormat();
  if (isCookieRow(rec)) {
    catat(rec.domain);
    pushCookie(cookies, rec.name, rec.value);
    return { header: joinCookies(cookies), hosts };
  }
  let primitive = false;
  for (const [key, value] of Object.entries(rec)) {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      primitive = true;
      pushCookie(cookies, key, String(value));
    }
  }
  if (!primitive) badFormat();
  return { header: joinCookies(cookies), hosts };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function codeOf(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

function identitas(data: Record<string, unknown> | null): boolean {
  if (!data) return false;
  for (const key of ["user_id", "userid", "userId", "affiliate_id", "affiliateId", "name", "username", "nick_name", "nickname", "shop_id", "shopid"]) {
    const value = data[key];
    if (typeof value === "string" && value.trim()) return true;
    if (typeof value === "number" && Number.isFinite(value) && value !== 0) return true;
  }
  return false;
}

function hasProfile(body: Record<string, unknown> | null): boolean {
  const data = asRecord(body?.data);
  if (!data) return false;
  if (identitas(data)) return true;
  for (const key of ["user", "account", "affiliate", "profile"]) {
    if (identitas(asRecord(data[key]))) return true;
  }
  return false;
}
