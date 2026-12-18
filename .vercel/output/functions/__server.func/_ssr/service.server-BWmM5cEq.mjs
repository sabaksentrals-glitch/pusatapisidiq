import { a as assertDataConfig, o as assertDateRange, t as AppError } from "./admin-middleware-aM2o2XAu.mjs";
import { n as q, p as pesanGalat, r as tx } from "./db.server-aRWF3eRQ.mjs";
import { decryptToken, encryptToken, tokenHint } from "./crypto.server-BnzRCeAP.mjs";
import { r as menitValid, s as teksDurasi } from "./durasi-DLSYsWD1.mjs";
import { a as tulisRiwayat, i as terapkanStatus, n as muatRingkas } from "./riwayat.server-CoD5r-BD.mjs";
import { a as rollupJobStatus, r as konkurensiShopee, t as PULL_BATAS_MS } from "./shopee-pull-D-Qu--5G.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/service.server-BWmM5cEq.js
var FORMAT_MSG = "Format cookie tidak dikenali. Pakai Export Header String atau JSON Cookie Editor.";
var SESSION_MSG = "Cookie bukan dari affiliate.shopee.co.id yang sedang login.";
var RAW_MAX = 2e5;
var HEADER_MAX = 32768;
function normalizeShopeeToken(raw) {
	if (typeof raw !== "string") {
		if (raw && typeof raw === "object") return finish(fromParsed(raw));
		throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Token wajib diisi" });
	}
	const text = raw.replace(/^\uFEFF/, "").trim();
	if (!text) throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Token wajib diisi" });
	if (text.length > RAW_MAX) throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Token terlalu besar" });
	return finish(text.startsWith("[") || text.startsWith("{") ? fromJson(text) : fromHeader(text));
}
function finish(header) {
	if (header.length > HEADER_MAX) throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Token terlalu besar" });
	if (!hasSessionCookie(header)) throw new AppError(400, "VALIDATION_ERROR", SESSION_MSG, { token: SESSION_MSG });
	return header;
}
function judgeShopeeResponse(status, text) {
	const httpStatus = Number.isFinite(status) ? Math.trunc(status) : 0;
	if (httpStatus === 401 || httpStatus === 403 || httpStatus >= 300 && httpStatus < 400) return {
		kind: "kedaluwarsa",
		detail: publicDetail({
			httpStatus,
			shopeeCode: null,
			shopeeMsg: ""
		})
	};
	if (httpStatus === 429) return {
		kind: "limited",
		detail: publicDetail({
			httpStatus,
			shopeeCode: null,
			shopeeMsg: ""
		})
	};
	let parsed;
	try {
		parsed = JSON.parse(text);
	} catch {
		if (httpStatus === 200) return {
			kind: "kedaluwarsa",
			detail: publicDetail({
				httpStatus,
				shopeeCode: "NON_JSON",
				shopeeMsg: ""
			})
		};
		return {
			kind: "unavailable",
			detail: publicDetail({
				httpStatus,
				shopeeCode: "NON_JSON",
				shopeeMsg: ""
			})
		};
	}
	const body = asRecord$1(parsed);
	const detail = publicDetail({
		httpStatus,
		shopeeCode: codeOf(body?.code),
		shopeeMsg: typeof body?.msg === "string" ? body.msg : typeof body?.message === "string" ? body.message : ""
	});
	if (httpStatus !== 200) return {
		kind: "unavailable",
		detail
	};
	if (hasProfile(body)) return {
		kind: "valid",
		detail
	};
	return {
		kind: "kedaluwarsa",
		detail
	};
}
function publicDetail(detail) {
	let msg = detail.shopeeMsg.replace(/[\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim();
	if (/spc_|cookie\s*:/i.test(msg) || /[A-Za-z_][\w-]{0,32}=[^;\s]{6,}/.test(msg)) msg = "";
	if (msg.length > 80) msg = msg.slice(0, 80);
	const code = detail.shopeeCode;
	const shopeeCode = code === "NON_JSON" || code === null || typeof code === "number" && Number.isFinite(code) ? code : null;
	return {
		httpStatus: Number.isFinite(detail.httpStatus) ? Math.trunc(detail.httpStatus) : 0,
		shopeeCode,
		shopeeMsg: msg
	};
}
function fromHeader(text) {
	let value = text.trim();
	if (/^cookie:/i.test(value)) value = value.replace(/^cookie:\s*/i, "").trim();
	if (!/[\r\n]/.test(value)) return value;
	return value.split(/\r?\n+/).map((line) => line.trim().replace(/;+\s*$/, "")).filter(Boolean).join("; ");
}
function fromJson(text) {
	let parsed;
	try {
		parsed = JSON.parse(text);
	} catch {
		badFormat();
	}
	return fromParsed(parsed);
}
function fromParsed(parsed) {
	const cookies = /* @__PURE__ */ new Map();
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
	const rec = asRecord$1(parsed);
	if (!rec) badFormat();
	if (isCookieRow(rec)) {
		if (domainOk(rec.domain)) pushCookie(cookies, rec.name, rec.value);
		return joinCookies(cookies);
	}
	let primitive = false;
	for (const [key, value] of Object.entries(rec)) if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
		primitive = true;
		pushCookie(cookies, key, String(value));
	}
	if (!primitive) badFormat();
	return joinCookies(cookies);
}
function badFormat() {
	throw new AppError(400, "VALIDATION_ERROR", FORMAT_MSG, { token: FORMAT_MSG });
}
function isCookieRow(value) {
	const rec = asRecord$1(value);
	if (!rec || typeof rec.name !== "string") return false;
	if (typeof rec.value !== "string" && typeof rec.value !== "number" && typeof rec.value !== "boolean") return false;
	return true;
}
function domainOk(domain) {
	if (domain == null) return true;
	const host = String(domain).trim().toLowerCase().replace(/^\.+/, "");
	if (!host) return true;
	return host === "shopee.co.id" || host.endsWith(".shopee.co.id");
}
function pushCookie(map, name, value) {
	const key = String(name ?? "").trim();
	if (!/^[\w!#$%&'*+\-.^`|~]+$/.test(key)) return;
	const text = String(value ?? "").replace(/[\r\n]/g, "");
	if (!text || text.includes(";")) return;
	map.set(key, text);
}
function joinCookies(map) {
	return [...map.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
}
function hasSessionCookie(header) {
	for (const part of header.split(";")) {
		const name = part.slice(0, part.indexOf("=")).trim();
		if (name === "SPC_EC" || name === "SPC_ST") return true;
	}
	return false;
}
function hostPublik(host) {
	const nama = host.trim().toLowerCase().replace(/^\.+/, "").replace(/\.$/, "");
	if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(nama)) return false;
	if (nama === "localhost" || nama.endsWith(".local") || nama.endsWith(".localhost")) return false;
	if (/^(10\.|127\.|0\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(nama)) return false;
	return true;
}
function hostDariLabel(label) {
	const teks = label.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0]?.split(":")[0]?.replace(/\s+/g, "") ?? "";
	return hostPublik(teks) ? teks.replace(/^www\./, "") : "";
}
function normalizeCookieSitus(raw, label = "") {
	if (typeof raw !== "string") {
		if (raw && typeof raw === "object") return selesaiSitus(fromParsedBebas(raw), label);
		throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Cookie wajib diisi" });
	}
	const text = raw.replace(/^\uFEFF/, "").trim();
	if (!text) throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Cookie wajib diisi" });
	if (text.length > RAW_MAX) throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Cookie terlalu besar" });
	return selesaiSitus(text.startsWith("[") || text.startsWith("{") ? fromJsonBebas(text) : {
		header: fromHeader(text),
		hosts: []
	}, label);
}
function selesaiSitus(parsed, label) {
	if (!parsed.header) throw new AppError(400, "VALIDATION_ERROR", FORMAT_MSG, { token: FORMAT_MSG });
	if (parsed.header.length > HEADER_MAX) throw new AppError(400, "VALIDATION_ERROR", "Token tidak valid", { token: "Cookie terlalu besar" });
	const host = parsed.hosts.find((item) => hostPublik(item)) || hostDariLabel(label);
	if (!host) throw new AppError(400, "VALIDATION_ERROR", "Domain situs tidak dikenali. Pakai JSON Cookie Editor, atau tulis domain di nama akun.", { token: "Domain situs tidak dikenali" });
	return {
		header: parsed.header,
		host
	};
}
function fromJsonBebas(text) {
	let parsed;
	try {
		parsed = JSON.parse(text);
	} catch {
		badFormat();
	}
	return fromParsedBebas(parsed);
}
function fromParsedBebas(parsed) {
	const cookies = /* @__PURE__ */ new Map();
	const hosts = [];
	const catat = (domain) => {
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
		return {
			header: joinCookies(cookies),
			hosts
		};
	}
	const rec = asRecord$1(parsed);
	if (!rec) badFormat();
	if (isCookieRow(rec)) {
		catat(rec.domain);
		pushCookie(cookies, rec.name, rec.value);
		return {
			header: joinCookies(cookies),
			hosts
		};
	}
	let primitive = false;
	for (const [key, value] of Object.entries(rec)) if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
		primitive = true;
		pushCookie(cookies, key, String(value));
	}
	if (!primitive) badFormat();
	return {
		header: joinCookies(cookies),
		hosts
	};
}
function asRecord$1(value) {
	return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
function codeOf(value) {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value === "string" && /^-?\d+$/.test(value.trim())) return Number(value.trim());
	return null;
}
function identitas(data) {
	if (!data) return false;
	for (const key of [
		"user_id",
		"userid",
		"userId",
		"affiliate_id",
		"affiliateId",
		"name",
		"username",
		"nick_name",
		"nickname",
		"shop_id",
		"shopid"
	]) {
		const value = data[key];
		if (typeof value === "string" && value.trim()) return true;
		if (typeof value === "number" && Number.isFinite(value) && value !== 0) return true;
	}
	return false;
}
function hasProfile(body) {
	const data = asRecord$1(body?.data);
	if (!data) return false;
	if (identitas(data)) return true;
	for (const key of [
		"user",
		"account",
		"affiliate",
		"profile"
	]) if (identitas(asRecord$1(data[key]))) return true;
	return false;
}
var SHOPEE_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var SHOPEE_HOSTS = {
	affiliate: "affiliate.shopee.co.id",
	seller: "seller.shopee.co.id",
	shopee: "shopee.co.id"
};
var METHODS = /* @__PURE__ */ new Set([
	"GET",
	"POST",
	"PUT",
	"PATCH",
	"DELETE"
]);
var BLOCKED_HEADERS = /* @__PURE__ */ new Set([
	"cookie",
	"host",
	"authorization"
]);
var TEXT_MAX = 2e5;
var READ_MAX = 2e6;
function csrfToken(cookie) {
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
function buildShopeeHeaders(cookie, host, hasBody) {
	const headers = {
		Accept: "application/json",
		Cookie: cookie,
		Referer: `https://${host}/`,
		"User-Agent": SHOPEE_UA
	};
	const csrf = csrfToken(cookie);
	if (csrf) headers["X-CSRFToken"] = csrf;
	if (hasBody) headers["Content-Type"] = "application/json";
	return headers;
}
function assertShopeeTarget(hostKeyRaw, path) {
	const hostKey = hostKeyRaw.trim().toLowerCase();
	if (!Object.hasOwn(SHOPEE_HOSTS, hostKey)) throw new AppError(400, "VALIDATION_ERROR", "Host tidak diizinkan", { host: "affiliate, seller, atau shopee" });
	if (typeof path !== "string" || path.length < 2 || path.length > 512 || !path.startsWith("/") || path.startsWith("//")) throw new AppError(400, "VALIDATION_ERROR", "Path tidak valid", { path: "Harus diawali satu garis miring" });
	const lower = path.toLowerCase();
	if (path.includes("..") || path.includes("@") || path.includes("\\") || path.includes("://") || /^[a-z][a-z0-9+.-]*:/i.test(path) || lower.includes("%2e") || lower.includes("%2f") || lower.includes("%5c") || lower.includes("%40") || /[\s?#\u0000-\u001f]/.test(path)) throw new AppError(400, "VALIDATION_ERROR", "Path tidak valid", { path: "Path ditolak" });
	const host = SHOPEE_HOSTS[hostKey];
	let url;
	try {
		url = new URL(path, `https://${host}/`);
	} catch {
		throw new AppError(400, "VALIDATION_ERROR", "Path tidak valid", { path: "Path ditolak" });
	}
	if (url.protocol !== "https:" || url.hostname !== host || url.port !== "" || url.username !== "" || url.password !== "" || url.pathname !== path || url.pathname.includes("..")) throw new AppError(400, "VALIDATION_ERROR", "Path tidak valid", { path: "Path ditolak" });
	return {
		hostKey,
		host,
		path: url.pathname
	};
}
function shopeeLogValues(row) {
	return [
		row.ownerId,
		row.accountId,
		row.label,
		row.asal,
		row.metode,
		row.host,
		row.path,
		row.statusHttp,
		row.durasiMs,
		row.kodeError
	];
}
async function logShopeeCall(row) {
	const values = shopeeLogValues(row);
	const { q } = await import("./db.server-aRWF3eRQ.mjs").then((n) => n.t);
	await q(`insert into log_panggilan_api
      (owner_id, koneksi_id, nama_koneksi, asal, metode, host, path, status_http, durasi_ms, kode_error)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, values);
	try {
		const { catatGalat } = await import("./galat.server-DxBOYRPh.mjs");
		await catatGalat({
			sumber: "shopee",
			refId: row.accountId,
			asal: row.asal,
			endpoint: row.path,
			httpStatus: row.statusHttp,
			kode: row.kodeError
		});
	} catch {}
}
async function assertShopeeHourlyLimit(accountId) {
	const { q } = await import("./db.server-aRWF3eRQ.mjs").then((n) => n.t);
	if (((await q(`select count(*)::int as n from log_panggilan_api
     where koneksi_id = $1 and asal = 'shopee' and waktu > now() - interval '1 hour'`, [accountId]))[0]?.n ?? 0) >= 120) throw new AppError(429, "RATE_LIMITED", "Terlalu banyak permintaan. Coba lagi nanti.");
}
function asRecord(value) {
	return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
function shopeeCodeOf(body, json) {
	if (!json) return "NON_JSON";
	const code = asRecord(body)?.code;
	if (typeof code === "number" && Number.isFinite(code)) return code;
	if (typeof code === "string" && /^-?\d+$/.test(code.trim())) return Number(code.trim());
	return null;
}
function shopeeMsgOf(body) {
	const rec = asRecord(body);
	return publicDetail({
		httpStatus: 0,
		shopeeCode: null,
		shopeeMsg: typeof rec?.msg === "string" ? rec.msg : typeof rec?.message === "string" ? rec.message : ""
	}).shopeeMsg;
}
function normalizeMethod(raw) {
	const metode = raw.trim().toUpperCase();
	if (!METHODS.has(metode)) throw new AppError(400, "VALIDATION_ERROR", "Metode tidak valid", { metode: "GET, POST, PUT, PATCH, atau DELETE" });
	return metode;
}
function queryPairs(raw) {
	if (raw == null) return [];
	if (typeof raw !== "object" || Array.isArray(raw)) throw new AppError(400, "VALIDATION_ERROR", "Query tidak valid", { query: "Objek" });
	const pairs = [];
	for (const [key, value] of Object.entries(raw)) {
		if (!/^[\w.-]{1,64}$/.test(key)) throw new AppError(400, "VALIDATION_ERROR", "Query tidak valid", { query: "Nama parameter ditolak" });
		if (value == null) continue;
		const text = typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : JSON.stringify(value);
		if (text.length > 2e3 || /[\r\n]/.test(text)) throw new AppError(400, "VALIDATION_ERROR", "Query tidak valid", { query: "Nilai ditolak" });
		pairs.push([key, text]);
	}
	return pairs;
}
function bodyText(raw, metode) {
	if (raw === void 0 || raw === null) return void 0;
	if (metode === "GET") throw new AppError(400, "VALIDATION_ERROR", "GET tidak membawa body", { body: "Kosongkan body untuk GET" });
	if (typeof raw === "string") {
		if (raw.length > 1e6) throw new AppError(400, "VALIDATION_ERROR", "Body terlalu besar", { body: "Maksimal 1 MB" });
		return raw;
	}
	if (typeof raw === "object") return JSON.stringify(raw);
	throw new AppError(400, "VALIDATION_ERROR", "Body tidak valid", { body: "Objek, array, atau string JSON" });
}
function extraHeaders(raw) {
	if (raw == null) return {};
	if (typeof raw !== "object" || Array.isArray(raw)) throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Objek nama ke nilai" });
	const entries = Object.entries(raw);
	if (entries.length > 10) throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Maksimal 10" });
	const out = {};
	for (const [name, value] of entries) {
		if (!/^[A-Za-z0-9-]{1,64}$/.test(name)) throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Nama header ditolak" });
		if (BLOCKED_HEADERS.has(name.toLowerCase())) continue;
		const text = String(value ?? "");
		if (text.length > 200 || /[\r\n]/.test(text)) throw new AppError(400, "VALIDATION_ERROR", "Header tidak valid", { header: "Nilai ditolak" });
		out[name] = text;
	}
	return out;
}
async function readLimited(response, max = READ_MAX) {
	if (!response.body) {
		const text = await response.text();
		return text.length > max ? {
			text: text.slice(0, max),
			terpotong: true
		} : {
			text,
			terpotong: false
		};
	}
	const reader = response.body.getReader();
	const chunks = [];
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
			await reader.cancel().catch(() => void 0);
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
	return {
		text: new TextDecoder().decode(merged),
		terpotong
	};
}
function presentBody(text, contentType, utuh) {
	const trimmed = text.trim();
	if (((contentType ?? "").toLowerCase().includes("json") || trimmed.startsWith("{") || trimmed.startsWith("[")) && trimmed) try {
		return {
			body: JSON.parse(trimmed),
			json: true
		};
	} catch {}
	return {
		body: !utuh && text.length > TEXT_MAX ? text.slice(0, TEXT_MAX) : text,
		json: false
	};
}
async function shopeeFetch(input) {
	const metode = normalizeMethod(input.metode ?? "GET");
	const target = assertShopeeTarget(input.hostKey, input.path);
	const payload = bodyText(input.body, metode);
	const url = new URL(`https://${target.host}${target.path}`);
	for (const [key, value] of queryPairs(input.query)) url.searchParams.append(key, value);
	if (url.hostname !== target.host || url.protocol !== "https:") throw new AppError(400, "VALIDATION_ERROR", "Host tidak diizinkan", { host: "Host ditolak" });
	const headers = {
		...extraHeaders(input.header),
		...buildShopeeHeaders(input.cookie, target.host, payload !== void 0)
	};
	if (input.accept) headers.Accept = input.accept;
	const endpoint = `${metode} ${target.path}`;
	const fetchImpl = input.fetchImpl ?? fetch;
	let response;
	try {
		response = await fetchImpl(url, {
			method: metode,
			headers,
			body: payload,
			redirect: "manual",
			signal: AbortSignal.timeout(input.timeoutMs ?? 3e4)
		});
		let hop = 0;
		while (input.ikutRedirect && hop < 3 && response.status >= 300 && response.status < 400) {
			const loc = response.headers.get("location");
			if (!loc) break;
			const next = new URL(loc, url);
			if (next.protocol !== "https:") break;
			const host = next.hostname;
			response = await fetchImpl(next, {
				method: "GET",
				headers: host === target.host || host.endsWith(".shopee.co.id") || host.endsWith(".shopeemobile.com") || host.endsWith(".shopee.io") ? headers : {
					Accept: input.accept ?? "*/*",
					"User-Agent": SHOPEE_UA
				},
				redirect: "manual",
				signal: AbortSignal.timeout(input.timeoutMs ?? 3e4)
			});
			hop += 1;
		}
	} catch (err) {
		const aborted = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
		const detail = publicSafe({
			endpoint,
			httpStatus: 0,
			shopeeCode: null,
			shopeeMsg: ""
		});
		if (aborted) throw new AppError(504, "SOURCE_TIMEOUT", "Shopee tidak menjawab dalam 30 detik.", void 0, toProbe(detail));
		throw new AppError(502, "SHOPEE_UNAVAILABLE", "Shopee sedang tidak bisa dihubungi.", void 0, toProbe(detail));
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
		shopeeMsg: parsed.json ? shopeeMsgOf(parsed.body) : ""
	});
	const expired = response.status === 401 || response.status === 403 || shopeeCode === 30001;
	return {
		httpStatus: response.status,
		header: { "content-type": contentType },
		body: parsed.body,
		detail,
		expired,
		limited: response.status === 429,
		terpotong
	};
}
function publicSafe(detail) {
	const safe = publicDetail({
		httpStatus: detail.httpStatus,
		shopeeCode: detail.shopeeCode,
		shopeeMsg: detail.shopeeMsg
	});
	return {
		endpoint: detail.endpoint,
		httpStatus: safe.httpStatus,
		shopeeCode: safe.shopeeCode,
		shopeeMsg: safe.shopeeMsg
	};
}
function toProbe(detail) {
	return {
		httpStatus: detail.httpStatus,
		shopeeCode: detail.shopeeCode,
		shopeeMsg: detail.shopeeMsg
	};
}
async function markShopeeExpired(accountId) {
	const { q } = await import("./db.server-aRWF3eRQ.mjs").then((n) => n.t);
	await q(`update affiliate_accounts
     set token_status = 'kedaluwarsa', last_error_code = 'TOKEN_EXPIRED', token_checked_at = now(), updated_at = now()
     where id = $1 and deleted_at is null`, [accountId]);
}
var SHOPEE_READ_ENDPOINTS = ["https://affiliate.shopee.co.id/api/v3/user/profile"];
/** Catatan baca-saja. Sama dengan catatan-sumber-shopee.md. Tanpa cookie. */
var SUMBER_CATATAN = `# Catatan sumber Shopee

Cookie login menempel di server sebagai header \`Cookie\`. Cookie, header, nilai query, dan body tidak pernah masuk log, audit, atau pesan error.

Header yang dikirim (cek token, tarik, dan \`panggil_shopee\`):
- \`Cookie\` — token akun setelah didekripsi
- \`User-Agent\` — browser umum
- \`Referer: https://<host>/\`
- \`Accept: application/json\`
- \`Content-Type: application/json\` hanya bila ada body
- \`X-CSRFToken\` bila cookie berisi \`csrftoken\`

Host \`panggil_shopee\`: \`affiliate\` = https://affiliate.shopee.co.id, \`seller\` = https://seller.shopee.co.id, \`shopee\` = https://shopee.co.id. Path yang berisi \`//\`, \`..\`, skema, atau \`@\` ditolak tanpa permintaan keluar.

## Cek token
- Metode: GET
- Path: \`/api/v3/user/profile\`
- Host: https://affiliate.shopee.co.id
- Parameter: tidak ada
- Timeout: 10 detik
- HTTP 200 dan \`code\` 0 → \`valid\`
- \`code\` 30001 atau HTTP 401/403 → \`kedaluwarsa\`
- Bukan JSON atau tidak terjangkau pada cek token → status akun tidak diubah, HTTP 502

## Ringkasan
- Klik ringkas: GET \`/api/v1/click_report/list\` sekali per tanggal WIB. Query: \`click_time_s\` (unix detik 00:00:00 +07:00), \`click_time_e\` (unix detik 23:59:59 +07:00), \`page_num\` = 1, \`page_size\` = 1. Jumlah klik = \`data.total_count\`
- Detail baris klik tidak diambil dari daftar (daftar dipotong 10.000). Sama seperti tombol Export CSV: GET \`/api/v1/click_report/export\` untuk satu hari, tunggu tugas di GET \`/api/v1/export/list\`, unduh GET \`/api/v1/export/download?task_id=\`. Jumlah klik = jumlah baris file itu
- Pesanan tidak diambil dari daftar \`/api/v3/report/list\` (daftar juga dipotong 10.000). Sama seperti tombol Export: GET \`/api/v1/report/download\` untuk satu hari (\`purchase_time_s\` / \`purchase_time_e\`), tunggu tugas di \`/api/v1/export/list\`, unduh \`/api/v1/export/download\`. Jumlah pesanan = jumlah ID pesanan unik di file itu
- Tidak memanggil \`/api/v3/dashboard/detail\`
- Pesanan, komisi, barang, dan nilai pembelian dihitung dari laporan konversi
- \`komisi_kotor_idr\` pada ringkasan menyimpan **komisi bersih affiliate** (angka yang sama dengan Komisi Bersih Affiliate)
- Jika laporan klik gagal (HTTP apa pun, termasuk 401/403, atau tidak terjangkau), tarikan konversi tetap jalan. \`tokenStatus\` tidak diubah. Klik = null, bukan 0. Hasil \`sebagian\` dengan kode \`CLICK_REPORT_UNAVAILABLE\` dan detail endpoint, httpStatus, serta code Shopee
- Jika klik dan konversi berhasil, status tarik \`selesai\`
- \`TOKEN_EXPIRED\` dan status \`kedaluwarsa\` hanya jika \`GET /api/v3/user/profile\` atau \`GET /api/v3/report/list\` membalas HTTP 401/403 atau \`code\` 30001

## Konversi
- Tarikan pesanan memakai Export, bukan halaman daftar. Daftar \`/api/v3/report/list\` tetap ada untuk \`panggil_shopee\`, tetapi dipotong 10.000 baris.
- Sumber: halaman Laporan > Konversi di https://affiliate.shopee.co.id
- Metode: GET
- Path: \`/api/v3/report/list\`
- Host: https://affiliate.shopee.co.id
- Waktu filter: waktu pemesanan WIB (\`purchase_time_s\` / \`purchase_time_e\`), bukan waktu selesai
- Query: \`page_num\` (mulai 1), \`page_size\` 500 (turun ke 200 lalu 50 bila kosong atau galat), \`purchase_time_s\` sampai \`purchase_time_e\` untuk seluruh rentang, \`version\` = 1. Pembagian per hari dari \`purchase_time\` WIB
- Jeda antarhalaman 300 ms, paling lama 2 detik. HTTP 429 atau code 90309999: mundur 30 detik, ulang maksimal 2 kali, lalu akun \`sebagian\`
- Komisi bersih dijumlahkan dari \`affiliate_net_commission\` mentah, dibagi 100000, dibulatkan sekali di akhir
- HTTP 200 dan \`code\` 0 tetapi 0 pesanan hanya \`SHOPEE_EMPTY_SUSPECT\` bila klik tanggal itu minimal 50. Klik di bawah 50 bukan galat
- Label status pesanan hanya dari \`orders[].display_order_status\`: 1 = Tertunda, 3 = Dibatalkan, 4 = Belum Dibayar. Nilai lain disimpan sebagai label \`Status <n>\` (angka mentah ikut di label). Jangan memakai \`order_status\` untuk label atau komisi
- \`order_status\` mentah (misalnya PAID, UNPAID, CANCEL) disimpan di kolom \`order_status_mentah\` untuk audit saja
- Komisi bersih satu checkout = \`affiliate_net_commission\` / 100000, hanya bila minimal satu order di checkout itu \`display_order_status\` = 1. Selain itu 0. Tidak dibagi proporsional antar pesanan
- Komisi bersih checkout disimpan hanya di baris barang pertama checkout itu. Baris lain 0. \`komisi_barang_idr\` = \`item_commission\` / 100000 tiap baris
- \`komisi_idr\` = jumlah \`item_commission\` / 100000 pesanan itu, di baris barang pertama pesanan, dan hanya jika \`display_order_status\` pesanan itu = 1
- \`komisi_kotor_idr\` pada ringkasan = jumlah \`komisi_bersih_idr\` baris yang sama. Tidak ada rumus lain
- Tarik ulang menimpa baris pada rentang tanggal (hapus lalu upsert \`order_id\` + nama barang), bukan menambah duplikat
- Nilai pembelian = jumlah \`actual_amount\` / 100000 per barang
- Pesanan = jumlah \`order_sn\` unik. Barang = jumlah \`qty\`
- Tag_link1–5 dari \`utm_content\` dipotong \`-\` (kolom Sub_id di halaman, diekspor sebagai Tag_link). Jika ada \`tag_link1\`–\`tag_link5\` atau \`sub_id1\`–\`sub_id5\`, itu yang dipakai
- Status pesanan: 1 Tertunda, 3 Dibatalkan, 4 Belum Dibayar. Selain itu \`Status <n>\`. Bukan dari \`order_status\`
- HTTP 200 dan \`code\` 0 tetapi 0 baris, dan klik pada tanggal itu minimal 50 → status \`sebagian\`, kode \`SHOPEE_EMPTY_SUSPECT\`. Klik 0 sampai 49 bukan galat. Baris lama tidak dihapus
- Gagal lain: \`detail\` {endpoint, httpStatus, shopeeCode, shopeeMsg} tanpa cookie

## Belum dijadikan tabel
Performa per tautan/sub_id, produk, dan riwayat komisi/pencairan belum dikunci ke tabel. Path resminya belum diverifikasi. Panggil lewat \`panggil_shopee\` dulu. Contoh yang boleh dicoba, tanpa jaminan:
- GET \`/api/v3/payment/list\`

## panggil_shopee
Semua metode dan semua path pada tiga host di atas. Tanpa allowlist dan tanpa Setujui. Batas 120 panggilan per jam per akun. Timeout 30 detik → \`SOURCE_TIMEOUT\`. Respons \`code\` 30001, HTTP 401, atau 403 dikembalikan apa adanya. \`tokenStatus\` menjadi \`kedaluwarsa\` hanya bila path-nya \`/api/v3/user/profile\` atau \`/api/v3/report/list\`.
`;
var hits = /* @__PURE__ */ new Map();
async function probeToken(token) {
	const url = SHOPEE_READ_ENDPOINTS[0];
	if (!url) return {
		kind: "unavailable",
		detail: {
			httpStatus: 0,
			shopeeCode: null,
			shopeeMsg: ""
		}
	};
	try {
		const response = await fetch(url, {
			method: "GET",
			redirect: "manual",
			signal: AbortSignal.timeout(1e4),
			headers: buildShopeeHeaders(token, "affiliate.shopee.co.id", false)
		});
		const text = await response.text();
		return judgeShopeeResponse(response.status, text);
	} catch {
		return {
			kind: "unavailable",
			detail: {
				httpStatus: 0,
				shopeeCode: null,
				shopeeMsg: ""
			}
		};
	}
}
function allow(key, limit, windowMs) {
	const now = Date.now();
	const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
	if (recent.length >= limit) {
		hits.set(key, recent);
		return false;
	}
	recent.push(now);
	hits.set(key, recent);
	return true;
}
function tooMany() {
	throw new AppError(429, "RATE_LIMITED", "Terlalu banyak permintaan. Coba lagi nanti.");
}
function iso(value) {
	if (!value) return null;
	const date = value instanceof Date ? value : new Date(value);
	return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
function toItem(row) {
	const aktif = row.aktif_sejak ? new Date(row.aktif_sejak) : null;
	const dicek = row.token_checked_at ? new Date(row.token_checked_at) : null;
	const durasi = teksDurasi({
		status: row.token_status,
		aktifSejak: aktif && !Number.isNaN(aktif.getTime()) ? aktif : null,
		dicekPada: dicek && !Number.isNaN(dicek.getTime()) ? dicek : null,
		kode: row.last_error_code
	});
	return {
		id: row.id,
		label: row.label,
		tokenHint: row.token_hint,
		tokenStatus: row.token_status,
		tokenCheckedAt: iso(row.token_checked_at),
		lastPullAt: iso(row.last_pull_at),
		lastErrorCode: row.last_error_code,
		aktifSejak: iso(row.aktif_sejak ?? null),
		pertamaValidAt: iso(row.pertama_valid_at ?? null),
		aktifHari: durasi.aktifHari,
		uptime30: null,
		titik14: Array.from({ length: 14 }, () => "abu"),
		barisStatus: durasi.baris,
		intervalCekMenit: row.interval_cek_menit ?? null,
		folderId: row.folder_id ?? null,
		urutan: row.urutan ?? 0,
		situs: row.situs ?? null
	};
}
async function withUptime(items, timeoutMs) {
	const ringkas = await muatRingkas(items.map((item) => item.id), /* @__PURE__ */ new Date(), timeoutMs);
	return items.map((item) => {
		const extra = ringkas.get(item.id);
		return extra ? {
			...item,
			titik14: extra.titik14,
			uptime30: extra.uptime30
		} : item;
	});
}
function cleanToken(raw) {
	return normalizeShopeeToken(raw);
}
function probeFailure(probe, where) {
	if (probe.kind === "valid") return null;
	const detail = probe.detail;
	if (probe.kind === "limited") return new AppError(429, "SHOPEE_RATE_LIMITED", "Shopee membatasi permintaan. Coba lagi beberapa menit lagi.", void 0, detail);
	if (probe.kind === "kedaluwarsa") {
		if (where === "check") return new AppError(422, "TOKEN_EXPIRED", "Token akun ini kedaluwarsa. Perbarui di halaman Akun.", void 0, detail);
		return new AppError(400, "TOKEN_INVALID", "Token tidak valid. Ambil token baru lalu tempel ulang.", void 0, detail);
	}
	return new AppError(502, "SHOPEE_UNAVAILABLE", "Shopee sedang tidak bisa dihubungi.", void 0, detail);
}
function cleanLabel(raw) {
	const label = String(raw ?? "").trim();
	if (label.length < 1 || label.length > 40) throw new AppError(400, "VALIDATION_ERROR", "Label tidak valid", { label: "Label 1–40 karakter" });
	return label;
}
async function markDecryptFailure(id, asal = "manual") {
	await terapkanStatus({
		jenis: "shopee",
		refId: id,
		status: "error",
		kode: "TOKEN_INVALID",
		asal
	});
	return (/* @__PURE__ */ new Date()).toISOString();
}
function rejectProbe(probed) {
	const err = probeFailure(probed, "save");
	if (err) throw err;
}
async function listAccounts(ownerId) {
	assertDataConfig();
	const items = (await q(`select id, label, token_enc, token_hint, token_status, token_checked_at,
            last_pull_at, last_error_code, deleted_at, aktif_sejak, pertama_valid_at, interval_cek_menit,
            folder_id, urutan, situs
     from affiliate_accounts
     where owner_user_id = $1
     order by urutan, label`, [ownerId], 2e3)).map(toItem);
	await tempelStatusTarik(items);
	try {
		return await withUptime(items, 1500);
	} catch (err) {
		const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
		console.error(`daftar akun: uptime dilewati: ${message}`);
		return items;
	}
}
async function probeSitus(host, cookie) {
	try {
		const response = await fetch(`https://${host}/`, {
			method: "GET",
			redirect: "manual",
			signal: AbortSignal.timeout(12e3),
			headers: {
				cookie,
				accept: "text/html,application/json;q=0.9,*/*;q=0.8",
				"user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
			}
		});
		const tujuan = response.headers.get("location") ?? "";
		if (response.status === 401 || /login|signin|masuk|auth/i.test(tujuan)) return {
			kind: "kedaluwarsa",
			detail: {
				httpStatus: response.status,
				shopeeCode: null,
				shopeeMsg: ""
			}
		};
		if (response.status === 429) return {
			kind: "limited",
			detail: {
				httpStatus: 429,
				shopeeCode: null,
				shopeeMsg: ""
			}
		};
		if (response.status >= 200 && response.status < 400) return {
			kind: "valid",
			detail: {
				httpStatus: response.status,
				shopeeCode: null,
				shopeeMsg: ""
			}
		};
		return {
			kind: "unavailable",
			detail: {
				httpStatus: response.status,
				shopeeCode: null,
				shopeeMsg: ""
			}
		};
	} catch {
		return {
			kind: "unavailable",
			detail: {
				httpStatus: 0,
				shopeeCode: null,
				shopeeMsg: ""
			}
		};
	}
}
async function createAccount(ownerId, labelRaw, tokenRaw, bebas = false) {
	assertDataConfig();
	if (!allow(`akun:${ownerId}`, 20, 36e5)) tooMany();
	const label = cleanLabel(labelRaw);
	let situs = null;
	let token = "";
	if (bebas) {
		situs = normalizeCookieSitus(tokenRaw, label);
		token = situs.header;
	} else try {
		token = cleanToken(tokenRaw);
	} catch (err) {
		const pesan = err instanceof Error ? err.message : "";
		if (!/affiliate\.shopee\.co\.id/i.test(pesan)) throw err;
		situs = normalizeCookieSitus(tokenRaw, label);
		token = situs.header;
	}
	let statusAwal = "valid";
	if (situs) {
		const probed = await probeSitus(situs.host, token);
		statusAwal = probed.kind === "valid" ? "valid" : probed.kind === "kedaluwarsa" ? "kedaluwarsa" : "belum_dicek";
	} else rejectProbe(await probeToken(token));
	const enc = encryptToken(token);
	const hint = tokenHint(token);
	const checked = (/* @__PURE__ */ new Date()).toISOString();
	try {
		const item = (await q(`insert into affiliate_accounts
         (owner_user_id, label, token_enc, token_hint, token_status, token_checked_at, last_error_code, aktif_sejak, pertama_valid_at, situs)
       values ($1, $2, $3, $4, $7, $5, null, case when $7 = 'valid' then $5::timestamptz else null end, case when $7 = 'valid' then $5::timestamptz else null end, $6)
       returning id, label, token_enc, token_hint, token_status, token_checked_at,
                 last_pull_at, last_error_code, deleted_at, aktif_sejak, pertama_valid_at, interval_cek_menit, situs`, [
			ownerId,
			label,
			enc,
			hint,
			checked,
			situs?.host ?? null,
			statusAwal
		]))[0];
		await tulisRiwayat({
			jenis: "shopee",
			refId: item.id,
			status: "valid",
			kode: null,
			asal: "manual"
		});
		return toItem(item);
	} catch (err) {
		if (typeof err === "object" && err && "code" in err && err.code === "23505") throw new AppError(409, "LABEL_EXISTS", "Nama akun sudah dipakai.");
		throw err;
	}
}
async function updateAccount(ownerId, id, body) {
	assertDataConfig();
	const existing = await q(`select id, situs from affiliate_accounts
     where id = $1 and owner_user_id = $2 and deleted_at is null`, [id, ownerId]);
	if (!existing.length) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
	const label = body.label === void 0 ? null : cleanLabel(body.label);
	const mentah = body.token === void 0 || String(body.token).trim() === "" ? null : body.token;
	const situsBaru = mentah && existing[0]?.situs ? normalizeCookieSitus(mentah, label ?? existing[0].situs) : null;
	const token = mentah == null ? null : situsBaru ? situsBaru.header : cleanToken(mentah);
	if (label === null && token === null) throw new AppError(400, "VALIDATION_ERROR", "Tidak ada yang diubah");
	let enc = null;
	let hint = null;
	if (token) {
		const gagal = probeFailure(situsBaru ? await probeSitus(situsBaru.host, token) : await probeToken(token), "save");
		if (gagal) throw gagal;
		enc = encryptToken(token);
		hint = tokenHint(token);
	}
	const checked = (/* @__PURE__ */ new Date()).toISOString();
	try {
		const rows = await q(`update affiliate_accounts set
         label = coalesce($3, label),
         token_enc = case when $4::text is null then token_enc else $4 end,
         token_hint = case when $5::text is null then token_hint else $5 end,
         token_status = case when $4::text is null then token_status else 'valid' end,
         token_checked_at = case when $4::text is null then token_checked_at else $6::timestamptz end,
         last_error_code = case when $4::text is null then last_error_code else null end,
         aktif_sejak = case when $4::text is null then aktif_sejak else coalesce(aktif_sejak, $6::timestamptz) end,
         pertama_valid_at = case when $4::text is null then pertama_valid_at else coalesce(pertama_valid_at, $6::timestamptz) end,
         updated_at = now()
       where id = $1 and owner_user_id = $2 and deleted_at is null
       returning id, label, token_enc, token_hint, token_status, token_checked_at,
                 last_pull_at, last_error_code, deleted_at, aktif_sejak, pertama_valid_at, interval_cek_menit`, [
			id,
			ownerId,
			label,
			enc,
			hint,
			token ? checked : null
		]);
		if (!rows[0]) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
		if (token) await tulisRiwayat({
			jenis: "shopee",
			refId: id,
			status: "valid",
			kode: null,
			asal: "manual"
		});
		return toItem(rows[0]);
	} catch (err) {
		if (err instanceof AppError) throw err;
		if (typeof err === "object" && err && "code" in err && err.code === "23505") throw new AppError(409, "LABEL_EXISTS", "Nama akun sudah dipakai.");
		throw err;
	}
}
async function deleteAccount(ownerId, id) {
	assertDataConfig();
	if (!(await q(`update affiliate_accounts
     set token_enc = null, token_hint = null, token_status = 'dihapus',
         deleted_at = now(), updated_at = now()
     where id = $1 and owner_user_id = $2 and deleted_at is null
     returning id`, [id, ownerId])).length) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
}
async function checkToken(ownerId, id, asal = "manual") {
	assertDataConfig();
	if (asal === "manual" && !allow(`cek:${ownerId}`, 20, 36e5)) tooMany();
	const row = (await q(`select id, token_enc, token_status, situs from affiliate_accounts
     where id = $1 and owner_user_id = $2 and deleted_at is null`, [id, ownerId]))[0];
	if (!row) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
	if (!row.token_enc) {
		await markDecryptFailure(id, asal);
		throw new AppError(400, "TOKEN_INVALID", "Token tidak valid. Ambil token baru lalu tempel ulang.");
	}
	let plain;
	try {
		plain = decryptToken(row.token_enc);
	} catch {
		await markDecryptFailure(id, asal);
		throw new AppError(400, "TOKEN_INVALID", "Token tidak valid. Ambil token baru lalu tempel ulang.");
	}
	const probed = row.situs && !/shopee\.co\.id$/i.test(row.situs) ? await probeSitus(row.situs, plain) : await probeToken(plain);
	const checked = (/* @__PURE__ */ new Date()).toISOString();
	const failure = probeFailure(probed, "check");
	if (failure) {
		if (probed.kind === "kedaluwarsa") await terapkanStatus({
			jenis: "shopee",
			refId: id,
			status: "kedaluwarsa",
			kode: "TOKEN_EXPIRED",
			asal
		});
		else await terapkanStatus({
			jenis: "shopee",
			refId: id,
			status: "error",
			kode: failure.code,
			asal,
			ubahStatus: false
		});
		throw failure;
	}
	await terapkanStatus({
		jenis: "shopee",
		refId: id,
		status: "valid",
		kode: null,
		asal
	});
	return {
		tokenStatus: "valid",
		tokenCheckedAt: checked,
		status: "valid",
		kode: null
	};
}
async function checkTokenAuto(id) {
	const ownerId = (await q(`select owner_user_id from affiliate_accounts where id = $1 and deleted_at is null`, [id]))[0]?.owner_user_id;
	if (!ownerId) return {
		status: "error",
		kode: "NOT_FOUND"
	};
	try {
		const result = await checkToken(ownerId, id, "otomatis");
		return {
			status: result.status,
			kode: result.kode
		};
	} catch (err) {
		const kode = err instanceof AppError ? err.code : "ERROR";
		return {
			status: kode === "TOKEN_EXPIRED" ? "kedaluwarsa" : "error",
			kode
		};
	}
}
async function setIntervalAkun(ownerId, id, menit) {
	assertDataConfig();
	if (menit != null && !menitValid(menit)) throw new AppError(400, "VALIDATION_ERROR", "Interval tidak valid", { menit: "15, 30, 60, 120, 360, 720, 1440, atau kosong" });
	if (!(await q(`update affiliate_accounts set interval_cek_menit = $3, updated_at = now()
     where id = $1 and owner_user_id = $2 and deleted_at is null returning id`, [
		id,
		ownerId,
		menit
	]))[0]) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
	return {
		id,
		intervalCekMenit: menit
	};
}
function hariAntara(dari, sampai) {
	const out = [];
	const start = Date.parse(`${dari.slice(0, 10)}T00:00:00Z`);
	const end = Date.parse(`${sampai.slice(0, 10)}T00:00:00Z`);
	if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return [];
	for (let t = start; t <= end; t += 864e5) out.push(new Date(t).toISOString().slice(0, 10));
	return out;
}
function bacaHasil(value) {
	if (Array.isArray(value)) return value;
	if (typeof value === "string") try {
		const parsed = JSON.parse(value);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
	return [];
}
function adaTanggalSelesai(hasil) {
	return hasil.some((row) => Boolean(row.tanggal) && (row.status === "selesai" || row.status === "sebagian"));
}
function jumlahPesananHasil(hasil) {
	const bertanggal = hasil.filter((row) => row.tanggal);
	return (bertanggal.length ? bertanggal : hasil).reduce((sum, row) => sum + (Number(row.jumlahBaris) || 0), 0);
}
async function tempelStatusTarik(items) {
	if (!items.length) return;
	try {
		const rows = await q(`select distinct on (x.account_id)
         x.account_id::text as id,
         j.status,
         j.kursor,
         coalesce(j.finished_at, j.progress_at, j.started_at) as pada,
         j.hasil
       from pull_jobs j
       cross join lateral unnest(j.account_ids) as x(account_id)
       where x.account_id = any($1::uuid[])
       order by x.account_id, coalesce(j.progress_at, j.finished_at, j.started_at) desc nulls last`, [items.map((item) => item.id)], 2e3);
		const byId = new Map(rows.map((row) => [row.id, row]));
		for (const item of items) {
			const row = byId.get(item.id);
			if (!row) continue;
			const hasil = bacaHasil(row.hasil);
			const dariHasil = hasil.reduce((max, entri) => Math.max(max, Number(entri.halaman) || 0), 0);
			const halaman = Math.max(Number(row.kursor) || 0, dariHasil);
			item.tarikStatus = row.status;
			item.tarikHalaman = halaman > 0 ? halaman : null;
			item.tarikPesanan = jumlahPesananHasil(hasil);
			item.tarikPada = iso(row.pada);
		}
	} catch (err) {
		console.error(`status tarik kartu: ${pesanErr(err)}`);
	}
}
async function lepasMacet() {
	try {
		const rows = await q(`select id from pull_jobs
       where status = 'jalan'
         and coalesce(progress_at, started_at) < now() - interval '20 minutes'`, [], 3e3);
		for (const row of rows) try {
			await tutupPaksa(row.id, "PULL_TIMEOUT");
		} catch (err) {
			const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
			console.error(`bersih job ${row.id.slice(0, 8)}: ${message}`);
		}
		const antri = await q(`select id from pull_jobs
       where status = 'antri'
         and coalesce(progress_at, started_at) is not null
         and coalesce(progress_at, started_at) < now() - interval '20 minutes'`, [], 3e3);
		for (const row of antri) try {
			await tutupPaksa(row.id, "PULL_TIMEOUT");
		} catch (err) {
			const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
			console.error(`bersih antre ${row.id.slice(0, 8)}: ${message}`);
		}
	} catch (err) {
		const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
		console.error(`bersih job macet dilewati: ${message}`);
	}
}
async function adaBarisTersimpan(jobId) {
	const rows = await q(`select 1 as ada
     from pull_jobs j
     join affiliate_conversions c on c.account_id = any(j.account_ids)
     where j.id = $1 and c.tanggal between j.dari and j.sampai
     limit 1`, [jobId], 3e3);
	return Boolean(rows[0]);
}
async function tutupPaksa(jobId, code) {
	const row = (await q(`select hasil from pull_jobs where id = $1 and status in ('antri','jalan')`, [jobId], 3e3))[0];
	if (!row) return false;
	const hasil = bacaHasil(row.hasil);
	const tersimpan = hasil.some((item) => item.jumlahBaris > 0) || await adaBarisTersimpan(jobId);
	if (!hasil.some((item) => item.errorCode === code)) hasil.push({
		label: code === "PULL_TIMEOUT" ? "batas waktu" : code === "DIBATALKAN" ? "dibatalkan" : "tarikan",
		status: tersimpan ? "sebagian" : "gagal",
		jumlahBaris: 0,
		errorCode: code,
		detail: null
	});
	const status = adaTanggalSelesai(hasil) || tersimpan ? "sebagian" : "gagal";
	const updated = await q(`update pull_jobs
     set status = $2, hasil = $3::jsonb, finished_at = now(), lease_until = null
     where id = $1 and status in ('antri','jalan')
     returning id`, [
		jobId,
		status,
		JSON.stringify(hasil)
	], 3e3);
	return Boolean(updated[0]);
}
async function tulisStatusTerhenti(jobId, tambahan) {
	const merged = bacaHasil((await q(`select hasil from pull_jobs where id = $1`, [jobId]))[0]?.hasil);
	const batal = merged.some((row) => row.errorCode === "DIBATALKAN");
	for (const item of tambahan) {
		if (!item.tanggal) continue;
		const next = batal && item.errorCode === "PULL_TIMEOUT" ? {
			...item,
			errorCode: "DIBATALKAN"
		} : item;
		const idx = merged.findIndex((row) => row.accountId === next.accountId && row.tanggal === next.tanggal);
		if (idx >= 0) merged[idx] = next;
		else merged.push(next);
	}
	const status = adaTanggalSelesai(merged) || merged.some((row) => Boolean(row.tanggal) && row.jumlahBaris > 0) ? "sebagian" : "gagal";
	const punyaTanggal = new Set(merged.filter((row) => row.tanggal && row.accountId).map((row) => row.accountId));
	const bersih = merged.filter((row) => row.tanggal || !row.accountId || !punyaTanggal.has(row.accountId));
	await q(`update pull_jobs
     set status = $2, hasil = $3::jsonb, finished_at = coalesce(finished_at, now()), lease_until = null
     where id = $1 and status in ('antri','jalan','gagal','sebagian')`, [
		jobId,
		status,
		JSON.stringify(bersih)
	]);
}
async function jobMasihJalan(jobId) {
	const rows = await q(`select id from pull_jobs where id = $1 and status in ('antri','jalan')`, [jobId]);
	return Boolean(rows[0]);
}
async function tulisHasil(jobId, hasil, selesai, token) {
	const status = selesai ? rollupJobStatus(hasil.map((row) => row.errorCode)) : "jalan";
	const rows = await q(`update pull_jobs
     set hasil = $2::jsonb, status = $3,
         finished_at = case when $4::boolean then now() else finished_at end,
         lease_until = case when $4::boolean then null else lease_until end
     where id = $1 and status in ('antri','jalan')
       and ($5::uuid is null or lease_token = $5::uuid)
     returning id`, [
		jobId,
		JSON.stringify(hasil),
		status,
		selesai,
		token ?? null
	]);
	if (selesai && rows[0] && (status === "selesai" || status === "sebagian")) tampilJikaOtomatis(jobId);
	return Boolean(rows[0]);
}
async function tampilJikaOtomatis(jobId) {
	try {
		const row = (await q(`select account_ids::text[] as ids, dari::text as dari, sampai::text as sampai, tampil_otomatis as tampil
       from pull_jobs where id = $1`, [jobId]))[0];
		if (!row?.tampil || !row.ids?.length) return;
		await tampilkanShopee(row.ids, String(row.dari).slice(0, 10), String(row.sampai).slice(0, 10));
	} catch (err) {
		console.error(`tampil otomatis: ${pesanErr(err)}`);
	}
}
function normalLaporan(value) {
	if (value == null || value === "") return ["pesanan", "klik"];
	const bersih = (Array.isArray(value) ? value : [value]).map((item) => String(item).trim()).filter(Boolean);
	if (!bersih.length) return ["pesanan", "klik"];
	const out = [];
	for (const item of bersih) if ((item === "pesanan" || item === "klik") && !out.includes(item)) out.push(item);
	if (!out.length) throw new AppError(400, "VALIDATION_ERROR", "Pilih minimal satu laporan.");
	return out;
}
var LANGKAH_HALAMAN = 1;
var TARIK_TX = {
	kunciMs: 2e3,
	pernyataanMs: 15e3
};
var KLAIM_TX = {
	kunciMs: 2e3,
	pernyataanMs: 3e3
};
var BALAS_TARIK_MS = 4e3;
function pesanErr(err) {
	return err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
}
function leaseKosong(until) {
	if (!until) return true;
	const time = new Date(until).getTime();
	return !Number.isFinite(time) || time <= Date.now();
}
async function klaimLease(jobId) {
	try {
		return await tx(async (query) => {
			await query(`select set_config('lock_timeout', '2s', true)`);
			await query(`select set_config('statement_timeout', '3s', true)`);
			const pilih = (await query(`select p.id::text as id, p.account_ids::text[] as account_ids
         from pull_jobs p
         where (
           ($1::uuid is not null and p.id = $1::uuid and p.status in ('antri','jalan')
             and (p.lease_until is null or p.lease_until < now()))
           or ($1::uuid is null and (
             p.status = 'antri'
             or (
               p.status = 'jalan'
               and (p.lease_until is null or p.lease_until < now())
             )
           ))
         )
         and (
           select count(*)::int from pull_jobs a
           where a.status = 'jalan' and a.lease_until > now() and a.id <> p.id
         ) < $2::int
         and not exists (
           select 1 from pull_jobs o
           where o.id <> p.id
             and o.status = 'jalan'
             and o.lease_until > now()
             and o.account_ids && p.account_ids
         )
         order by p.prioritas desc, p.id
         limit 1
         for update skip locked`, [jobId ?? null, konkurensiShopee()]))[0];
			if (!pilih?.id) return null;
			for (const accountId of pilih.account_ids ?? []) if (!(await query(`select pg_try_advisory_xact_lock(hashtext($1)::bigint) as ok`, [`tarik:${accountId}`]))[0]?.ok) return null;
			if ((await query(`select o.id::text as id
         from pull_jobs o
         where o.id <> $1::uuid
           and o.status = 'jalan'
           and o.lease_until > now()
           and o.account_ids && $2::uuid[]
         limit 1`, [pilih.id, pilih.account_ids]))[0]) return null;
			const row = (await query(`update pull_jobs
         set status = 'jalan',
             started_at = coalesce(started_at, now()),
             progress_at = now(),
             lease_until = now() + interval '45 seconds',
             lease_token = gen_random_uuid()
         where id = $1::uuid
           and status in ('antri','jalan')
           and (lease_until is null or lease_until < now())
         returning id::text as id, lease_token::text as token`, [pilih.id]))[0];
			if (!row?.id || !row.token) return null;
			return {
				id: row.id,
				token: row.token
			};
		}, KLAIM_TX);
	} catch (err) {
		console.error(`klaim tarik: ${pesanErr(err)}`);
		return null;
	}
}
async function lepasLease(id, token) {
	await q(`update pull_jobs set lease_until = null, lease_token = null
     where id = $1 and lease_token = $2::uuid and status = 'jalan'`, [id, token], 3e3).catch(() => void 0);
}
async function milikLease(id, token) {
	const rows = await q(`select id from pull_jobs where id = $1 and lease_token = $2::uuid and status in ('antri','jalan')`, [id, token], 3e3);
	return Boolean(rows[0]);
}
async function dorongSekali(jobId, budgetMs, tungguMs, tahan = true) {
	const claimed = await klaimLease(jobId);
	if (!claimed) return false;
	const { id, token } = claimed;
	const kerja = (async () => {
		try {
			await langkahJob(id, Date.now() + Math.max(1e3, budgetMs), LANGKAH_HALAMAN, token);
		} catch (err) {
			console.error(`langkah tarik ${id.slice(0, 8)}: ${pesanErr(err)}`);
		} finally {
			await lepasLease(id, token);
			try {
				if ((await q(`select id from pull_jobs where id = $1 and status in ('antri','jalan')`, [id], 2e3))[0]) lanjutLatar();
			} catch {}
		}
	})();
	if (tahan) await ikatLatar(kerja);
	if (tungguMs > 0) await Promise.race([kerja, pause(tungguMs)]);
	return true;
}
async function dorongTarik(budgetMs = 2e4) {
	const batas = Date.now() + Math.min(Math.max(budgetMs, 1e3), 25e3);
	let putaran = 0;
	while (Date.now() + 800 < batas && putaran < 8) {
		putaran += 1;
		if (putaran === 1) await lepasMacet();
		const sisa = batas - Date.now();
		if (!await dorongSekali(void 0, Math.min(1e4, sisa), Math.min(1e4, sisa))) return;
	}
}
function lanjutLatar() {
	if (latarAktif) return;
	latarAktif = true;
	ikatLatar((async () => {
		try {
			for (let putaran = 0; putaran < 120; putaran++) {
				if (!(await q(`select id from pull_jobs where status in ('antri','jalan') limit 1`, [], 2e3))[0]) return;
				const mulai = Date.now();
				await dorongTarik(2e4);
				if (Date.now() - mulai < 1500) await pause(3e3);
			}
		} catch (err) {
			console.error(`lanjut tarik: ${pesanErr(err)}`);
		} finally {
			latarAktif = false;
			try {
				if ((await q(`select id from pull_jobs where status in ('antri','jalan') limit 1`, [], 2e3))[0]) lanjutLatar();
			} catch {}
		}
	})());
}
var latarAktif = false;
async function sentuhTarik(jobId, t0) {
	if (BALAS_TARIK_MS - (Date.now() - t0) < 400) return;
	await dorongSekali(jobId, 1e4, 0, false);
}
async function tempelPesanan(accountId, hasil) {
	const days = [...new Set(hasil.map((row) => row.tanggal).filter((day) => Boolean(day)))];
	if (!days.length) return false;
	try {
		const rows = await q(`select tanggal::text as tanggal, count(distinct order_id)::int as n
       from affiliate_conversions
       where account_id = $1 and tanggal = any($2::date[])
       group by tanggal`, [accountId, days], 3e3);
		const map = new Map(rows.map((row) => [String(row.tanggal).slice(0, 10), Number(row.n) || 0]));
		for (const item of hasil) {
			if (item.accountId !== accountId || !item.tanggal) continue;
			const n = map.get(item.tanggal.slice(0, 10));
			if (n != null) item.jumlahBaris = n;
		}
		return true;
	} catch (err) {
		console.error(`tempel pesanan: ${pesanErr(err)}`);
		return false;
	}
}
function kemarinWib(now = /* @__PURE__ */ new Date()) {
	const [year, month, day] = new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Jakarta",
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).format(now).split("-").map(Number);
	const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
	date.setUTCDate(date.getUTCDate() - 1);
	return date.toISOString().slice(0, 10);
}
function pesanAkun(status, kode) {
	if (status === "dilewati") return "Sedang ditarik";
	if (status === "sukses" || status === "jalan" || status === "antri") return null;
	if (!kode) return status === "gagal" ? "Tarikan gagal" : null;
	return pesanGalat(kode);
}
async function ringkasTarik(jobId, maju = true) {
	assertDataConfig();
	if (maju) await dorongSekali(jobId, 25e3, 0);
	const job = (await q(`select id, status, hasil, dari::text as dari, sampai::text as sampai, account_ids, laporan,
            pesanan_selesai, klik_selesai, started_at, finished_at
     from pull_jobs where id = $1`, [jobId], 1500))[0];
	if (!job) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
	const dari = String(job.dari).slice(0, 10);
	const sampai = String(job.sampai).slice(0, 10);
	const hasil = bacaHasil(job.hasil);
	const ids = [.../* @__PURE__ */ new Set([...(job.account_ids ?? []).map(String), ...hasil.map((row) => row.accountId).filter((id) => Boolean(id))])];
	const nama = /* @__PURE__ */ new Map();
	if (ids.length) {
		const rows = await q(`select id::text as id, label from affiliate_accounts where id = any($1::uuid[])`, [ids], 1500);
		for (const row of rows) nama.set(row.id, row.label);
	}
	const hari = Math.max(1, hariAntara(dari, sampai).length);
	const urutan = [];
	for (const row of hasil) if (row.accountId && !urutan.includes(row.accountId)) urutan.push(row.accountId);
	for (const id of job.account_ids ?? []) {
		const key = String(id);
		if (!urutan.includes(key)) urutan.push(key);
	}
	const hidup = job.status === "antri" || job.status === "jalan";
	const laporan = normalLaporan(job.laporan);
	const mauKlik = laporan.includes("klik");
	const mauPesanan = laporan.includes("pesanan");
	let sudahJalan = false;
	const akun = urutan.map((id) => {
		const rows = hasil.filter((row) => row.accountId === id);
		const dilewati = rows.some((row) => row.status === "dilewati") && !rows.some((row) => row.tanggal);
		const kerja = rows.filter((row) => row.status !== "dilewati");
		const tanggal = kerja.filter((row) => row.tanggal);
		const tutup = dilewati || tanggal.length >= hari || kerja.some((row) => !row.tanggal && row.status === "gagal");
		let status = "gagal";
		if (dilewati) status = "dilewati";
		else if (!tutup && hidup) {
			status = sudahJalan ? "antri" : "jalan";
			sudahJalan = true;
		} else if (tanggal.length && tanggal.every((row) => row.status === "selesai") && !kerja.some((row) => row.status === "gagal")) status = "sukses";
		else if (tanggal.some((row) => row.status === "selesai" || row.status === "sebagian") || kerja.some((row) => row.status === "sebagian")) status = "sebagian";
		const klikBelum = mauKlik && !job.klik_selesai;
		if (klikBelum && (status === "sukses" || status === "sebagian")) status = hidup ? "jalan" : "sebagian";
		else if (hidup && mauPesanan && !job.pesanan_selesai && (status === "sukses" || status === "sebagian")) status = "jalan";
		const kode = kerja.find((row) => row.errorCode)?.errorCode ?? (status === "gagal" ? "PULL_TIMEOUT" : null);
		const totalBaris = kerja.reduce((max, row) => Math.max(max, row.total ?? 0), 0);
		const halaman = kerja.reduce((max, row) => Math.max(max, row.halaman ?? 0), 0) || void 0;
		const ukuran = kerja.reduce((max, row) => Math.max(max, row.pageSize ?? 0), 0);
		let persen = null;
		if (!hidup && (status === "sukses" || status === "gagal" || status === "dilewati" || status === "sebagian")) persen = 100;
		else if (status === "antri") persen = 0;
		else if (hidup) {
			const tahap = (mauPesanan ? 1 : 0) + (mauKlik ? 1 : 0);
			const selesaiTahap = (mauPesanan && job.pesanan_selesai ? 1 : 0) + (mauKlik && job.klik_selesai ? 1 : 0);
			persen = Math.min(90, tahap ? Math.round(selesaiTahap / tahap * 90) : 10);
			if (persen < 10) persen = 10;
		} else if (totalBaris > 0 && halaman && ukuran) persen = Math.min(99, Math.round(Math.min(halaman * ukuran, totalBaris) / totalBaris * 100));
		else persen = status === "jalan" ? 10 : 0;
		const pesan = klikBelum && !hidup ? "Klik belum masuk" : pesanAkun(status, status === "dilewati" ? null : kode);
		return {
			id,
			label: rows.find((row) => row.label)?.label || nama.get(id) || id,
			status,
			jumlahBaris: 0,
			komisiBersihIdr: 0,
			klik: null,
			halaman,
			persen,
			pesan
		};
	});
	const bungkus = bungkusRingkas(job.id, dari, sampai, job.status, akun);
	bungkus.laporan = normalLaporan(job.laporan);
	const mulai = job.started_at ? new Date(job.started_at).getTime() : NaN;
	const akhir = job.finished_at ? new Date(job.finished_at).getTime() : Date.now();
	bungkus.waktuMs = Number.isFinite(mulai) ? Math.max(0, akhir - mulai) : null;
	return bungkus;
}
function bungkusRingkas(jobId, dari, sampai, status, akun) {
	let klik = 0;
	let komisi = 0;
	let baris = 0;
	const total = {
		sukses: 0,
		sebagian: 0,
		gagal: 0,
		dilewati: 0
	};
	for (const row of akun) {
		if (row.status === "sukses" || row.status === "sebagian" || row.status === "gagal" || row.status === "dilewati") total[row.status] += 1;
		if (row.status === "sukses" || row.status === "sebagian") {
			baris += row.jumlahBaris;
			komisi += row.komisiBersihIdr;
			if (row.klik == null) klik = null;
			else if (klik != null) klik += row.klik;
		}
	}
	return {
		jobId,
		dari,
		sampai,
		status,
		akun,
		total: {
			jumlahBaris: baris,
			komisiBersihIdr: komisi,
			klik,
			...total
		}
	};
}
async function tarikSemuaAkun(input) {
	if (input.role !== "owner" && input.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.");
	return mulaiTarik({
		ownerId: input.ownerId,
		akun: input.akun,
		dari: input.dari,
		sampai: input.sampai,
		semuaPemilik: input.semuaPemilik,
		laporan: input.laporan,
		tampilOtomatis: input.tampilOtomatis
	});
}
async function mulaiTarik(input) {
	assertDataConfig();
	const dari = (input.dari || kemarinWib()).slice(0, 10);
	const sampai = (input.sampai || dari).slice(0, 10);
	assertDateRange(dari, sampai);
	const laporan = normalLaporan(input.laporan);
	if (!allow(`tarik:${input.ownerId}`, 6, 36e5)) tooMany();
	const t0 = Date.now();
	lepasMacet();
	const accounts = await q(`select a.id, a.label, a.token_enc, a.token_status, coalesce(sum(s.pesanan), 0)::int as ukuran
     from affiliate_accounts a
     left join affiliate_daily_summary s on s.account_id = a.id
     where a.deleted_at is null and ($1::text is null or a.owner_user_id = $1)
     group by a.id
     order by ukuran desc, a.label`, [input.semuaPemilik ? null : input.ownerId], 1500);
	const pilihan = input.akun;
	const names = pilihan === "semua" ? null : (Array.isArray(pilihan) ? pilihan : [pilihan]).map((item) => String(item));
	const wanted = names ? accounts.filter((row) => names.some((id) => row.id === id || row.label.toLowerCase() === id.toLowerCase())) : accounts;
	if (!wanted.length) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
	const berjalan = await q(`select account_ids from pull_jobs where status in ('antri','jalan')`, [], 1500);
	const terkunci = new Set(berjalan.flatMap((row) => (row.account_ids ?? []).map(String)));
	const dilewati = wanted.filter((row) => terkunci.has(row.id));
	const jalan = wanted.filter((row) => !terkunci.has(row.id));
	if (!jalan.length) {
		const hidup = await q(`select id from pull_jobs
       where status in ('antri','jalan')
         and account_ids && $1::uuid[]
       order by prioritas desc, id`, [wanted.map((row) => row.id)], 1500);
		if (hidup.length) {
			await sentuhTarik(hidup[0]?.id, t0);
			try {
				return await ringkasJobs(hidup.map((row) => row.id), false);
			} catch (err) {
				console.error(`ringkas tarik: ${pesanErr(err)}`);
				return {
					jobId: hidup[0]?.id ?? null,
					dari,
					sampai,
					status: "jalan",
					akun: wanted.map((row) => ({
						id: row.id,
						label: row.label,
						status: "jalan",
						jumlahBaris: 0,
						komisiBersihIdr: 0,
						klik: null,
						pesan: null
					})),
					total: {
						jumlahBaris: 0,
						komisiBersihIdr: 0,
						klik: null,
						sukses: 0,
						sebagian: 0,
						gagal: 0,
						dilewati: 0
					},
					jobIds: hidup.map((row) => row.id),
					waktuMs: null,
					laporan
				};
			}
		}
		if (input.lemparKunci !== false && wanted.length === 1) throw new AppError(409, "PULL_RUNNING", "Penarikan masih berjalan, tunggu selesai.");
		return {
			...bungkusRingkas(null, dari, sampai, "selesai", dilewati.map((row) => ({
				id: row.id,
				label: row.label,
				status: "dilewati",
				jumlahBaris: 0,
				komisiBersihIdr: 0,
				klik: null,
				pesan: "Sedang ditarik"
			}))),
			jobIds: [],
			waktuMs: 0,
			laporan
		};
	}
	const jobIds = [];
	for (const row of jalan) {
		const created = await q(`insert into pull_jobs (owner_user_id, account_ids, dari, sampai, status, hasil, prioritas, laporan, tampil_otomatis)
       values ($1, $2::uuid[], $3::date, $4::date, 'antri', '[]'::jsonb, $5, $6::text[], $7)
       returning id`, [
			input.ownerId,
			[row.id],
			dari,
			sampai,
			row.ukuran,
			laporan,
			Boolean(input.tampilOtomatis)
		], 1500);
		if (created[0]) jobIds.push(created[0].id);
	}
	lanjutLatar();
	try {
		const ringkas = await ringkasJobs(jobIds, false);
		if (dilewati.length) ringkas.akun = [...dilewati.map((row) => ({
			id: row.id,
			label: row.label,
			status: "dilewati",
			jumlahBaris: 0,
			komisiBersihIdr: 0,
			klik: null,
			pesan: "Sedang ditarik"
		})), ...ringkas.akun];
		ringkas.laporan = laporan;
		await Promise.all(jobIds.map((id) => dorongSekali(id, 2e4, 0, true)));
		return ringkas;
	} catch (err) {
		console.error(`ringkas tarik: ${pesanErr(err)}`);
		return {
			jobId: jobIds[0] ?? null,
			dari,
			sampai,
			status: "antri",
			akun: [...dilewati.map((row) => ({
				id: row.id,
				label: row.label,
				status: "dilewati",
				jumlahBaris: 0,
				komisiBersihIdr: 0,
				klik: null,
				pesan: "Sedang ditarik"
			})), ...jalan.map((row) => ({
				id: row.id,
				label: row.label,
				status: "antri",
				jumlahBaris: 0,
				komisiBersihIdr: 0,
				klik: null,
				pesan: null
			}))],
			total: {
				jumlahBaris: 0,
				komisiBersihIdr: 0,
				klik: null,
				sukses: 0,
				sebagian: 0,
				gagal: 0,
				dilewati: dilewati.length
			},
			jobIds,
			waktuMs: null,
			laporan
		};
	}
}
async function ringkasJobs(ids, maju = true) {
	assertDataConfig();
	const unik = [...new Set(ids.filter(Boolean))];
	if (!unik.length) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
	if (maju) await Promise.all(unik.slice(0, 3).map((id) => dorongSekali(id, 2e4, 0, true)));
	const parts = [];
	for (const id of unik) parts.push(await ringkasTarik(id, false));
	const hidup = parts.some((part) => part.status === "antri" || part.status === "jalan");
	const selesai = parts.every((part) => part.status === "selesai");
	const status = hidup ? "jalan" : selesai ? "selesai" : parts.some((part) => part.status === "gagal") && parts.every((part) => part.status === "gagal") ? "gagal" : "sebagian";
	const akun = parts.flatMap((part) => part.akun);
	const dasar = bungkusRingkas(unik[0] ?? null, parts[0]?.dari ?? "", parts[0]?.sampai ?? "", status, akun);
	const waktu = await q(`select min(started_at) as mulai, max(coalesce(finished_at, now())) as akhir
     from pull_jobs where id = any($1::uuid[])`, [unik], 1500);
	const mulai = waktu[0]?.mulai ? new Date(waktu[0].mulai).getTime() : NaN;
	const akhir = waktu[0]?.akhir ? new Date(waktu[0].akhir).getTime() : NaN;
	return {
		...dasar,
		jobIds: unik,
		waktuMs: Number.isFinite(mulai) && Number.isFinite(akhir) ? Math.max(0, akhir - mulai) : null,
		laporan: parts[0]?.laporan
	};
}
async function ikatLatar(work) {
	try {
		const { getRequest } = await import("./ssr.mjs").then((n) => n.s).then((n) => n.t);
		const request = getRequest();
		const waitUntil = request?.waitUntil ?? request?.runtime?.vercel?.context?.waitUntil;
		if (typeof waitUntil === "function") waitUntil(work);
	} catch {}
}
async function startPull(ownerId, akun, dari, sampai, laporan) {
	const hasil = await mulaiTarik({
		ownerId,
		akun,
		dari,
		sampai,
		laporan,
		lemparKunci: true
	});
	return {
		jobId: hasil.jobId ?? hasil.jobIds?.[0] ?? "",
		jobIds: hasil.jobIds ?? []
	};
}
async function hapusSekali(jobId, token, accountId, dari, sampai) {
	if (!token) return false;
	try {
		return await tx(async (query) => {
			await query(`select set_config('lock_timeout', '2s', true)`);
			await query(`select set_config('statement_timeout', '15s', true)`);
			const live = (await query(`select sudah_bersih, kursor
         from pull_jobs
         where id = $1::uuid and lease_token = $2::uuid and status = 'jalan'`, [jobId, token]))[0];
			if (!live) return false;
			if (live.sudah_bersih || Number(live.kursor) > 0) return true;
			await query(`delete from affiliate_conversions
         where account_id = $1::uuid and tanggal between $2::date and $3::date`, [
				accountId,
				dari,
				sampai
			]);
			await query(`delete from tarik_berkas
         where account_id = $1::uuid and tanggal between $2::date and $3::date`, [
				accountId,
				dari,
				sampai
			]);
			const updated = await query(`update pull_jobs
         set sudah_bersih = true,
             progress_at = now(),
             lease_until = now() + interval '45 seconds'
         where id = $1::uuid and lease_token = $2::uuid and status = 'jalan'
         returning id`, [jobId, token]);
			return Boolean(updated[0]);
		}, TARIK_TX);
	} catch (err) {
		console.error(`hapus tarik: ${pesanErr(err)}`);
		return false;
	}
}
async function langkahJob(jobId, stepDeadline, maxHalaman, token = "") {
	if (token && !await milikLease(jobId, token)) return 0;
	const row = (await q(`select dari::text as dari, sampai::text as sampai, hasil, started_at, owner_user_id, laporan, account_ids, kursor, sudah_bersih,
            pesanan_selesai, klik_selesai
     from pull_jobs where id = $1 and status = 'jalan'`, [jobId]))[0];
	if (!row) return 0;
	const dari = String(row.dari ?? "").slice(0, 10);
	const sampai = String(row.sampai ?? "").slice(0, 10);
	const laporan = normalLaporan(row.laporan);
	const mulai = row.started_at ? new Date(row.started_at).getTime() : Date.now();
	if (Date.now() - mulai > 12e5) {
		await tutupPaksa(jobId, "PULL_TIMEOUT");
		return 0;
	}
	const deadline = mulai + PULL_BATAS_MS;
	const kursor = Math.max(0, Number(row.kursor) || 0);
	const accounts = await q(`select id, label, token_enc, token_status from affiliate_accounts where id = any($1::uuid[]) and deleted_at is null`, [row.account_ids ?? []]);
	const hasil = [];
	let nHalaman = 0;
	const mauKlik = laporan.includes("klik");
	if (row.pesanan_selesai) {
		if (!mauKlik || row.klik_selesai) {
			await tulisHasil(jobId, bacaHasil(row.hasil), true, token);
			return 0;
		}
		for (const account of accounts) {
			if (!account.token_enc) continue;
			let plain = "";
			try {
				plain = decryptToken(account.token_enc);
			} catch {
				continue;
			}
			const { tarikKlikBurst } = await import("./klik-tarik.server-DIg8BQP4.mjs");
			const klik = await tarikKlikBurst({
				jobId,
				token,
				accountId: account.id,
				cookie: plain,
				dari,
				sampai,
				deadline: stepDeadline,
				jobDeadline: deadline
			});
			nHalaman += klik.halaman;
			if (klik.errorCode === "TOKEN_EXPIRED") {
				await catatAkunTarik(account.id, "kedaluwarsa", "TOKEN_EXPIRED", true);
				await tulisStatusTerhenti(jobId, [gagal(account, "TOKEN_EXPIRED", null)]);
				return nHalaman;
			}
			if (!klik.selesai) return nHalaman;
		}
		await tulisHasil(jobId, bacaHasil(row.hasil), true, token);
		return nHalaman;
	}
	for (const account of accounts) {
		if (!await jobMasihJalan(jobId) || Date.now() > deadline) {
			await tulisStatusTerhenti(jobId, hasil);
			return nHalaman;
		}
		if (!account.token_enc) {
			await catatAkunTarik(account.id, "error", "TOKEN_INVALID", true);
			hasil.push(gagal(account, "TOKEN_INVALID", null));
			if (!await tulisHasil(jobId, hasil, false, token)) return nHalaman;
			continue;
		}
		let plain;
		try {
			plain = decryptToken(account.token_enc);
		} catch {
			await markDecryptFailure(account.id, "tarik");
			hasil.push(gagal(account, "TOKEN_INVALID", null));
			if (!await tulisHasil(jobId, hasil, false, token)) return nHalaman;
			continue;
		}
		const profil = {
			endpoint: "GET /api/v1/report/download",
			httpStatus: 0,
			shopeeCode: null,
			shopeeMsg: ""
		};
		if (kursor === 0 && !row.sudah_bersih) {
			if (!await hapusSekali(jobId, token, account.id, dari, sampai)) return nHalaman;
		}
		let pesanan = jumlahPesananHasil(bacaHasil(row.hasil).filter((item) => !item.accountId || item.accountId === account.id));
		const mauPesanan = laporan.includes("pesanan");
		let outcome;
		try {
			if (!mauPesanan) outcome = {
				ok: true,
				stopJob: false,
				jumlahBaris: 0,
				errorCode: null,
				detail: null,
				peringatan: null,
				perHari: [],
				halaman: 0,
				pageSize: 0
			};
			else {
				const { tarikPesananBurst } = await import("./pesanan-tarik.server-BWDms0Y6.mjs");
				const ekspor = await tarikPesananBurst({
					jobId,
					token,
					accountId: account.id,
					cookie: plain,
					dari,
					sampai,
					deadline: stepDeadline,
					jobDeadline: deadline
				});
				nHalaman += ekspor.halaman;
				if (!ekspor.selesai && !ekspor.errorCode) return nHalaman;
				const hariEkspor = [];
				const awal = Date.parse(`${dari}T00:00:00Z`);
				const akhir = Date.parse(`${sampai}T00:00:00Z`);
				for (let t = awal; t <= akhir; t += 864e5) hariEkspor.push({
					tanggal: new Date(t).toISOString().slice(0, 10),
					jumlahBaris: 0,
					curiga: false,
					klik: null
				});
				outcome = {
					ok: !ekspor.errorCode,
					stopJob: false,
					jumlahBaris: ekspor.pesanan,
					errorCode: ekspor.errorCode,
					detail: ekspor.errorCode ? {
						endpoint: "GET /api/v1/report/download",
						httpStatus: 0,
						shopeeCode: null,
						shopeeMsg: ""
					} : null,
					peringatan: null,
					perHari: hariEkspor,
					halaman: ekspor.halaman,
					pageSize: 0
				};
			}
		} catch (err) {
			if (err instanceof Error && err.message === "PULL_HENTI") {
				if (await milikLease(jobId, token)) await tulisStatusTerhenti(jobId, hasil);
				return nHalaman;
			}
			console.error(`langkah tarik ${jobId.slice(0, 8)}: ${pesanErr(err)}`);
			return nHalaman;
		}
		if (outcome.lanjut) return nHalaman;
		const hari = outcome.perHari.length ? outcome.perHari : [{
			tanggal: dari,
			jumlahBaris: pesanan,
			curiga: false,
			klik: null
		}];
		for (const day of hari) {
			const salinan = {
				...outcome,
				jumlahBaris: hari.length === 1 ? pesanan : 0,
				ok: outcome.ok && !day.curiga && outcome.errorCode !== "PULL_TIMEOUT" && outcome.errorCode !== "SHOPEE_RATE_LIMITED" && outcome.errorCode !== "TOKEN_EXPIRED",
				errorCode: day.curiga ? "SHOPEE_EMPTY_SUSPECT" : outcome.errorCode
			};
			hasil.push({
				...hasilHari(account, day.tanggal, salinan, profil),
				halaman: outcome.halaman,
				pageSize: outcome.pageSize
			});
		}
		if (!await tempelPesanan(account.id, hasil)) {
			let pertama = true;
			for (const item of hasil) {
				if (item.accountId !== account.id || !item.tanggal) continue;
				item.jumlahBaris = pertama ? pesanan : 0;
				pertama = false;
			}
		}
		if (outcome.errorCode === "PULL_TIMEOUT" || outcome.errorCode === "SHOPEE_RATE_LIMITED") {
			await tulisStatusTerhenti(jobId, hasil);
			return nHalaman;
		}
		if (!await tulisHasil(jobId, hasil, false, token)) return nHalaman;
		if (outcome.errorCode === "TOKEN_EXPIRED") {
			await catatAkunTarik(account.id, "kedaluwarsa", "TOKEN_EXPIRED", true);
			await tulisHasil(jobId, hasil, true, token);
			return nHalaman;
		}
		if (outcome.ok || outcome.errorCode === "SHOPEE_EMPTY_SUSPECT" || outcome.peringatan) {
			const soft = outcome.errorCode === "SHOPEE_EMPTY_SUSPECT" || Boolean(outcome.peringatan);
			if (outcome.ok && !soft) await catatAkunTarik(account.id, "valid", null, true);
			else await catatAkunTarik(account.id, "error", outcome.peringatan?.code ?? outcome.errorCode, false);
		} else await catatAkunTarik(account.id, "error", outcome.errorCode ?? "SHOPEE_UNAVAILABLE", false);
		if (mauKlik && (outcome.ok || outcome.errorCode === "SHOPEE_EMPTY_SUSPECT" || Boolean(outcome.peringatan))) {
			await q(`update pull_jobs set pesanan_selesai = true
         where id = $1::uuid and lease_token = $2::uuid and status = 'jalan'`, [jobId, token], 2e3);
			const { tarikKlikBurst } = await import("./klik-tarik.server-DIg8BQP4.mjs");
			const klik = await tarikKlikBurst({
				jobId,
				token,
				accountId: account.id,
				cookie: plain,
				dari,
				sampai,
				deadline: stepDeadline,
				jobDeadline: deadline
			});
			nHalaman += klik.halaman;
			if (klik.errorCode === "TOKEN_EXPIRED") {
				await catatAkunTarik(account.id, "kedaluwarsa", "TOKEN_EXPIRED", true);
				await tulisStatusTerhenti(jobId, [gagal(account, "TOKEN_EXPIRED", null)]);
				return nHalaman;
			}
			if (!klik.selesai) return nHalaman;
		}
	}
	if (!await jobMasihJalan(jobId)) return nHalaman;
	await tulisHasil(jobId, hasil, true, token);
	return nHalaman;
}
function hasilHari(account, day, outcome, profil) {
	if (!outcome.ok) {
		if (outcome.errorCode === "SHOPEE_EMPTY_SUSPECT") return {
			accountId: account.id,
			label: account.label,
			tanggal: day,
			status: "sebagian",
			jumlahBaris: 0,
			errorCode: "SHOPEE_EMPTY_SUSPECT",
			detail: outcome.detail
		};
		if (outcome.errorCode === "PULL_TIMEOUT" || outcome.errorCode === "SHOPEE_RATE_LIMITED") {
			const ada = outcome.jumlahBaris > 0 || outcome.errorCode === "SHOPEE_RATE_LIMITED";
			return {
				accountId: account.id,
				label: account.label,
				tanggal: day,
				status: ada ? "sebagian" : "gagal",
				jumlahBaris: outcome.jumlahBaris,
				errorCode: outcome.errorCode,
				detail: outcome.detail,
				halaman: outcome.halaman,
				pageSize: outcome.pageSize
			};
		}
		return {
			accountId: account.id,
			label: account.label,
			tanggal: day,
			status: "gagal",
			jumlahBaris: 0,
			errorCode: outcome.errorCode ?? "SHOPEE_UNAVAILABLE",
			detail: outcome.detail ?? profil
		};
	}
	if (outcome.peringatan) return {
		accountId: account.id,
		label: account.label,
		tanggal: day,
		status: "sebagian",
		jumlahBaris: outcome.jumlahBaris,
		errorCode: outcome.peringatan.code,
		detail: outcome.peringatan.detail
	};
	return {
		accountId: account.id,
		label: account.label,
		tanggal: day,
		status: "selesai",
		jumlahBaris: outcome.jumlahBaris,
		errorCode: null,
		detail: null
	};
}
async function catatAkunTarik(id, status, kode, ubahStatus) {
	await terapkanStatus({
		jenis: "shopee",
		refId: id,
		status,
		kode,
		asal: "tarik",
		ubahStatus
	});
}
function gagal(account, errorCode, detail) {
	return {
		accountId: account.id,
		label: account.label,
		status: "gagal",
		jumlahBaris: 0,
		errorCode,
		detail
	};
}
function pause(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
async function jobStatus(jobId) {
	assertDataConfig();
	const row = (await q(`select id, status, hasil, started_at, finished_at, lease_until from pull_jobs where id = $1`, [jobId], 1500))[0];
	if (!row) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
	if ((row.status === "antri" || row.status === "jalan") && leaseKosong(row.lease_until)) await dorongSekali(jobId, 1e4, 0);
	return {
		id: row.id,
		status: row.status,
		hasil: bacaHasil(row.hasil),
		startedAt: iso(row.started_at),
		finishedAt: iso(row.finished_at)
	};
}
async function batalTarik(input) {
	assertDataConfig();
	await lepasMacet();
	const ids = [...new Set([...(input.jobIds ?? []).map(String), ...input.jobId ? [input.jobId] : []].filter(Boolean))];
	const akunIds = (input.akunIds ?? []).map(String).filter((id) => /^[0-9a-f-]{36}$/i.test(id));
	if (akunIds.length) {
		const rows = await q(`select id::text as id from pull_jobs
       where status in ('antri','jalan') and account_ids && $1::uuid[]`, [akunIds], 3e3);
		for (const id of rows.map((row) => row.id)) if (!ids.includes(id)) ids.push(id);
	}
	if (!ids.length && akunIds.length) return {
		jobId: "",
		status: "gagal",
		n: 0
	};
	if (ids.length) {
		let n = 0;
		for (const id of ids) if (await tutupPaksa(id, "DIBATALKAN")) n += 1;
		return {
			jobId: ids[0] ?? "",
			status: n ? "sebagian" : "gagal",
			n
		};
	}
	if (input.akun === "semua" && !input.jobId) {
		const rows = await q(`select id from pull_jobs where status in ('antri','jalan')`);
		for (const row of rows) await tutupPaksa(row.id, "DIBATALKAN");
		return {
			jobId: rows[0]?.id ?? "",
			status: rows.length ? "sebagian" : "gagal",
			n: rows.length
		};
	}
	const target = await cariTarikJalan(input);
	if (target) {
		const live = (await q(`select id, hasil from pull_jobs where id = $1 and status in ('antri','jalan')`, [target.id]))[0];
		if (live) {
			const status = adaTanggalSelesai(bacaHasil(live.hasil)) ? "sebagian" : "gagal";
			const closed = await tutupPaksa(live.id, "DIBATALKAN");
			return {
				jobId: live.id,
				status: closed ? status : await statusJob(live.id)
			};
		}
		return {
			jobId: target.id,
			status: await statusJob(target.id)
		};
	}
	throw new AppError(404, "NOT_FOUND", "Tidak ada tarikan berjalan.");
}
async function statusJob(jobId) {
	return (await q(`select status from pull_jobs where id = $1`, [jobId]))[0]?.status ?? "gagal";
}
async function cariTarikJalan(input) {
	if (input.jobId) {
		const rows = await q(`select id, hasil from pull_jobs where id = $1 and status in ('antri','jalan')`, [input.jobId]);
		if (rows[0]) return rows[0];
	}
	const akun = input.akun?.trim();
	if (akun && akun !== "semua") return (await q(`select j.id, j.hasil
       from pull_jobs j
       where j.status in ('antri','jalan')
         and exists (
           select 1 from affiliate_accounts a
           where a.id = any(j.account_ids)
             and (a.id::text = $1 or lower(a.label) = lower($1))
         )
       limit 1`, [akun]))[0];
	return (await q(`select id, hasil from pull_jobs where status in ('antri','jalan') limit 1`))[0];
}
function daftarAkun(akun) {
	if (akun == null || akun === "" || akun === "semua") return null;
	const list = (Array.isArray(akun) ? akun : [akun]).map((item) => String(item).trim()).filter(Boolean);
	return list.length ? list : null;
}
function num(value) {
	const n = Number(value ?? 0);
	return Number.isFinite(n) ? n : 0;
}
function numNull(value) {
	if (value == null) return null;
	const n = Number(value);
	return Number.isFinite(n) ? n : null;
}
function tambahKlik(sum, value) {
	if (value == null) return sum;
	return (sum ?? 0) + value;
}
async function tampilkanShopee(akun, dari, sampai) {
	assertDataConfig();
	assertDateRange(dari, sampai);
	const ids = akun.map((item) => String(item)).filter(Boolean);
	if (!ids.length) throw new AppError(400, "VALIDATION_ERROR", "Pilih akun dulu.");
	await q(`insert into shopee_tampil (account_id, tanggal)
     select a.id, d::date
     from affiliate_accounts a
     cross join generate_series($2::date, $3::date, interval '1 day') d
     where a.id = any($1::uuid[]) and a.deleted_at is null
     on conflict do nothing`, [
		ids,
		dari,
		sampai
	], 5e3);
	return { akun: ids.length };
}
async function ringkasan(ownerId, dari, sampai, akun, laporan) {
	assertDataConfig();
	assertDateRange(dari, sampai);
	const rows = await q(`select s.tanggal::text as tanggal, s.account_id, a.label,
            s.klik, s.pesanan, s.komisi_kotor_idr, s.produk_terjual,
            s.total_pembelian_idr, s.pembeli_baru, a.last_pull_at
     from affiliate_daily_summary s
     join affiliate_accounts a on a.id = s.account_id
     where s.tanggal between $1 and $2
       and ($3::text is null or a.owner_user_id = $3)
       and exists (
         select 1 from shopee_tampil t
         where t.account_id = s.account_id and t.tanggal = s.tanggal
       )
       and (
         $4::text[] is null
         or exists (
           select 1 from unnest($4::text[]) nama
           where a.id::text = nama or lower(a.label) = lower(nama)
         )
       )
     order by s.tanggal desc, a.label`, [
		dari,
		sampai,
		ownerId,
		daftarAkun(akun)
	]);
	let klikPeta = /* @__PURE__ */ new Map();
	try {
		const { klikMentah } = await import("./baris.server-Cmq-p-5S.mjs");
		klikPeta = await klikMentah(dari, sampai);
	} catch (err) {
		console.error(`klik mentah: ${pesanErr(err)}`);
	}
	for (const row of rows) {
		const n = klikPeta.get(`${row.account_id}|${String(row.tanggal).slice(0, 10)}`);
		if (n != null && n > 0) row.klik = n;
	}
	const mauPesanan = !laporan || laporan.includes("pesanan");
	const mauKlik = !laporan || laporan.includes("klik");
	const perHariPerAkun = rows.map((row) => ({
		tanggal: row.tanggal,
		accountId: row.account_id,
		label: row.label,
		klik: mauKlik ? numNull(row.klik) : null,
		pesanan: mauPesanan ? num(row.pesanan) : 0,
		komisiKotorIdr: mauPesanan ? num(row.komisi_kotor_idr) : 0,
		produkTerjual: mauPesanan ? num(row.produk_terjual) : 0,
		totalPembelianIdr: mauPesanan ? num(row.total_pembelian_idr) : 0,
		pembeliBaru: mauPesanan ? num(row.pembeli_baru) : 0
	}));
	const total = perHariPerAkun.reduce((sum, row) => ({
		klik: tambahKlik(sum.klik, row.klik),
		pesanan: sum.pesanan + row.pesanan,
		komisiKotorIdr: sum.komisiKotorIdr + row.komisiKotorIdr,
		produkTerjual: sum.produkTerjual + row.produkTerjual,
		totalPembelianIdr: sum.totalPembelianIdr + row.totalPembelianIdr,
		pembeliBaru: sum.pembeliBaru + row.pembeliBaru
	}), {
		klik: null,
		pesanan: 0,
		komisiKotorIdr: 0,
		produkTerjual: 0,
		totalPembelianIdr: 0,
		pembeliBaru: 0
	});
	const byAccount = /* @__PURE__ */ new Map();
	for (const row of rows) {
		const key = row.account_id;
		const prev = byAccount.get(key);
		const piece = perHariPerAkun.find((item) => item.accountId === key && item.tanggal === row.tanggal);
		if (!prev) byAccount.set(key, {
			...piece,
			lastPullAt: iso(row.last_pull_at)
		});
		else {
			prev.klik = tambahKlik(prev.klik, piece.klik);
			prev.pesanan += piece.pesanan;
			prev.komisiKotorIdr += piece.komisiKotorIdr;
			prev.produkTerjual += piece.produkTerjual;
			prev.totalPembelianIdr += piece.totalPembelianIdr;
			prev.pembeliBaru += piece.pembeliBaru;
		}
	}
	return {
		total,
		perAkun: [...byAccount.values()],
		perHariPerAkun
	};
}
async function konversi(input) {
	assertDataConfig();
	assertDateRange(input.dari, input.sampai);
	if (input.laporan && !input.laporan.includes("pesanan")) return {
		items: [],
		nextCursor: null
	};
	const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);
	const offset = Math.max(Number(input.cursor ?? 0) || 0, 0);
	const rows = await q(`select c.account_id, a.label, c.order_id, c.waktu_pesan, c.tanggal::text as tanggal,
            c.status_pesanan, c.nama_produk, c.jumlah, c.total_pembelian_idr, c.komisi_idr, c.status_komisi,
            c.tag_link1, c.tag_link2, c.tag_link3, c.tag_link4, c.tag_link5, c.komisi_bersih_idr, c.komisi_barang_idr,
            c.order_status_mentah
     from affiliate_conversions c
     join affiliate_accounts a on a.id = c.account_id
     where c.tanggal between $1 and $2
       and ($3::text is null or a.owner_user_id = $3)
       and (
         $4::text[] is null
         or exists (
           select 1 from unnest($4::text[]) nama
           where a.id::text = nama or lower(a.label) = lower(nama)
         )
       )
       and ($5::text is null or c.status_pesanan = $5 or c.status_komisi = $5)
       and ($6::text is null or c.nama_produk ilike '%' || $6 || '%' or c.order_id ilike '%' || $6 || '%')
     order by c.waktu_pesan desc nulls last, c.order_id
     offset $7 limit $8`, [
		input.dari,
		input.sampai,
		input.ownerId,
		daftarAkun(input.akun),
		input.status || null,
		input.q?.trim() || null,
		offset,
		limit + 1
	]);
	return {
		items: rows.slice(0, limit).map((row) => ({
			accountId: row.account_id,
			label: row.label,
			tanggal: row.tanggal,
			orderId: row.order_id,
			waktuPesan: iso(row.waktu_pesan),
			namaProduk: row.nama_produk,
			jumlah: num(row.jumlah),
			totalPembelianIdr: num(row.total_pembelian_idr),
			komisiIdr: num(row.komisi_idr),
			komisiBersihIdr: num(row.komisi_bersih_idr),
			komisiBarangIdr: num(row.komisi_barang_idr),
			statusPesanan: row.status_pesanan,
			orderStatusMentah: row.order_status_mentah,
			statusKomisi: row.status_komisi,
			tagLink1: row.tag_link1,
			tagLink2: row.tag_link2,
			tagLink3: row.tag_link3,
			tagLink4: row.tag_link4,
			tagLink5: row.tag_link5
		})),
		nextCursor: rows.length > limit ? String(offset + limit) : null
	};
}
async function listAccountsForMcp(filter) {
	assertDataConfig();
	let items = await withUptime((await q(`select id, label, token_enc, token_hint, token_status, token_checked_at,
            last_pull_at, last_error_code, deleted_at, aktif_sejak, pertama_valid_at, interval_cek_menit, folder_id, urutan
     from affiliate_accounts
     where deleted_at is null
     order by label`)).map(toItem));
	const cari = filter?.cari?.trim().toLowerCase() ?? "";
	if (cari) items = items.filter((item) => item.label.toLowerCase().includes(cari));
	if (filter?.folder) {
		const folder = filter.folder.trim();
		const cocok = await q(`select id::text as id from folder_koneksi where id::text = $1 or lower(nama) = lower($1)`, [folder]);
		const ids = new Set(cocok.map((row) => row.id));
		items = items.filter((item) => item.folderId != null && ids.has(item.folderId) || item.folderId === folder);
	}
	if (filter?.status === "valid") items = items.filter((item) => item.tokenStatus === "valid");
	else if (filter?.status === "perlu_kunci") items = items.filter((item) => item.tokenStatus === "kedaluwarsa" || item.tokenStatus === "invalid");
	else if (filter?.status === "galat") items = items.filter((item) => item.tokenStatus === "error" && item.lastErrorCode !== "SOURCE_UNAVAILABLE");
	else if (filter?.status === "belum_dicek") items = items.filter((item) => item.tokenStatus === "belum_dicek");
	if (filter?.urut === "cek") items.sort((a, b) => (b.tokenCheckedAt ?? "").localeCompare(a.tokenCheckedAt ?? ""));
	else if (filter?.urut === "status") {
		const rank = (status) => status === "valid" ? 0 : status === "error" ? 1 : status === "kedaluwarsa" || status === "invalid" ? 2 : 3;
		items.sort((a, b) => rank(a.tokenStatus) - rank(b.tokenStatus) || a.label.localeCompare(b.label, "id"));
	} else items.sort((a, b) => a.label.localeCompare(b.label, "id"));
	return items;
}
async function checkTokenByName(akun) {
	assertDataConfig();
	const row = (await q(`select id, label, owner_user_id from affiliate_accounts
     where deleted_at is null and (id::text = $1 or lower(label) = lower($1))
     limit 1`, [akun]))[0];
	if (!row) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
	const checked = await checkToken(row.owner_user_id, row.id, "manual");
	return {
		label: row.label,
		tokenStatus: checked.tokenStatus,
		tokenCheckedAt: checked.tokenCheckedAt
	};
}
async function startPullForMcp(akun, dari, sampai, laporan) {
	const hasil = await mulaiTarik({
		ownerId: "mcp",
		akun,
		dari,
		sampai,
		laporan,
		semuaPemilik: true,
		lemparKunci: true
	});
	return {
		jobId: hasil.jobId,
		status: hasil.status,
		jobIds: hasil.jobIds ?? [],
		akun: hasil.akun
	};
}
async function statusTarikMcp(input) {
	assertDataConfig();
	if (input.jobId) return jobStatus(input.jobId);
	if (input.akun && input.akun !== "semua") {
		const rows = await q(`select j.id from pull_jobs j
       where exists (
         select 1 from affiliate_accounts a
         where a.id = any(j.account_ids) and (a.id::text = $1 or lower(a.label) = lower($1))
       )
       order by coalesce(j.started_at, j.finished_at) desc nulls last
       limit 1`, [input.akun], 1500);
		if (!rows[0]) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
		return jobStatus(rows[0].id);
	}
	const aktif = await q(`select id, status, hasil, account_ids, lease_until, kursor from pull_jobs
     where status in ('antri','jalan')
     order by prioritas desc, started_at nulls last`, [], 1500);
	if (aktif.some((row) => leaseKosong(row.lease_until))) await dorongSekali(void 0, 1e4, 0);
	return { aktif: aktif.map((row) => {
		const hasil = bacaHasil(row.hasil);
		const halaman = Math.max(Number(row.kursor) || 0, hasil.reduce((max, item) => Math.max(max, item.halaman ?? 0), 0));
		const baris = jumlahPesananHasil(hasil);
		return {
			jobId: row.id,
			status: row.status,
			akun: row.account_ids,
			halaman,
			jumlahBaris: baris
		};
	}) };
}
function infoSumberShopee() {
	return { catatan: SUMBER_CATATAN };
}
async function panggilShopee(args, ownerId) {
	assertDataConfig();
	const akun = String(args.akun ?? "").trim();
	const path = typeof args.path === "string" ? args.path : "";
	if (!akun || !path) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
	const metode = String(args.metode ?? "GET");
	const hostKey = String(args.host ?? "affiliate");
	const row = (await q(`select id, label, token_enc from affiliate_accounts
     where deleted_at is null and (id::text = $1 or lower(label) = lower($1))
     limit 1`, [akun]))[0];
	if (!row) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
	if (!row.token_enc) {
		await markDecryptFailure(row.id);
		throw new AppError(400, "TOKEN_INVALID", "Token tidak valid. Ambil token baru lalu tempel ulang.");
	}
	let plain;
	try {
		plain = decryptToken(row.token_enc);
	} catch {
		await markDecryptFailure(row.id);
		throw new AppError(400, "TOKEN_INVALID", "Token tidak valid. Ambil token baru lalu tempel ulang.");
	}
	await assertShopeeHourlyLimit(row.id);
	const started = Date.now();
	const loggedPath = path.startsWith("/") ? path.split("?")[0].slice(0, 512) : "/";
	try {
		const result = await shopeeFetch({
			cookie: plain,
			hostKey,
			metode,
			path,
			query: args.query,
			body: args.body,
			header: args.header,
			timeoutMs: 3e4
		});
		const tokenGone = result.expired && statusTokenPath(loggedPath);
		if (tokenGone) await markShopeeExpired(row.id);
		await logShopeeCall({
			ownerId,
			accountId: row.id,
			label: row.label,
			asal: "shopee",
			metode: metode.trim().toUpperCase(),
			host: hostOf(hostKey),
			path: loggedPath,
			statusHttp: result.httpStatus,
			durasiMs: Date.now() - started,
			kodeError: tokenGone ? "TOKEN_EXPIRED" : result.limited ? "SHOPEE_RATE_LIMITED" : null
		}).catch(() => void 0);
		return {
			httpStatus: result.httpStatus,
			header: result.header,
			body: result.body
		};
	} catch (err) {
		const code = err instanceof AppError ? err.code : "SHOPEE_UNAVAILABLE";
		if (code === "SOURCE_TIMEOUT" || code === "SHOPEE_UNAVAILABLE") await logShopeeCall({
			ownerId,
			accountId: row.id,
			label: row.label,
			asal: "shopee",
			metode: metode.trim().toUpperCase() || "GET",
			host: hostOf(hostKey),
			path: loggedPath,
			statusHttp: null,
			durasiMs: Date.now() - started,
			kodeError: code
		}).catch(() => void 0);
		throw err;
	}
}
function statusTokenPath(path) {
	const clean = path.split("?")[0]?.replace(/\/+$/, "") ?? "";
	return clean === "/api/v3/user/profile" || clean === "/api/v3/report/list";
}
function hostOf(hostKey) {
	const key = hostKey.trim().toLowerCase();
	if (key === "seller") return "seller.shopee.co.id";
	if (key === "shopee") return "shopee.co.id";
	return "affiliate.shopee.co.id";
}
//#endregion
export { batalTarik, checkToken, checkTokenAuto, checkTokenByName, createAccount, deleteAccount, dorongTarik, infoSumberShopee, jobStatus, konversi, listAccounts, listAccountsForMcp, normalLaporan, panggilShopee, ringkasJobs, ringkasTarik, ringkasan, setIntervalAkun, startPull, startPullForMcp, statusTarikMcp, shopeeFetch as t, tampilkanShopee, tarikSemuaAkun, updateAccount };
