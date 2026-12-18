import { t as AppError } from "./admin-middleware-aM2o2XAu.mjs";
import { n as assertWriter } from "./admin-session.server-CZPEyHT_.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/access.server-lKlV_TwL.js
var PUBLISHED_HOST = "pusatapisidiq.grok.me";
function firstToken(value) {
	return (value ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
}
function bareHost(value) {
	const token = firstToken(value);
	if (!token) return "";
	try {
		return new URL(`https://${token}`).hostname;
	} catch {
		return token.split(":")[0] ?? "";
	}
}
function isPreviewHost(hostname) {
	return hostname === "grok-sandbox.com" || hostname.endsWith(".grok-sandbox.com");
}
function expectedHosts(request) {
	const forwarded = bareHost(request.headers.get("x-forwarded-host"));
	const host = bareHost(request.headers.get("host"));
	const names = /* @__PURE__ */ new Set();
	if (forwarded) names.add(forwarded);
	else if (host) names.add(host);
	names.add(PUBLISHED_HOST);
	if (forwarded && isPreviewHost(forwarded)) names.add(forwarded);
	if (host && isPreviewHost(host)) names.add(host);
	return [...names];
}
function originHostOf(origin) {
	try {
		return new URL(origin).hostname;
	} catch {
		return "";
	}
}
function assertSameOrigin(request) {
	const site = request.headers.get("sec-fetch-site");
	if (site === "same-origin") return;
	const raw = request.headers.get("origin")?.trim() ?? "";
	const expected = expectedHosts(request);
	const originHost = raw && raw !== "null" ? originHostOf(raw) : "";
	if (originHost && expected.includes(originHost)) return;
	if (raw && site !== "none") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.", {
		reason: "CSRF_REJECTED",
		originHost: originHost || raw.slice(0, 200),
		expectedHosts: expected.join(",")
	});
}
function visibleOwner(user) {
	return user.role === "owner" ? null : user.id;
}
function assertCanWrite(user, request) {
	assertSameOrigin(request);
	assertWriter(user);
}
//#endregion
export { assertSameOrigin as n, visibleOwner as r, assertCanWrite as t };
