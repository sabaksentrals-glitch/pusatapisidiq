import { t as AppError } from "./admin-middleware-aM2o2XAu.mjs";
import { n as q } from "./db.server-aRWF3eRQ.mjs";
import { decryptToken, encryptToken } from "./crypto.server-BnzRCeAP.mjs";
import { n as bersihRaw } from "./bersih-DnWA2aPd.mjs";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
//#region node_modules/.nitro/vite/services/ssr/assets/engine.server-QXZkfV2b.js
var CLICKADU_ADV = "https://adv.clickadu.com/api";
var CLICKADU_SSP = "https://ssp.clickadu.com/api";
var TEMPLATES = {
	clickadu: {
		jenis: "clickadu",
		label: "Clickadu",
		aktif: true,
		catatan: "Basis adv untuk statistik, basis ssp untuk saldo.",
		baseUrl: CLICKADU_ADV,
		host: "adv.clickadu.com",
		caraKunci: "header",
		namaParam: "Authorization",
		pathDiizinkan: [
			"/v1.0/api/client/statistics/",
			"/v2/campaigns/",
			"/v2/client/balance/"
		],
		pathCek: "/v2/client/balance/",
		cekBasis: "ssp",
		batasPerJam: 200,
		bolehTulis: "opsional",
		headerTambahan: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36" }
	},
	propellerads: {
		jenis: "propellerads",
		label: "PropellerAds",
		aktif: true,
		catatan: "Path dari konektor resmi. ubah_budget tidak aktif.",
		baseUrl: "https://ssp-api.propellerads.com/v5",
		host: "ssp-api.propellerads.com",
		caraKunci: "bearer",
		namaParam: "Authorization",
		pathDiizinkan: [
			"/adv/balance",
			"/adv/statistics",
			"/adv/campaigns"
		],
		pathCek: "/adv/balance",
		batasPerJam: 60,
		bolehTulis: "opsional",
		headerTambahan: {}
	},
	adsterra: {
		jenis: "adsterra",
		label: "Adsterra",
		aktif: true,
		catatan: "Hanya-baca. Saldo USD (asumsi).",
		baseUrl: "https://api3.adsterratools.com/advertiser",
		host: "api3.adsterratools.com",
		caraKunci: "header",
		namaParam: "X-API-Key",
		pathDiizinkan: [
			"/stats.json",
			"/balance.json",
			"/campaigns.json"
		],
		pathCek: "/balance.json",
		batasPerJam: 60,
		bolehTulis: "opsional",
		headerTambahan: {}
	},
	hilltopads: {
		jenis: "hilltopads",
		label: "HilltopAds",
		aktif: true,
		catatan: "Hanya-baca. Zona waktu statistik asumsi UTC.",
		baseUrl: "https://api.hilltopads.com",
		host: "api.hilltopads.com",
		caraKunci: "query",
		namaParam: "key",
		pathDiizinkan: [
			"/advertiser/listStats",
			"/advertiser/balance",
			"/advertiser/inventory"
		],
		pathCek: "/advertiser/balance",
		batasPerJam: 60,
		bolehTulis: "opsional",
		headerTambahan: {}
	},
	galaksion: {
		jenis: "galaksion",
		label: "Galaksion",
		aktif: true,
		catatan: "Login email. Statistik per tanggal WIB. Saldo USD dari /balance.",
		baseUrl: "https://ssp2-api.galaksion.com/api/v1/advertiser",
		host: "ssp2-api.galaksion.com",
		caraKunci: "login",
		namaParam: "X-Auth-Token",
		pathDiizinkan: [
			"/campaigns",
			"/statistics",
			"/balance"
		],
		pathCek: "/campaigns",
		loginPath: "/api/v1/auth",
		tokenPath: "token,authToken,data.token",
		wajibJsonHeader: true,
		batasPerJam: 60,
		bolehTulis: "opsional",
		headerTambahan: {}
	}
};
function clickaduHost(basis) {
	if (basis === "ssp") return {
		baseUrl: CLICKADU_SSP,
		host: "ssp.clickadu.com",
		paths: ["/v2/campaigns/", "/v2/client/balance/"]
	};
	return {
		baseUrl: CLICKADU_ADV,
		host: "adv.clickadu.com",
		paths: ["/v1.0/api/client/statistics/"]
	};
}
var GALAKSION_PAGE = 5e3;
var BARIS = [
	"rows",
	"items",
	"statistics",
	"stats",
	"list",
	"data",
	"result"
];
function putusanAuth(row, status) {
	if (row.cara_kunci === "login" && (status === 401 || row.jenis === "galaksion" && status === 403)) return "ulang";
	if (status === 401 || status === 403) return "tolak";
	return "lain";
}
function kunciHeaderGalaksion(headers, token) {
	headers.delete("authorization");
	headers.set("Accept", "application/json");
	headers.set("Content-Type", "application/json");
	if (token) headers.set("X-Auth-Token", token);
}
function susunQueryGalaksion(day, zona) {
	const tanggal = day.slice(0, 10);
	const query = {
		dateFrom: `${tanggal} 00:00:00`,
		dateTo: `${tanggal} 23:59:59`,
		"groupBy[0]": "campaign",
		"orderBy[field]": "impressions",
		"orderBy[direction]": "desc"
	};
	if (zona) query["groupBy[1]"] = "zone";
	return query;
}
function buka(data) {
	let cur = data;
	for (let i = 0; i < 2 && typeof cur === "string"; i += 1) {
		const text = cur.trim();
		if (!text || text[0] !== "{" && text[0] !== "[") break;
		try {
			cur = JSON.parse(text);
		} catch {
			break;
		}
	}
	return cur;
}
function objek(value) {
	if (!Array.isArray(value)) return null;
	const rows = [];
	for (const item of value) if (item && typeof item === "object" && !Array.isArray(item)) rows.push(item);
	return rows;
}
function cariBaris(data, depth = 0) {
	if (data == null || depth > 5) return [];
	const langsung = objek(data);
	if (langsung) return langsung;
	if (typeof data !== "object") return [];
	const rec = data;
	for (const key of BARIS) {
		if (!Object.prototype.hasOwnProperty.call(rec, key)) continue;
		const arr = objek(rec[key]);
		if (arr) return arr;
		const anak = rec[key];
		if (anak && typeof anak === "object" && !Array.isArray(anak)) {
			const nested = cariBaris(anak, depth + 1);
			if (nested.length > 0 || adaArrayBaris(anak)) return nested;
		}
	}
	return [];
}
function adaArrayBaris(rec) {
	return BARIS.some((key) => Array.isArray(rec[key]));
}
function halamanGalaksion(data, limit) {
	const rows = cariBaris(buka(data));
	return {
		rows,
		lanjut: limit > 0 && rows.length === limit
	};
}
function idText(value) {
	if (typeof value === "number" && Number.isFinite(value)) return String(Math.trunc(value));
	if (typeof value === "string") {
		const text = value.trim();
		if (!text || text === "undefined" || text === "null") return "";
		return text;
	}
	if (!value || typeof value !== "object" || Array.isArray(value)) return "";
	const rec = value;
	const nested = rec.id ?? rec.campaignId ?? rec.campaign_id ?? rec.zoneId ?? rec.zone_id ?? rec.value;
	if (nested != null && nested !== value) return idText(nested);
	return "";
}
function num(value) {
	const n = Number(value ?? 0);
	return Number.isFinite(n) ? n : 0;
}
function asMoney(value) {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value === "string") {
		const text = value.trim().replace(/[\u2212\u2013\u2014]/g, "-").replace(/\s+/g, "").replace(/^usd/i, "").replace(/usd$/i, "").replace(/^\$/, "");
		if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text);
		return null;
	}
	if (!value || typeof value !== "object" || Array.isArray(value)) return null;
	const rec = value;
	for (const key of [
		"amount",
		"value",
		"money",
		"usd",
		"spent"
	]) {
		const inner = rec[key];
		if (typeof inner === "number" || typeof inner === "string") return asMoney(inner);
	}
	return null;
}
function biaya(rec) {
	const money = asMoney(rec.money);
	if (money != null) return money;
	const spent = asMoney(rec.spent);
	if (spent != null) return spent;
	return num(rec.revenue ?? rec.cost);
}
function petaZonaGalaksion(rows, day) {
	const tanggal = day.slice(0, 10);
	const out = [];
	for (const rec of rows) {
		const kampanyeId = idText(rec.campaignId ?? rec.campaignID ?? rec.campaign_id);
		const zonaId = idText(rec.zone ?? rec.zoneId ?? rec.zoneID ?? rec.zone_id);
		if (!kampanyeId || !zonaId) continue;
		const kodeRaw = rec.currency ?? rec.currencyCode;
		out.push({
			tanggal,
			kampanyeId,
			zonaId,
			negara: String(rec.geo ?? rec.country ?? rec.country_iso ?? ""),
			tayangan: num(rec.impressions ?? rec.impression),
			klik: num(rec.clicks ?? rec.click),
			konversi: num(rec.conversions ?? rec.conversion),
			spend: biaya(rec),
			kode: typeof kodeRaw === "string" && /^[A-Za-z]{3}$/.test(kodeRaw.trim()) ? kodeRaw.trim().toUpperCase() : "USD",
			cpm: rec.cpm == null ? null : num(rec.cpm),
			raw: bersihRaw(rec)
		});
	}
	return out;
}
var BLOCKED_HEADERS = /* @__PURE__ */ new Set([
	"authorization",
	"proxy-authorization",
	"cookie",
	"host",
	"content-length",
	"transfer-encoding",
	"connection"
]);
function pathRejected() {
	throw new AppError(400, "KONEKSI_PATH_DITOLAK", "Path tidak diizinkan untuk koneksi ini.");
}
function hostRejected() {
	throw new AppError(400, "KONEKSI_HOST_DITOLAK", "Alamat API ditolak (bukan https, IP privat/lokal, IP langsung, atau host tidak cocok).");
}
function assertSafePath(path) {
	if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) pathRejected();
	const lower = path.toLowerCase();
	if (path.includes("..") || path.includes("//") || path.includes("\\") || path.includes("@") || path.includes("?") || path.includes("#") || path.includes(" ") || /[\u0000-\u001f]/.test(path) || lower.includes("%2e") || lower.includes("%2f") || lower.includes("%5c") || /^[a-z][a-z0-9+.-]*:/i.test(path) || path.includes("://")) pathRejected();
	if (path.includes("{")) {
		const concrete = path.replace(/\{id\}/g, "0");
		if (concrete.includes("{") || concrete.includes("}")) pathRejected();
		if (!/\{id\}/.test(path)) pathRejected();
		if ((path.match(/\{id\}/g) ?? []).length && !path.split("/").every((part) => part !== "{id}" || true)) pathRejected();
	}
	return path;
}
function pathMatches(path, prefixes) {
	const bare = path.split("?")[0] ?? path;
	for (const prefix of prefixes) {
		if (prefix === "*") return bare;
		if (bare === prefix) return prefix;
		const boundary = prefix.endsWith("/") ? prefix : `${prefix}/`;
		if (bare.startsWith(boundary)) return prefix;
	}
	return null;
}
function ipv4Private(ip) {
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
function ipPrivate(address) {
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
function assertBaseUrl(raw) {
	let url;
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
	return {
		baseUrl: url.origin + (url.pathname === "/" ? "" : url.pathname.replace(/\/$/, "")),
		host
	};
}
async function assertPublicHost(host) {
	if (isIP(host) !== 0) hostRejected();
	let records;
	try {
		records = await lookup(host, { all: true });
	} catch {
		hostRejected();
	}
	if (records.length === 0 || records.some((row) => ipPrivate(row.address))) hostRejected();
}
function composeUrl(input) {
	const path = assertSafePath(input.path);
	const matched = input.bebasPath ? path : pathMatches(path, input.prefixes);
	if (!matched) pathRejected();
	const basePath = new URL(input.baseUrl).pathname.replace(/\/$/, "");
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
	if (url.protocol !== "https:" || url.hostname !== input.host || url.port !== "" && url.port !== "443" || url.username !== "" || url.password !== "") {
		if (url.hostname !== input.host || url.protocol !== "https:") hostRejected();
		pathRejected();
	}
	if (!input.bebasPath) {
		const prefixPath = `${basePath}${matched.startsWith("/") ? matched : `/${matched}`}`;
		const child = prefixPath.endsWith("/") ? prefixPath : `${prefixPath}/`;
		if (url.pathname !== prefixPath && !url.pathname.startsWith(child)) pathRejected();
	}
	if (/%5b/i.test(url.search)) url.search = url.search.replace(/%5B/gi, "[").replace(/%5D/gi, "]");
	return url;
}
function jsonHeaderWajib(row) {
	if (row.cara_kunci === "login" || row.jenis === "galaksion") return true;
	return TEMPLATES[row.jenis]?.wajibJsonHeader === true;
}
function sourceErrorLine(status, data) {
	const code = status === 401 || status === 403 ? "SOURCE_AUTH_FAILED" : status === 429 ? "SOURCE_RATE_LIMITED" : status >= 500 ? "SOURCE_UNAVAILABLE" : `SOURCE_HTTP_${status}`;
	const text = safeSourceText(data);
	return (text ? `${code}: ${text}` : code).slice(0, 180);
}
function safeSourceText(data) {
	let raw = "";
	if (typeof data === "string") {
		const trimmed = data.trim();
		if (trimmed.startsWith("{") || trimmed.startsWith("[")) try {
			return safeSourceText(JSON.parse(trimmed));
		} catch {
			raw = trimmed;
		}
		else raw = trimmed;
	} else if (Array.isArray(data)) {
		const first = data.find((item) => typeof item === "string");
		raw = typeof first === "string" ? first : "";
	} else if (data && typeof data === "object") {
		const rec = data;
		const cand = rec.message ?? rec.error ?? rec.detail ?? rec.title ?? rec.msg ?? rec.reason ?? rec.errors;
		if (typeof cand === "string") raw = cand;
		else if (Array.isArray(cand)) raw = safeSourceText(cand);
		else if (cand && typeof cand === "object") {
			const nested = cand;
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
function maskSecret(text, secret, hint) {
	if (!secret) return text;
	const token = `••••${hint}`;
	let out = text.split(secret).join(token);
	const encoded = encodeURIComponent(secret);
	if (encoded && encoded !== secret) out = out.split(encoded).join(token);
	return out;
}
async function countRecent(koneksiId) {
	return (await q(`select count(*)::int as n from log_panggilan_api where koneksi_id = $1 and waktu > now() - interval '1 hour'`, [koneksiId]))[0]?.n ?? 0;
}
async function writeCallLog(row) {
	await q(`insert into log_panggilan_api
      (owner_id, koneksi_id, nama_koneksi, asal, metode, host, path, status_http, durasi_ms, kode_error)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [
		row.ownerId,
		row.koneksiId,
		row.nama,
		row.asal,
		row.metode,
		row.host,
		row.path,
		row.statusHttp,
		row.durasiMs,
		row.kodeError
	]);
	try {
		const { catatGalat } = await import("./galat.server-DxBOYRPh.mjs");
		await catatGalat({
			sumber: "koneksi",
			refId: row.koneksiId,
			asal: row.asal,
			endpoint: row.path,
			httpStatus: row.statusHttp,
			kode: row.kodeError
		});
	} catch {}
}
function applyCallerHeaders(headers, raw, keyName) {
	if (raw == null) return;
	if (typeof raw !== "object" || Array.isArray(raw)) throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Objek nama ke nilai" });
	const entries = Object.entries(raw);
	if (entries.length > 10) throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Maksimal 10" });
	const key = keyName.toLowerCase();
	for (const [name, value] of entries) {
		if (!/^[A-Za-z0-9-]{1,64}$/.test(name)) throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Nama header ditolak" });
		const text = String(value ?? "");
		if (text.length > 200 || /[\r\n]/.test(text)) throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Nilai terlalu panjang atau berisi baris baru" });
		const lower = name.toLowerCase();
		if (BLOCKED_HEADERS.has(lower) || lower === key) continue;
		headers.set(name, text);
	}
}
function decodePart(text) {
	try {
		return decodeURIComponent(text.replace(/\+/g, " "));
	} catch {
		pathRejected();
	}
}
function splitPathQuery(raw) {
	if (typeof raw !== "string") pathRejected();
	const q = raw.indexOf("?");
	const hash = raw.indexOf("#");
	if (hash >= 0 && (q < 0 || hash < q)) pathRejected();
	const path = q >= 0 ? raw.slice(0, q) : raw;
	const search = q >= 0 ? raw.slice(q + 1, hash > q ? hash : void 0) : "";
	const query = {};
	if (!search) return {
		path,
		query
	};
	for (const part of search.split("&")) {
		if (!part) continue;
		const eq = part.indexOf("=");
		const key = decodePart(eq < 0 ? part : part.slice(0, eq));
		const value = decodePart(eq < 0 ? "" : part.slice(eq + 1));
		if (!key || /[\r\n]/.test(key) || /[\r\n]/.test(value)) pathRejected();
		if (query[key] == null) query[key] = value;
	}
	return {
		path,
		query
	};
}
function asRec(value) {
	return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
function dig(data, path) {
	let cur = data;
	for (const part of path.split(".")) {
		const rec = asRec(cur);
		if (!rec || !(part in rec)) return void 0;
		cur = rec[part];
	}
	return cur;
}
function expiryFrom(rec) {
	for (const key of [
		"expiresIn",
		"expireIn",
		"ttl",
		"expire"
	]) {
		const n = Number(rec[key]);
		if (Number.isFinite(n) && n > 0 && n < 1e9) return new Date(Date.now() + n * 1e3);
	}
	const exp = rec.expires ?? rec.expiredAt ?? rec.expireAt;
	if (typeof exp === "number" && Number.isFinite(exp)) {
		if (exp > 0xe8d4a51000) return new Date(exp);
		if (exp > 1e9) return /* @__PURE__ */ new Date(exp * 1e3);
		if (exp > 0 && exp < 1e9) return new Date(Date.now() + exp * 1e3);
	}
	if (typeof exp === "string" && exp.trim()) {
		const parsed = Date.parse(exp);
		if (Number.isFinite(parsed)) return new Date(parsed);
	}
	return null;
}
function extractSessionToken(data, tokenPath) {
	const listed = (tokenPath ?? "").split(",").map((part) => part.trim()).filter(Boolean);
	const defaults = [
		"token",
		"authToken",
		"data.token"
	];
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
	return {
		token,
		until
	};
}
function maskAll(text, parts) {
	let out = text;
	const seen = /* @__PURE__ */ new Set();
	for (const part of parts) {
		if (!part.secret || part.secret.length < 3 || seen.has(part.secret)) continue;
		seen.add(part.secret);
		out = maskSecret(out, part.secret, part.hint);
	}
	return out;
}
async function markAuthFailed(row) {
	await q(`update koneksi_api set status='kedaluwarsa', dicek_pada=now(), error_terakhir='SOURCE_AUTH_FAILED', sesi_token_enc=null, sesi_token_hingga=null where id=$1`, [row.id]);
	row.sesi_token_enc = null;
	row.sesi_token_hingga = null;
	row.status = "kedaluwarsa";
	row.error_terakhir = "SOURCE_AUTH_FAILED";
}
async function pulihkanSesi(row) {
	if (row.status !== "kedaluwarsa" && row.error_terakhir !== "SOURCE_AUTH_FAILED") return;
	await q(`update koneksi_api set status='valid', dicek_pada=now(), error_terakhir=null where id=$1`, [row.id]);
	row.status = "valid";
	row.error_terakhir = null;
}
async function clearSession(row) {
	await q(`update koneksi_api set sesi_token_enc=null, sesi_token_hingga=null where id=$1`, [row.id]);
	row.sesi_token_enc = null;
	row.sesi_token_hingga = null;
}
async function readCachedToken(row) {
	if (!row.sesi_token_enc) return null;
	if (row.sesi_token_hingga) {
		const until = new Date(row.sesi_token_hingga).getTime();
		if (!Number.isFinite(until) || until <= Date.now() + 15e3) return null;
	}
	try {
		return decryptToken(row.sesi_token_enc);
	} catch {
		return null;
	}
}
async function loginHost(input) {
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
	if (url.protocol !== "https:" || url.hostname !== row.host || url.username || url.password || url.port && url.port !== "443") hostRejected();
	await assertPublicHost(url.hostname);
	const recent = await countRecent(row.id);
	if (input.asal !== "mcp" && recent >= row.batas_per_jam) throw new AppError(429, "RATE_LIMITED", "Terlalu banyak permintaan. Coba lagi nanti.");
	const started = Date.now();
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 15e3);
	const headers = new Headers({
		Accept: "application/json",
		"Content-Type": "application/json"
	});
	if (row.jenis === "galaksion") kunciHeaderGalaksion(headers, null);
	let response;
	try {
		response = await fetch(url, {
			method: "POST",
			redirect: "error",
			headers,
			body: JSON.stringify({
				email,
				password
			}),
			signal: controller.signal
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
			kodeError: aborted ? "SOURCE_TIMEOUT" : "SOURCE_UNAVAILABLE"
		});
		if (aborted) throw new AppError(504, "SOURCE_TIMEOUT", "API tujuan tidak menjawab dalam 15 detik.");
		throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
	}
	clearTimeout(timer);
	const { text } = await readLimited(response);
	let data = null;
	if (response.headers.get("content-type")?.includes("json")) try {
		data = JSON.parse(text);
	} catch {
		data = null;
	}
	const kode = response.status === 401 || response.status === 403 ? "SOURCE_AUTH_FAILED" : response.status >= 500 ? "SOURCE_UNAVAILABLE" : response.status >= 400 ? `HTTP_${response.status}` : null;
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
		kodeError: kode
	});
	if (response.status === 401 || response.status === 403) {
		if (input.simpanSesi) await markAuthFailed(row);
		throw new AppError(422, "SOURCE_AUTH_FAILED", "API tujuan menolak kunci.");
	}
	if (!response.ok) {
		if (response.status === 429) throw new AppError(429, "SOURCE_RATE_LIMITED", "API tujuan membatasi permintaan.");
		const err = new AppError(response.status >= 500 ? 502 : 422, response.status >= 500 ? "SOURCE_UNAVAILABLE" : `SOURCE_HTTP_${response.status}`, "API tujuan tidak bisa dihubungi.");
		err.sourceStatus = response.status;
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
			picked.until
		]);
		row.sesi_token_enc = enc;
		row.sesi_token_hingga = picked.until;
	}
	return picked.token;
}
async function panggilKoneksi(input) {
	if (input.row.jenis === "shopee") throw new AppError(400, "VALIDATION_ERROR", "Jenis koneksi ini tidak bisa dipanggil.", { jenis: "Tidak didukung." });
	const metode = input.metode.toUpperCase();
	if (![
		"GET",
		"POST",
		"PUT",
		"PATCH",
		"DELETE"
	].includes(metode)) throw new AppError(400, "VALIDATION_ERROR", "Metode tidak valid", { metode: "GET, POST, PUT, PATCH, atau DELETE" });
	if (metode === "GET" && input.body !== void 0) throw new AppError(400, "VALIDATION_ERROR", "GET tidak membawa body", { body: "Kosongkan body untuk GET" });
	const split = splitPathQuery(input.path);
	const callPath = split.path;
	const query = {
		...split.query,
		...input.query ?? {}
	};
	if (input.basis != null && input.row.jenis !== "clickadu") throw new AppError(400, "VALIDATION_ERROR", "Basis hanya untuk Clickadu", { basis: "Hanya Clickadu" });
	let baseUrl = input.row.base_url;
	let host = input.row.host;
	let prefixes = input.row.path_diizinkan;
	if (input.row.jenis === "clickadu" && input.bebasPath) {
		if (input.basis != null && input.basis !== "adv" && input.basis !== "ssp") throw new AppError(400, "VALIDATION_ERROR", "Basis Clickadu tidak valid", { basis: "adv atau ssp" });
		const picked = clickaduHost(input.basis ?? (input.row.host === "ssp.clickadu.com" ? "ssp" : "adv"));
		if (picked.host !== "ssp.clickadu.com" && picked.host !== "adv.clickadu.com") hostRejected();
		baseUrl = picked.baseUrl;
		host = picked.host;
		prefixes = [];
	} else if (input.row.jenis === "clickadu") {
		if (input.basis != null && input.basis !== "adv" && input.basis !== "ssp") throw new AppError(400, "VALIDATION_ERROR", "Basis Clickadu tidak valid", { basis: "adv atau ssp" });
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
	if (callPath.includes("{id}") && !input.bebasPath) throw new AppError(400, "KONEKSI_PATH_DITOLAK", "Path tidak diizinkan untuk koneksi ini.");
	for (const part of callPath.split("/")) if (part !== "" && /^\d+$/.test(part) === false && part.includes("%")) pathRejected();
	const url = composeUrl({
		baseUrl,
		host,
		path: callPath,
		prefixes,
		query,
		secret: input.row.cara_kunci === "query" ? input.secret : void 0,
		caraKunci: input.row.cara_kunci,
		namaParam: input.row.nama_param,
		bebasPath: input.bebasPath
	});
	if (input.row.jenis === "clickadu") {
		if (url.hostname !== "adv.clickadu.com" && url.hostname !== "ssp.clickadu.com") hostRejected();
		if (!input.bebasPath) {
			const parts = callPath.split("/").filter(Boolean);
			if (parts[0] === "v2" && parts[1] === "campaigns" && parts[2] && !/^\d+$/.test(parts[2])) pathRejected();
		}
		for (const part of url.pathname.split("/")) if (part.includes("{")) pathRejected();
	}
	await assertPublicHost(url.hostname);
	const login = input.row.cara_kunci === "login";
	const simpanSesi = !input.skipStatus;
	const veil = [];
	if (!login && input.secret) veil.push({
		secret: input.secret,
		hint: input.row.kunci_hint.trim()
	});
	if (login && input.row.akun_enc && input.row.sandi_enc) try {
		veil.push({
			secret: decryptToken(input.row.akun_enc),
			hint: (input.row.akun_hint ?? input.row.kunci_hint ?? "akun").toString().trim() || "akun"
		});
		veil.push({
			secret: decryptToken(input.row.sandi_enc),
			hint: "sand"
		});
	} catch {}
	let authToken = null;
	if (login) {
		authToken = await readCachedToken(input.row);
		if (!authToken) authToken = await loginHost({
			row: input.row,
			asal: input.asal,
			ownerId: input.ownerId,
			simpanSesi
		});
		veil.push({
			secret: authToken,
			hint: "auth"
		});
	}
	const run = async (token) => {
		const started = Date.now();
		const recent = await countRecent(input.row.id);
		if (input.asal !== "mcp" && recent >= input.row.batas_per_jam) throw new AppError(429, "RATE_LIMITED", "Terlalu banyak permintaan. Coba lagi nanti.");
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
		} else if (input.body !== void 0 && !headers.has("content-type")) headers.set("Content-Type", "application/json");
		if (input.row.jenis === "galaksion") kunciHeaderGalaksion(headers, token);
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), 15e3);
		let response;
		try {
			response = await fetch(url, {
				method: metode,
				redirect: "error",
				headers,
				body: input.body === void 0 || metode === "GET" ? void 0 : JSON.stringify(input.body),
				signal: controller.signal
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
				kodeError: kode
			});
			if (aborted) throw new AppError(504, "SOURCE_TIMEOUT", "API tujuan tidak menjawab dalam 15 detik.");
			if (redirect) throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
			throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
		}
		clearTimeout(timer);
		const contentType = response.headers.get("content-type");
		const { text, cut } = await readLimited(response);
		const masked = maskAll(text, token ? [...veil, {
			secret: token,
			hint: "auth"
		}] : veil);
		const jsonType = Boolean(contentType?.toLowerCase().includes("json"));
		const looksJson = jsonType || /^\s*[{\[]/.test(masked);
		let data = masked.length > 1e5 ? masked.slice(0, 1e5) : masked;
		let dipotong = cut || masked.length > 1e5;
		if (looksJson && (jsonType || !cut)) try {
			data = JSON.parse(masked);
			if (!cut) dipotong = false;
		} catch {
			data = masked.slice(0, 1e5);
			dipotong = true;
		}
		let kode = null;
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
			kodeError: kode
		});
		const putusan = putusanAuth(input.row, response.status);
		if (putusan === "ulang") return "unauthorized";
		if (putusan === "tolak" && !input.skipStatus) {
			await markAuthFailed(input.row);
			throw new AppError(422, "SOURCE_AUTH_FAILED", "API tujuan menolak kunci.");
		}
		if (response.status === 429) throw new AppError(429, "SOURCE_RATE_LIMITED", "API tujuan membatasi permintaan.");
		if (response.status >= 500 || response.status >= 300 && response.status < 400) {
			const err = new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
			err.sourceStatus = response.status;
			throw err;
		}
		return {
			statusHttp: response.status,
			headerAman: { contentType },
			data,
			dipotong,
			host: url.hostname,
			path: url.pathname
		};
	};
	const first = await run(authToken);
	if (first !== "unauthorized") {
		if (simpanSesi && input.row.jenis === "galaksion" && first.statusHttp >= 200 && first.statusHttp < 300) await pulihkanSesi(input.row);
		return first;
	}
	if (simpanSesi) await clearSession(input.row);
	const second = await run(await loginHost({
		row: input.row,
		asal: input.asal,
		ownerId: input.ownerId,
		simpanSesi
	}));
	if (second === "unauthorized") {
		if (simpanSesi) await markAuthFailed(input.row);
		throw new AppError(422, "SOURCE_AUTH_FAILED", "API tujuan menolak kunci.");
	}
	if (simpanSesi && input.row.jenis === "galaksion" && second.statusHttp >= 200 && second.statusHttp < 300) await pulihkanSesi(input.row);
	return second;
}
async function readLimited(response) {
	const reader = response.body?.getReader();
	if (!reader) return {
		text: "",
		cut: false
	};
	const chunks = [];
	let total = 0;
	let cut = false;
	const cap = 2e6;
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
	return {
		text: new TextDecoder().decode(buf),
		cut
	};
}
function assertHeaderMap(raw) {
	if (raw == null) return {};
	if (typeof raw !== "object" || Array.isArray(raw)) throw new AppError(400, "VALIDATION_ERROR", "Header tambahan tidak valid", { headerTambahan: "Objek nama ke nilai" });
	const entries = Object.entries(raw);
	if (entries.length > 10) throw new AppError(400, "VALIDATION_ERROR", "Header tambahan tidak valid", { headerTambahan: "Maksimal 10" });
	const out = {};
	for (const [name, value] of entries) {
		if (!/^[A-Za-z0-9-]{1,64}$/.test(name) || BLOCKED_HEADERS.has(name.toLowerCase())) throw new AppError(400, "VALIDATION_ERROR", "Header tambahan tidak valid", { headerTambahan: "Nama header ditolak" });
		const text = String(value ?? "");
		if (text.length > 200 || /[\r\n]/.test(text)) throw new AppError(400, "VALIDATION_ERROR", "Header tambahan tidak valid", { headerTambahan: "Nilai terlalu panjang" });
		out[name] = text;
	}
	return out;
}
//#endregion
export { TEMPLATES as a, assertBaseUrl, assertHeaderMap, assertPublicHost, assertSafePath, susunQueryGalaksion as i, halamanGalaksion as n, clickaduHost as o, panggilKoneksi, pathMatches, petaZonaGalaksion as r, sourceErrorLine, GALAKSION_PAGE as t };
