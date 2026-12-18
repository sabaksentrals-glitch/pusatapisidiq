import { r as __exportAll } from "../_runtime.mjs";
import { c as __exportAll$1, n as createMiddleware } from "./ssr.mjs";
import { createHash } from "node:crypto";
//#region node_modules/.nitro/vite/services/ssr/assets/admin-middleware-aM2o2XAu.js
var admin_middleware_aM2o2XAu_exports = /* @__PURE__ */ __exportAll({
	a: () => assertDateRange,
	i: () => assertDataConfig,
	n: () => AppError,
	o: () => config_server_exports,
	r: () => aesKey,
	s: () => errorBody,
	t: () => adminMiddleware
});
var config_server_exports = /* @__PURE__ */ __exportAll$1({
	AppError: () => AppError,
	aesKey: () => aesKey,
	assertDataConfig: () => assertDataConfig,
	assertDateRange: () => assertDateRange,
	errorBody: () => errorBody,
	pageConfigReady: () => pageConfigReady,
	todayWib: () => todayWib
});
var AppError = class extends Error {
	status;
	code;
	fields;
	detail;
	constructor(status, code, message, fields, detail) {
		super(message);
		this.name = "AppError";
		this.status = status;
		this.code = code;
		this.fields = fields;
		this.detail = detail;
	}
};
function errorBody(err) {
	return { error: {
		code: err.code,
		message: err.message,
		...err.fields ? { fields: err.fields } : {},
		...err.detail ? { detail: err.detail } : {}
	} };
}
function envText(name) {
	const value = process.env[name];
	return typeof value === "string" ? value : "";
}
/** Halaman dan /api/session: empat secret yang sama, tanpa menganggap belum-login sebagai config hilang. */
function pageConfigReady() {
	return envText("NEON_DATABASE_URL").trim().length > 0 && envText("SHOPEE_TOKEN_KEY").length >= 32 && envText("MCP_API_KEY").length >= 32 && envText("OWNER_SETUP_CODE").trim().length > 0;
}
function assertDataConfig() {
	if (!envText("NEON_DATABASE_URL").trim()) throw new AppError(503, "DB_NOT_CONNECTED", "Layanan belum siap.");
	if (envText("SHOPEE_TOKEN_KEY").length < 32) throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
}
/** AES-256 key: SHA-256 of the secret text. Not hex, not base64, not a raw slice. */
function aesKey() {
	const secret = envText("SHOPEE_TOKEN_KEY");
	if (secret.length < 32) throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
	return createHash("sha256").update(secret).digest();
}
function todayWib() {
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Jakarta",
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).format(/* @__PURE__ */ new Date());
}
function assertDateRange(dari, sampai) {
	const dateRe = /^\d{4}-\d{2}-\d{2}$/;
	const fields = {};
	if (!dateRe.test(dari)) fields.dari = "Tanggal mulai harus YYYY-MM-DD";
	if (!dateRe.test(sampai)) fields.sampai = "Tanggal akhir harus YYYY-MM-DD";
	if (Object.keys(fields).length) throw new AppError(400, "VALIDATION_ERROR", "Tanggal tidak valid", fields);
	if (dari > sampai) throw new AppError(400, "VALIDATION_ERROR", "Rentang tanggal terbalik", { dari: "Tanggal mulai tidak boleh sesudah tanggal akhir" });
	if (Math.round((Date.parse(`${sampai}T00:00:00Z`) - Date.parse(`${dari}T00:00:00Z`)) / 864e5) + 1 > 31) throw new AppError(400, "VALIDATION_ERROR", "Rentang maksimal 31 hari", { sampai: "Rentang maksimal 31 hari" });
	if (sampai > todayWib()) throw new AppError(400, "VALIDATION_ERROR", "Tanggal akhir tidak boleh lewat hari ini", { sampai: "Tidak boleh lewat hari ini (WIB)" });
}
/** Session checked against NEON_DATABASE_URL only. Does not touch platform auth or PGLite. */
var adminMiddleware = createMiddleware({ type: "function" }).server(async ({ next }) => {
	const { requireUser } = await import("./admin-session.server-CZPEyHT_.mjs").then((n) => n.t).then((n) => n.t);
	const user = await requireUser();
	return next({ context: {
		userId: user.id,
		role: user.role
	} });
});
//#endregion
export { assertDataConfig as a, aesKey as i, adminMiddleware as n, assertDateRange as o, admin_middleware_aM2o2XAu_exports as r, errorBody as s, AppError as t };
