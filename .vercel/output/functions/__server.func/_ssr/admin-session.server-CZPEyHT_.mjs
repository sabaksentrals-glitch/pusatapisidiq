import { r as __exportAll } from "../_runtime.mjs";
import { c as __exportAll$1, o as getRequest } from "./ssr.mjs";
import { s as errorBody, t as AppError } from "./admin-middleware-aM2o2XAu.mjs";
import { n as q, r as tx } from "./db.server-aRWF3eRQ.mjs";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
//#region node_modules/.nitro/vite/services/ssr/assets/admin-session.server-CZPEyHT_.js
var admin_session_server_CZPEyHT__exports = /* @__PURE__ */ __exportAll({
	a: () => requireAdminId,
	c: () => json,
	i: () => readSession,
	n: () => assertWriter,
	o: () => requireUser,
	r: () => logoutResponse,
	s: () => fail,
	t: () => admin_session_server_exports
});
function json(status, body, kind = "error") {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			"content-type": "application/json; charset=utf-8",
			"x-content-type-options": "nosniff",
			"x-frame-options": "DENY",
			"referrer-policy": "strict-origin-when-cross-origin",
			"cache-control": kind === "error" ? "no-store" : "private, no-cache"
		}
	});
}
function fail(err) {
	if (err instanceof AppError) return json(err.status, errorBody(err));
	return json(500, { error: {
		code: "INTERNAL",
		message: "Terjadi kesalahan, coba lagi."
	} });
}
var admin_session_server_exports = /* @__PURE__ */ __exportAll$1({
	assertSecrets: () => assertSecrets,
	assertWriter: () => assertWriter,
	configMissingResponse: () => configMissingResponse,
	createAdminByOwner: () => createAdminByOwner,
	loginResponse: () => loginResponse,
	logoutResponse: () => logoutResponse,
	readSession: () => readSession,
	registerResponse: () => registerResponse,
	requireAdminId: () => requireAdminId,
	requireUser: () => requireUser,
	secretsReady: () => secretsReady,
	sessionResponse: () => sessionResponse
});
var COOKIE = "acs_session";
var signupHits = /* @__PURE__ */ new Map();
/** True only when the owner's Neon URL and token key are both present. No other database is consulted. */
function secretsReady() {
	const url = process.env.NEON_DATABASE_URL?.trim() ?? "";
	const key = process.env.SHOPEE_TOKEN_KEY ?? "";
	return url.length > 0 && key.length >= 32;
}
function assertSecrets() {
	if (!secretsReady()) throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
}
function readCookie(header, name) {
	if (!header) return null;
	for (const part of header.split(";")) {
		const [key, ...rest] = part.trim().split("=");
		if (key === name) return decodeURIComponent(rest.join("="));
	}
	return null;
}
function hashToken(token) {
	return createHash("sha256").update(token).digest("hex");
}
function hashPassword(password) {
	const salt = randomBytes(16).toString("hex");
	return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}
function verifyPassword(password, stored) {
	const [salt, hash] = stored.split(":");
	if (!salt || !hash) return false;
	const actual = scryptSync(password, salt, 32);
	const expected = Buffer.from(hash, "hex");
	if (actual.length !== expected.length) return false;
	return timingSafeEqual(actual, expected);
}
function clientIp(request) {
	return (request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim() || "unknown").slice(0, 64);
}
function allowSignup(ip) {
	const now = Date.now();
	const recent = (signupHits.get(ip) ?? []).filter((at) => now - at < 36e5);
	if (recent.length >= 5) {
		signupHits.set(ip, recent);
		return false;
	}
	recent.push(now);
	signupHits.set(ip, recent);
	return true;
}
function setupCodeMatches(given) {
	const expected = process.env.OWNER_SETUP_CODE ?? "";
	const left = createHash("sha256").update(given).digest();
	const right = createHash("sha256").update(expected).digest();
	return timingSafeEqual(left, right);
}
function forbidden() {
	return json(403, { error: {
		code: "FORBIDDEN",
		message: "Kamu tidak punya akses"
	} });
}
function uniqueViolation(err) {
	return typeof err === "object" && err !== null && "code" in err && err.code === "23505";
}
function cookieHeader(token, request) {
	const secure = new URL(request.url).protocol === "https:";
	return [
		`${COOKIE}=${encodeURIComponent(token)}`,
		"HttpOnly",
		"Path=/",
		"SameSite=Lax",
		"Max-Age=604800",
		secure ? "Secure" : ""
	].filter(Boolean).join("; ");
}
function configMissingResponse() {
	return json(503, { error: {
		code: "CONFIG_MISSING",
		message: "Layanan belum siap."
	} });
}
async function readSession(request) {
	if (!secretsReady()) return null;
	const token = readCookie(request.headers.get("cookie"), COOKIE);
	if (!token) return null;
	return (await q(`select u.id, u.email, u.name, u.role
     from admin_sessions s
     join admin_users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()
     limit 1`, [hashToken(token)]))[0] ?? null;
}
async function requireUser() {
	assertSecrets();
	const request = getRequest();
	if (!request) throw new AppError(401, "UNAUTHENTICATED", "Silakan masuk dulu.");
	const user = await readSession(request);
	if (!user) throw new AppError(401, "UNAUTHENTICATED", "Silakan masuk dulu.");
	return user;
}
function assertWriter(user) {
	if (user.role !== "owner" && user.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.");
}
async function requireAdminId() {
	return (await requireUser()).id;
}
async function sessionResponse(request) {
	if (!secretsReady()) return configMissingResponse();
	return json(200, { user: await readSession(request) }, "data");
}
async function loginResponse(request) {
	if (!process.env.NEON_DATABASE_URL?.trim()) return configMissingResponse();
	if (!secretsReady()) return configMissingResponse();
	let body;
	try {
		body = await request.json();
	} catch {
		throw new AppError(400, "VALIDATION_ERROR", "Permintaan tidak valid");
	}
	const email = String(body.email ?? "").trim().toLowerCase();
	const password = String(body.password ?? "");
	if (!email || password.length < 8) throw new AppError(400, "VALIDATION_ERROR", "Email atau kata sandi tidak valid");
	const user = (await q(`select id, password_hash, email, name, role from admin_users where email = $1`, [email]))[0];
	if (!user || !verifyPassword(password, user.password_hash)) return json(401, { error: {
		code: "UNAUTHENTICATED",
		message: "Silakan masuk dulu."
	} });
	const token = randomBytes(32).toString("hex");
	await q(`insert into admin_sessions (user_id, token_hash, expires_at)
     values ($1, $2, now() + interval '7 days')`, [user.id, hashToken(token)]);
	const response = json(200, { user: {
		id: user.id,
		email: user.email,
		name: user.name,
		role: user.role
	} }, "data");
	response.headers.set("set-cookie", cookieHeader(token, request));
	return response;
}
async function registerResponse(request) {
	if (!process.env.NEON_DATABASE_URL?.trim()) return configMissingResponse();
	if (!(process.env.OWNER_SETUP_CODE ?? "").trim()) return configMissingResponse();
	if (!secretsReady()) return configMissingResponse();
	if (!allowSignup(clientIp(request))) return json(429, { error: {
		code: "VALIDATION_ERROR",
		message: "Terlalu banyak percobaan. Coba lagi nanti."
	} });
	let record;
	try {
		const parsed = await request.json();
		record = parsed && typeof parsed === "object" ? parsed : {};
	} catch {
		throw new AppError(400, "VALIDATION_ERROR", "Permintaan tidak valid");
	}
	const setupCode = typeof record.setupCode === "string" ? record.setupCode : "";
	const email = typeof record.email === "string" ? record.email.trim().toLowerCase() : "";
	const password = typeof record.password === "string" ? record.password : "";
	const name = typeof record.name === "string" ? record.name.trim() : "";
	if (!email || password.length < 8 || name.length < 1) throw new AppError(400, "VALIDATION_ERROR", "Lengkapi data pendaftaran");
	if (!setupCodeMatches(setupCode)) return forbidden();
	const passwordHash = hashPassword(password);
	const token = randomBytes(32).toString("hex");
	const createdId = await tx(async (query) => {
		await query(`select pg_advisory_xact_lock(4815162342)`);
		const rows = await query(`select count(*)::int as n from admin_users`);
		if (Number(rows[0]?.n ?? 1) !== 0) return null;
		const id = (await query(`insert into admin_users (email, name, password_hash, role) values ($1, $2, $3, 'owner') returning id`, [
			email,
			name,
			passwordHash
		]))[0]?.id;
		if (!id) return null;
		await query(`insert into admin_sessions (user_id, token_hash, expires_at) values ($1, $2, now() + interval '7 days')`, [id, hashToken(token)]);
		return id;
	});
	if (!createdId) return forbidden();
	const response = json(201, { user: {
		id: createdId,
		email,
		name,
		role: "owner"
	} }, "data");
	response.headers.set("set-cookie", cookieHeader(token, request));
	return response;
}
async function createAdminByOwner(ownerId, input) {
	if (!process.env.NEON_DATABASE_URL?.trim()) throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
	assertSecrets();
	if ((await q(`select role from admin_users where id = $1`, [ownerId]))[0]?.role !== "owner") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
	const email = input.email.trim().toLowerCase();
	const name = input.name.trim();
	const password = input.password;
	if (!email || name.length < 1 || password.length < 8) throw new AppError(400, "VALIDATION_ERROR", "Lengkapi nama, email, dan kata sandi");
	try {
		return {
			id: (await q(`insert into admin_users (email, name, password_hash, role) values ($1, $2, $3, 'admin') returning id`, [
				email,
				name,
				hashPassword(password)
			]))[0].id,
			email,
			name,
			role: "admin"
		};
	} catch (err) {
		if (uniqueViolation(err)) throw new AppError(409, "LABEL_EXISTS", "Email sudah dipakai.");
		throw err;
	}
}
async function logoutResponse(request) {
	if (secretsReady()) {
		const token = readCookie(request.headers.get("cookie"), COOKIE);
		if (token) await q(`delete from admin_sessions where token_hash = $1`, [hashToken(token)]);
	}
	const response = json(200, { ok: true }, "data");
	response.headers.set("set-cookie", `${COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
	return response;
}
//#endregion
export { logoutResponse as a, requireUser as c, json as i, assertWriter as n, readSession as o, fail as r, requireAdminId as s, admin_session_server_CZPEyHT__exports as t };
