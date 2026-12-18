import { o as __toESM } from "../_runtime.mjs";
import { J as require_react, _ as lazyRouteComponent, b as useRouter, f as Scripts, g as Outlet, h as createRouter, p as HeadContent, v as createFileRoute, x as require_jsx_runtime, y as createRootRoute } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as getServerFnById, c as __exportAll, i as TSS_SERVER_FUNCTION, r as createServerFn } from "./ssr.mjs";
import { a as assertDataConfig, n as adminMiddleware, s as errorBody, t as AppError } from "./admin-middleware-aM2o2XAu.mjs";
import { n as q } from "./db.server-aRWF3eRQ.mjs";
import { a as logoutResponse, c as requireUser, i as json, n as assertWriter, o as readSession, r as fail, s as requireAdminId } from "./admin-session.server-CZPEyHT_.mjs";
import { n as assertSameOrigin, t as assertCanWrite } from "./access.server-lKlV_TwL.mjs";
import { n as TriangleAlert } from "../_libs/lucide-react.mjs";
import { a as union, i as string, n as number, r as object, t as literal } from "../_libs/zod.mjs";
import { createHash, timingSafeEqual } from "node:crypto";
//#region node_modules/.nitro/vite/services/ssr/assets/fns-MrUdgfuN.js
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var hapusDataTanggal = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("5dc3ce93d76dbe1a1243f392feec688f87ca114a338486f72ae3648f41535c0f"));
var cekIsiBerkas = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("a8ef6cc2482febf582d1c9bddf62b22b34c0818f4c0f6f2fe5412b2d54c5e785"));
createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("55ccd54219888406c52b127bfb256ac1359761d79744c621e7693b34fa5e72d5"));
var bersihkanRetensi = createServerFn({ method: "POST" }).middleware([adminMiddleware]).handler(createSsrRpc("e79f586a6cb249e41d1051d5c6a89ba9aad11bcfa492519b82166eb26f4b6785"));
var barisLihat = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("501a91cc5db6b34c7151a09c2687efc4a39037c395eae53f7120f29246beb0f1"));
var homeGate = createServerFn({ method: "GET" }).handler(createSsrRpc("a2b07e0edcb68fd61f866bff39a46b624438544203f1fdada36c4723fe2f9b98"));
var akunList = createServerFn({ method: "GET" }).middleware([adminMiddleware]).handler(createSsrRpc("5bc7da1ab6ecf7a24202cc9c75c7505a8144c041475f75e4fb609294ecfe12f4"));
var buatAdmin = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("9da6171c077478bc839a0c7c8ed854ce01ebd60210ca8b88baaea8d8bf71bf19"));
var kunciMcpBaca = createServerFn({ method: "GET" }).middleware([adminMiddleware]).handler(createSsrRpc("f12e4e3fcf5dbae4fa3a65fecb48471b770edc396fc1dc432b8f8456e68e373b"));
var kunciMcpBaru = createServerFn({ method: "POST" }).middleware([adminMiddleware]).handler(createSsrRpc("bf739ec11c4f6869be2ed9d5e319aa9dd873505bdcba0b09adcdfb5cbea642f6"));
var akunCreate = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("0026c2960c4cce56058df8921bf574c71866c6ebe4b9e796060f9211efa413f9"));
var akunUpdate = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("1f64a2e26af7050d63c9a89dca04fc362c2250b9e4c9cefb2b4f030892d45166"));
var akunDelete = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((id) => id).handler(createSsrRpc("941e17fb44df7aa4fe2414141c76ec8b6fb026e449e9173971966919614f1d6e"));
var akunCek = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((id) => id).handler(createSsrRpc("8cce00091494e736fb67c350b6e9e2534db7a6624511171b56256a1b6cbad62f"));
createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("7608357cbf2ee5aa8fbbec225d8bab040575ab4e8f6e951d94767ab73288af01"));
createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((jobId) => jobId).handler(createSsrRpc("7fecbb904dfba1d0f75b5f505edf456b77fe3cd1875fd261359af5a84c009124"));
var tarikSemua = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("1729dc2202ecca1ceb93b1664e88b5e1a00374a5bb18c1cdef10efb47717f3a7"));
var tarikSemuaStatus = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("9c4f841174b48e7d297afb2ce388f3d46e56c639d4a4aea9d176ba8d0cbe55fc"));
var tarikBatal = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("ee439ec37d33c31706ebbc239140ea3aec154fa7d7e5c2def5dd839304f3fd41"));
var tampilkanShopee = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("7be63a5c955e419717ce30288ad8046f84885eabfd2e1be67fb9e06a613343cd"));
var dataRingkas = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("060c52136dd3811b72a509755b8a86fcbb190cd12a3d04ffe4251ef2d8b93311"));
createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("b6932b7b54f8d4dde56cbdaf4b7b5629aa26b21d186c19f266f9f13ee201fdcd"));
var jadwalTarikBaca = createServerFn({ method: "GET" }).middleware([adminMiddleware]).handler(createSsrRpc("1b818e2fcbdc49f475637d6915bccab9558fff61562b72aa670cc59086d7f161"));
var jadwalTarikSimpan = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("3aa4dc2883fa582d51b99133af599cf9062240492e0be3f3d359d7db41542716"));
var afiliasiTarik = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("55d4cb405781ecd1ca3ab5cbc9d671e6e0c436fe57ada165f3bb36a15ff6c55f"));
var iklanUlang = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("5bccfee38de8007e3549bd93f387a6ec07c3d452901b418427f28dbd1158251c"));
var iklanKampanye = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("2b107cfec25d016cb70924861b397e15ab2170b31e5d4009935cb776d713bb01"));
var iklanTarik = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("66d2b59cd7a64b89ea45bbdbab9589a6e219424e660ad100edb226f2ba138092"));
var iklanBatal = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((jobId) => jobId).handler(createSsrRpc("0493a2d4269cd479ca87e6196007a7dedb66a19a682e0dcaee71103a40a833bf"));
var iklanTarikStatus = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((jobId) => jobId).handler(createSsrRpc("376d48f8579f8f553f4ee0ce2431ac0cd11b063b75f52e43102c3aac29d230cc"));
var afiliasiRingkas = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("ff7d47a80134e6cefa99d5d021b3a6751444d4d462ce107f741448fceddb5219"));
var iklanSaldo = createServerFn({ method: "GET" }).middleware([adminMiddleware]).handler(createSsrRpc("3d2dbfff47ce981965fc11e70909f72762fc79ac3adda70d4122a5333369aa5f"));
var iklanSinkron = createServerFn({ method: "POST" }).middleware([adminMiddleware]).handler(createSsrRpc("cd774d7066ae928180909565c3a443e3286c9a882e59a3f4e5ddf92eece476a0"));
var modalSinkronBaca = createServerFn({ method: "GET" }).middleware([adminMiddleware]).handler(createSsrRpc("d54dc90fe925f73dff3b2b626e287dd47919808880d66efe43bffbb2e4add93b"));
var modalSinkronSimpan = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("2a5484a5bce56c1c158ccf5d94e8059b214e146a6864b937091f9a626160f070"));
var iklanRingkas = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((input) => input).handler(createSsrRpc("3d6dc424d570478c00e106fb3e023c3d2c384beaeda42372eff2b66cb4a74cee"));
//#endregion
//#region node_modules/.nitro/vite/services/ssr/assets/router-DXXTnm_H.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var FALLBACK_MESSAGE = "An unexpected error occurred. Try reloading the page.";
function errorMessage(error) {
	if (error instanceof Error && error.message) return error.message;
	if (typeof error === "string" && error) return error;
	return FALLBACK_MESSAGE;
}
function AppErrorComponent({ error }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-red-500",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
					className: "size-10",
					strokeWidth: 2
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-lg font-semibold",
				children: "Something went wrong"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-md text-sm break-words text-zinc-500 dark:text-zinc-400",
				children: errorMessage(error)
			})
		]
	});
}
/**
* Path-based preview hosts serve the dev server under `/{port_id}/` and strip
* that prefix before forwarding, so SSR sees `/` while the browser URL keeps the
* prefix. TanStack Start resets `basepath` on hydration, so a `rewrite` keeps
* client routing and generated links aligned with the public URL.
*/
var PATH_BASED_PREVIEW_HOSTS = /* @__PURE__ */ new Set([
	"preview.grok.genai.mil",
	"preview.grok.mil",
	"preview.grokgsac.com"
]);
var PORT_ID_PREFIX = /^\/hds-[a-z0-9]+-\d+-[a-z0-9]+(?=\/|$)/i;
function previewPathPrefix(hostname, pathname) {
	if (!PATH_BASED_PREVIEW_HOSTS.has(hostname.toLowerCase())) return void 0;
	return PORT_ID_PREFIX.exec(pathname)?.[0];
}
function prefixRewrite(prefix) {
	return {
		input: ({ url }) => {
			if (url.pathname === prefix) url.pathname = "/";
			else if (url.pathname.startsWith(`${prefix}/`)) url.pathname = url.pathname.slice(prefix.length);
			return url;
		},
		output: ({ url }) => {
			url.pathname = `${prefix}${url.pathname}`;
			return url;
		}
	};
}
function previewPathRewrite() {
	if (typeof window === "undefined") return void 0;
	const prefix = previewPathPrefix(window.location.hostname, window.location.pathname);
	return prefix ? prefixRewrite(prefix) : void 0;
}
/**
* App-wide client provider mounted once near the root (in `src/routes/__root.tsx`):
*
*   <AuthProvider><Outlet /></AuthProvider>
*
* Better Auth's React client (`@/lib/auth/client`) needs NO context provider —
* its `useSession()` works standalone — so this is a passthrough today. It's
* kept as the single, stable mount point for any future client-side providers
* (e.g. a toast or theme provider) without churning the root shell.
*/
function AuthProvider({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
var CONNECTOR_TOKEN_READY_EVENT = "grok:connector-token-ready";
function isGrokEmbedderOrigin(origin) {
	try {
		const url = new URL(origin);
		if (url.protocol !== "https:" && url.protocol !== "http:") return false;
		const host = url.hostname.toLowerCase();
		if (host === "grok.com" || host.endsWith(".grok.com")) return true;
		if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return true;
		return false;
	} catch {
		return false;
	}
}
function isSandboxPreviewGuestHost(hostname) {
	const host = hostname.toLowerCase();
	return host === "grok-sandbox.com" || host.endsWith(".grok-sandbox.com");
}
function isRemintPreviewPair(guestHost, parentHost) {
	const guest = guestHost.toLowerCase();
	const parent = parentHost.toLowerCase();
	const i = guest.indexOf(".preview.");
	if (i <= 0) return false;
	const label = guest.slice(0, i);
	const rest = guest.slice(i + 9);
	if (label.includes(".") || !rest.includes(".")) return false;
	return parent === rest || parent === `grok.${rest}`;
}
function resolveParentEmbedderOrigin(parentIsSelf, referrer, ancestorOrigin, guestHostname = "") {
	if (parentIsSelf) return null;
	for (const candidate of [referrer, ancestorOrigin ?? ""].filter(Boolean)) try {
		const url = new URL(candidate.includes("://") ? candidate : `https://${candidate}`);
		if (url.protocol !== "https:" && url.protocol !== "http:") continue;
		if (isGrokEmbedderOrigin(url.origin)) return url.origin;
		if (isSandboxPreviewGuestHost(guestHostname) || isRemintPreviewPair(guestHostname, url.hostname)) return url.origin;
	} catch {}
	return null;
}
/**
* Guest side of the grok-web ↔ sandbox preview postMessage bridge.
*
* Activates only when this page is framed by an allowlisted Grok embedder.
* Top-level runs (download/export, local `npm run dev`, deployed sites) noop.
*/
var PREVIEW_BRIDGE_CHANNEL = "grok-preview-bridge";
var EnvelopeSchema = object({
	channel: literal(PREVIEW_BRIDGE_CHANNEL),
	version: number().int().positive(),
	type: string().min(1)
});
var HelloSchema = EnvelopeSchema.extend({ type: literal("hello") });
var NavigateSchema = EnvelopeSchema.extend({
	type: literal("navigate"),
	path: string().min(1)
});
var HistorySchema = EnvelopeSchema.extend({
	type: literal("history"),
	delta: union([literal(-1), literal(1)])
});
var ConnectorTokenReadySchema = EnvelopeSchema.extend({ type: literal("connector-token-ready") });
function isSafeBridgePath(path) {
	if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return false;
	try {
		return new URL(path, "https://preview.invalid").origin === "https://preview.invalid";
	} catch {
		return false;
	}
}
/**
* Origin of the Grok embedder framing this page, or null when the page runs
* top-level (download/export, local `npm run dev`, deployed sites) or under a
* non-Grok parent. Client-only; null during SSR.
*/
function resolveCurrentEmbedderOrigin() {
	if (typeof window === "undefined") return null;
	const ancestorOrigin = typeof location.ancestorOrigins !== "undefined" && location.ancestorOrigins.length > 0 ? location.ancestorOrigins[0] : null;
	return resolveParentEmbedderOrigin(window.parent === window, document.referrer, ancestorOrigin, window.location.hostname);
}
/**
* Install host↔guest messaging. Returns a dispose function.
* Noops (returns a no-op dispose) when not embedded under a Grok parent.
*/
function installPreviewHostBridge(options = {}) {
	const parentOrigin = resolveCurrentEmbedderOrigin();
	if (parentOrigin === null) return () => {};
	const ROOT_STATE_KEY = "__grokPreviewBridgeRoot";
	const originalPushState = window.history.pushState.bind(window.history);
	const originalReplaceState = window.history.replaceState.bind(window.history);
	const isAtHistoryRoot = () => {
		const state = window.history.state;
		return Boolean(state && typeof state === "object" && state[ROOT_STATE_KEY] === true);
	};
	try {
		const current = window.history.state;
		if (!(current !== null && typeof current === "object" && Object.prototype.hasOwnProperty.call(current, ROOT_STATE_KEY))) {
			const isRoot = window.history.length <= 1;
			originalReplaceState(current && typeof current === "object" ? {
				...current,
				[ROOT_STATE_KEY]: isRoot
			} : { [ROOT_STATE_KEY]: isRoot }, "", window.location.href);
		}
	} catch {}
	const post = (message) => {
		window.parent.postMessage(message, parentOrigin);
	};
	const reportLocation = () => {
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "location",
			path: window.location.pathname || "/",
			search: window.location.search,
			hash: window.location.hash
		});
	};
	const reportRoutes = () => {
		const paths = options.getRoutePaths?.() ?? [];
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "routes",
			paths
		});
	};
	const defaultNavigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		try {
			const url = new URL(path, window.location.origin);
			if (url.origin !== window.location.origin) return;
			const next = `${url.pathname}${url.search}${url.hash}`;
			window.history.pushState(window.history.state, "", next);
			window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
		} catch {}
	};
	const navigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		if (options.navigate) {
			options.navigate(path);
			return;
		}
		defaultNavigate(path);
	};
	const announce = () => {
		reportLocation();
		reportRoutes();
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "ready"
		});
	};
	const onHello = (data) => {
		if (!HelloSchema.safeParse(data).success) return;
		announce();
	};
	const onNavigate = (data) => {
		const parsed = NavigateSchema.safeParse(data);
		if (!parsed.success) return;
		navigate(parsed.data.path);
		queueMicrotask(reportLocation);
	};
	const onHistory = (data) => {
		const parsed = HistorySchema.safeParse(data);
		if (!parsed.success) return;
		if (parsed.data.delta === -1 && isAtHistoryRoot()) return;
		window.history.go(parsed.data.delta);
	};
	const onConnectorTokenReady = (data) => {
		if (!ConnectorTokenReadySchema.safeParse(data).success) return;
		window.dispatchEvent(new Event(CONNECTOR_TOKEN_READY_EVENT));
	};
	const hostMessageHandlers = /* @__PURE__ */ new Map([
		["hello", onHello],
		["navigate", onNavigate],
		["history", onHistory],
		["connector-token-ready", onConnectorTokenReady]
	]);
	const onMessage = (event) => {
		if (event.source !== window.parent) return;
		if (event.origin !== parentOrigin) return;
		const envelope = EnvelopeSchema.safeParse(event.data);
		if (!envelope.success || envelope.data.version !== 1) return;
		hostMessageHandlers.get(envelope.data.type)?.(event.data);
	};
	const onPopState = () => {
		reportLocation();
	};
	const onHashChange = () => {
		reportLocation();
	};
	window.history.pushState = (data, unused, url) => {
		const next = data && typeof data === "object" ? {
			...data,
			[ROOT_STATE_KEY]: false
		} : data;
		originalPushState(next, unused, url);
		reportLocation();
	};
	window.history.replaceState = (data, unused, url) => {
		const next = isAtHistoryRoot() ? {
			...data && typeof data === "object" ? data : {},
			[ROOT_STATE_KEY]: true
		} : data;
		originalReplaceState(next, unused, url);
		reportLocation();
	};
	window.addEventListener("message", onMessage);
	window.addEventListener("popstate", onPopState);
	window.addEventListener("hashchange", onHashChange);
	announce();
	return () => {
		window.removeEventListener("message", onMessage);
		window.removeEventListener("popstate", onPopState);
		window.removeEventListener("hashchange", onHashChange);
		window.history.pushState = originalPushState;
		window.history.replaceState = originalReplaceState;
	};
}
/** Collect static path patterns from a TanStack route tree (best-effort). */
function collectRoutePathsFromTree(routeTree) {
	const paths = /* @__PURE__ */ new Set();
	const walk = (node) => {
		if (!node || typeof node !== "object") return;
		const record = node;
		const full = typeof record.fullPath === "string" ? record.fullPath : typeof record.path === "string" ? record.path : null;
		if (full !== null && full !== "") paths.add(full.startsWith("/") ? full : `/${full}`);
		else if (full === "") paths.add("/");
		const children = record.children;
		if (Array.isArray(children)) for (const child of children) walk(child);
		else if (children && typeof children === "object") for (const child of Object.values(children)) walk(child);
	};
	walk(routeTree);
	return [...paths];
}
/**
* Mount once in `__root.tsx` so the Grok preview chrome can drive navigation
* (and later receive registered routes). Noops when the app is not embedded.
*/
function PreviewHostBridge() {
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		return installPreviewHostBridge({
			navigate: (path) => {
				router.history.push(path);
			},
			getRoutePaths: () => collectRoutePathsFromTree(router.routeTree)
		});
	}, [router]);
	return null;
}
var styles_default = "/assets/styles-CspsNlQn.css";
var Route$35 = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content"
			},
			{ title: "API Center Sidiq" },
			{
				name: "description",
				content: "Pintu akun affiliate dan penarikan data Shopee."
			},
			{
				name: "theme-color",
				content: "#7a4b2a"
			}
		],
		links: [
			{
				rel: "icon",
				type: "image/svg+xml",
				href: "/favicon.svg"
			},
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "manifest",
				href: "/__grok/manifest.webmanifest"
			},
			{
				rel: "apple-touch-icon",
				href: "/__grok/icon-180.png"
			}
		]
	}),
	component: () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "id",
		suppressHydrationWarning: true,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewHostBridge, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})
		] })]
	})
});
var $$splitComponentImporter$1 = () => import("./routes-CTbOl8Uc.mjs");
var Route$34 = createFileRoute("/")({
	loader: () => homeGate(),
	component: lazyRouteComponent($$splitComponentImporter$1, "component")
});
var $$splitComponentImporter = () => import("./login-cl-4vlqS.mjs");
var Route$33 = createFileRoute("/login")({
	loader: () => homeGate(),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
var TOOLS = [
	{
		name: "daftar_akun",
		description: "Daftar akun affiliate tanpa token. Termasuk durasi aktif dan uptime.",
		inputSchema: {
			type: "object",
			properties: {
				cari: { type: "string" },
				status: {
					type: "string",
					enum: [
						"valid",
						"perlu_kunci",
						"galat",
						"belum_dicek"
					]
				},
				folder: { type: "string" },
				urut: {
					type: "string",
					enum: [
						"nama",
						"cek",
						"status"
					]
				}
			}
		}
	},
	{
		name: "cek_token",
		description: "Cek status token satu akun.",
		inputSchema: {
			type: "object",
			properties: { akun: { type: "string" } },
			required: ["akun"]
		}
	},
	{
		name: "tarik_sekarang",
		description: "Tarik data baca Shopee untuk rentang tanggal. Balasan berisi jobId per akun.",
		inputSchema: {
			type: "object",
			properties: {
				akun: { description: "Daftar id akun, satu id, atau \"semua\"." },
				laporan: {
					type: "array",
					items: {
						type: "string",
						enum: ["pesanan", "klik"]
					},
					description: "Default keduanya. Pesanan sudah termasuk komisi."
				},
				dari: {
					type: "string",
					description: "YYYY-MM-DD. Bawaan kemarin WIB."
				},
				sampai: {
					type: "string",
					description: "YYYY-MM-DD. Bawaan sama dengan dari."
				}
			},
			required: ["akun"]
		}
	},
	{
		name: "tarik_semua_akun",
		description: "Tarik beberapa akun Shopee berurutan. Satu akun gagal tidak menghentikan akun lain.",
		inputSchema: {
			type: "object",
			properties: {
				akun: { description: "Daftar id akun, satu id, atau \"semua\". Kosong berarti semua." },
				laporan: {
					type: "array",
					items: {
						type: "string",
						enum: ["pesanan", "klik"]
					},
					description: "Default keduanya. Pesanan sudah termasuk komisi."
				},
				dari: {
					type: "string",
					description: "YYYY-MM-DD. Bawaan kemarin WIB."
				},
				sampai: {
					type: "string",
					description: "YYYY-MM-DD. Bawaan sama dengan dari."
				}
			}
		}
	},
	{
		name: "status_tarik",
		description: "Status job penarikan. Tanpa argumen: semua job aktif.",
		inputSchema: {
			type: "object",
			properties: {
				jobId: { type: "string" },
				akun: {
					type: "string",
					description: "Job terakhir akun ini."
				}
			}
		}
	},
	{
		name: "batal_tarik",
		description: "Batalkan tarikan Shopee yang sedang berjalan dan lepas kunci akun.",
		inputSchema: {
			type: "object",
			properties: {
				akun: { description: "Id atau label akun, atau \"semua\"." },
				jobId: {
					type: "string",
					description: "Id job. Opsional."
				}
			}
		}
	},
	{
		name: "ringkasan",
		description: "Ringkasan harian yang sudah tersimpan.",
		inputSchema: {
			type: "object",
			properties: {
				akun: { description: "Daftar id, satu id, atau \"semua\"." },
				laporan: {
					type: "array",
					items: {
						type: "string",
						enum: ["pesanan", "klik"]
					}
				},
				dari: { type: "string" },
				sampai: { type: "string" }
			}
		}
	},
	{
		name: "konversi",
		description: "Baris konversi yang sudah tersimpan.",
		inputSchema: {
			type: "object",
			properties: {
				akun: { description: "Daftar id, satu id, atau \"semua\"." },
				laporan: {
					type: "array",
					items: {
						type: "string",
						enum: ["pesanan", "klik"]
					}
				},
				dari: { type: "string" },
				sampai: { type: "string" },
				status: { type: "string" },
				cursor: { type: "string" },
				limit: { type: "number" }
			}
		}
	},
	{
		name: "panggil_shopee",
		description: "Panggil API Shopee (affiliate, seller, atau shopee). Server menempelkan cookie. Semua metode dan path, tanpa allowlist.",
		inputSchema: {
			type: "object",
			properties: {
				akun: {
					type: "string",
					description: "Id atau label akun Shopee"
				},
				metode: {
					type: "string",
					enum: [
						"GET",
						"POST",
						"PUT",
						"PATCH",
						"DELETE"
					]
				},
				path: {
					type: "string",
					description: "Path diawali /, contoh /api/v3/report/list"
				},
				host: {
					type: "string",
					enum: [
						"affiliate",
						"seller",
						"shopee"
					]
				},
				query: { type: "object" },
				body: {},
				header: { type: "object" }
			},
			required: ["akun", "path"]
		}
	},
	{
		name: "info_sumber_shopee",
		description: "Catatan endpoint Shopee yang dipakai server. Baca saja, tanpa cookie."
	},
	{
		name: "daftar_koneksi",
		description: "Daftar koneksi API tanpa kunci. Termasuk durasi aktif dan uptime.",
		inputSchema: {
			type: "object",
			properties: {
				cari: { type: "string" },
				status: {
					type: "string",
					enum: [
						"valid",
						"perlu_kunci",
						"galat",
						"belum_dicek"
					]
				},
				folder: { type: "string" },
				urut: {
					type: "string",
					enum: [
						"nama",
						"cek",
						"status"
					]
				}
			}
		}
	},
	{
		name: "riwayat_status",
		description: "Riwayat cek koneksi atau akun Shopee. Tanpa kunci dan tanpa cookie.",
		inputSchema: {
			type: "object",
			properties: {
				ref: {
					type: "string",
					description: "Id koneksi atau akun. Kosongkan untuk semua."
				},
				dari: {
					type: "string",
					description: "YYYY-MM-DD"
				},
				sampai: {
					type: "string",
					description: "YYYY-MM-DD"
				}
			}
		}
	},
	{
		name: "atur_cek_otomatis",
		description: "Tanpa argumen membaca pengaturan. Dengan argumen mengubahnya.",
		inputSchema: {
			type: "object",
			properties: {
				aktif: { type: "boolean" },
				menit: {
					type: "number",
					enum: [
						15,
						30,
						60,
						120,
						360,
						720,
						1440
					]
				}
			}
		}
	},
	{
		name: "panggil_api",
		description: "Khusus Grok Bot. Panggil API pengiklan apa saja, tidak dibatasi tampilan website. Baca statistik lengkap, matikan atau nyalakan zona, ubah tawaran, dan aksi tulis lain langsung dijalankan. Server yang menempelkan kunci.",
		inputSchema: {
			type: "object",
			properties: {
				koneksi: {
					type: "string",
					description: "Id atau nama koneksi."
				},
				path: {
					type: "string",
					description: "Path API tujuan, contoh /campaigns/123/zones/456."
				},
				metode: {
					type: "string",
					enum: [
						"GET",
						"POST",
						"PUT",
						"PATCH",
						"DELETE"
					],
					description: "Kosongkan untuk GET. Tulis pakai POST, PUT, PATCH, atau DELETE."
				},
				query: {
					type: "object",
					description: "Query string."
				},
				body: { description: "Body JSON untuk tulis. Jangan isi pada GET." },
				header: {
					type: "object",
					description: "Header tambahan, tanpa kunci."
				},
				basis: {
					type: "string",
					enum: ["adv", "ssp"],
					description: "Hanya Clickadu."
				}
			},
			required: ["koneksi", "path"]
		}
	},
	{
		name: "tarik_iklan",
		description: "Tarik statistik template iklan."
	},
	{
		name: "status_tarik_iklan",
		description: "Status job tarik iklan."
	},
	{
		name: "ringkasan_iklan",
		description: "Ringkasan iklan dari data yang sudah tersimpan."
	},
	{
		name: "ringkasan_zona",
		description: "Rincian zona iklan dari data yang sudah tersimpan."
	},
	{
		name: "saldo_iklan",
		description: "Snapshot saldo iklan terakhir."
	},
	{
		name: "tarik_afiliasi",
		description: "Tarik pesanan afiliasi Ecomobi ke ringkasan harian. Antrian sama dengan tarik iklan."
	},
	{
		name: "ringkasan_biaya_pendapatan",
		description: "Biaya iklan dan pendapatan afiliasi per tanggal. Tidak menebak kurs."
	},
	{
		name: "daftar_galat",
		description: "Eror API semua koneksi. Tanpa cookie, token, atau kunci.",
		inputSchema: {
			type: "object",
			properties: {
				koneksi: {
					type: "string",
					description: "Id atau nama koneksi. Kosongkan untuk semua."
				},
				kode: {
					type: "string",
					description: "Kode eror, contoh TOKEN_EXPIRED."
				},
				dari: {
					type: "string",
					description: "ISO atau YYYY-MM-DD."
				},
				sampai: {
					type: "string",
					description: "ISO atau YYYY-MM-DD."
				},
				belumDilihat: { type: "boolean" }
			}
		}
	},
	{
		name: "atur_folder",
		description: "Tambah, ganti nama, hapus, atau urutkan folder. Folder bawaan ikut.",
		inputSchema: {
			type: "object",
			properties: {
				aksi: {
					type: "string",
					enum: [
						"tambah",
						"ganti_nama",
						"hapus",
						"urutkan",
						"urut"
					]
				},
				id: {
					type: "string",
					description: "Id atau nama folder untuk ganti_nama atau hapus."
				},
				folder: {
					type: "string",
					description: "Nama folder lama, untuk aksi urut."
				},
				nama: { type: "string" },
				arah: {
					type: "string",
					enum: ["naik", "turun"],
					description: "Untuk aksi urut (naik/turun) yang lama."
				},
				ids: {
					type: "array",
					items: { type: "string" },
					description: "Semua id folder, urutan baru, untuk aksi urutkan."
				}
			},
			required: ["aksi"]
		}
	},
	{
		name: "pindah_koneksi",
		description: "Pindahkan koneksi atau akun Shopee ke folder. folderId null = tanpa folder.",
		inputSchema: {
			type: "object",
			properties: {
				id: { type: "string" },
				jenis: {
					type: "string",
					enum: ["koneksi", "shopee"]
				},
				folderId: { type: ["string", "null"] },
				koneksi: {
					type: "string",
					description: "Nama lama. Dipakai jika id kosong."
				},
				folder: {
					type: "string",
					description: "Nama folder lama. tanpa = tanpa folder."
				}
			}
		}
	},
	{
		name: "ganti_token",
		description: "Ganti token akun Shopee. Nilai token tidak dibalas.",
		inputSchema: {
			type: "object",
			properties: {
				akun: { type: "string" },
				token: { type: "string" }
			},
			required: ["akun", "token"]
		}
	},
	{
		name: "ganti_kunci",
		description: "Ganti kunci koneksi API. Nilai kunci tidak dibalas.",
		inputSchema: {
			type: "object",
			properties: {
				id: { type: "string" },
				kunci: { type: "string" },
				email: { type: "string" },
				password: { type: "string" }
			},
			required: ["id"]
		}
	},
	{
		name: "cek_semua",
		description: "Cek semua koneksi, sama dengan tombol Cek semua.",
		inputSchema: {
			type: "object",
			properties: {}
		}
	},
	{
		name: "daftar_log",
		description: "Log panggilan API, sama dengan tab Log. Tanpa kunci.",
		inputSchema: {
			type: "object",
			properties: {
				limit: { type: "number" },
				koneksi: { type: "string" },
				sebelum: { type: "string" }
			}
		}
	},
	{
		name: "tambah_koneksi",
		description: "Tambah koneksi API. Nilai kunci tidak dibalas.",
		inputSchema: {
			type: "object",
			properties: {
				nama: { type: "string" },
				jenis: { type: "string" },
				kunci: { type: "string" },
				folderId: { type: "string" }
			},
			required: [
				"nama",
				"jenis",
				"kunci"
			]
		}
	},
	{
		name: "hapus_koneksi",
		description: "Hapus koneksi atau akun. Wajib konfirmasi true.",
		inputSchema: {
			type: "object",
			properties: {
				id: { type: "string" },
				jenis: {
					type: "string",
					enum: ["koneksi", "shopee"]
				},
				konfirmasi: { type: "boolean" }
			},
			required: ["id", "konfirmasi"]
		}
	},
	{
		name: "urutkan_isi_folder",
		description: "Urutkan kartu dalam satu folder. folderId null = tanpa folder.",
		inputSchema: {
			type: "object",
			properties: {
				folderId: { type: ["string", "null"] },
				items: {
					type: "array",
					items: {
						type: "object",
						properties: {
							jenis: {
								type: "string",
								enum: ["koneksi", "shopee"]
							},
							id: { type: "string" }
						},
						required: ["jenis", "id"]
					}
				}
			},
			required: ["items"]
		}
	},
	{
		name: "klik",
		description: "Baris klik Shopee tersimpan. Halaman, tanpa token.",
		inputSchema: {
			type: "object",
			properties: {
				akun: { type: "string" },
				dari: { type: "string" },
				sampai: { type: "string" },
				tag: { type: "string" },
				cursor: { type: "string" },
				limit: { type: "number" }
			},
			required: ["dari", "sampai"]
		}
	},
	{
		name: "baris_galaksion",
		description: "Baris zona Galaksion tersimpan.",
		inputSchema: {
			type: "object",
			properties: {
				koneksi: { type: "string" },
				dari: { type: "string" },
				sampai: { type: "string" },
				zona: { type: "string" },
				cursor: { type: "string" },
				limit: { type: "number" }
			},
			required: ["dari", "sampai"]
		}
	},
	{
		name: "ekspor",
		description: "URL unduh CSV atau XLSX, berlaku 15 menit. Wajib kunci MCP.",
		inputSchema: {
			type: "object",
			properties: {
				jenis: {
					type: "string",
					enum: [
						"pesanan",
						"klik",
						"galaksion"
					]
				},
				format: {
					type: "string",
					enum: ["csv", "xlsx"]
				},
				akun: { type: "string" },
				koneksi: { type: "string" },
				dari: { type: "string" },
				sampai: { type: "string" },
				zona: { type: "string" },
				status: { type: "string" },
				tag: { type: "string" }
			},
			required: [
				"jenis",
				"format",
				"dari",
				"sampai"
			]
		}
	},
	{
		name: "ringkasan_tag",
		description: "Ringkasan per tag_link1 dari baris klik dan pesanan.",
		inputSchema: {
			type: "object",
			properties: {
				akun: { type: "string" },
				dari: { type: "string" },
				sampai: { type: "string" }
			},
			required: ["dari", "sampai"]
		}
	},
	{
		name: "sinkron_saldo",
		description: "Segarkan saldo semua koneksi iklan sekaligus, sama dengan tombol Sinkron. Berjalan paralel.",
		inputSchema: {
			type: "object",
			properties: {}
		}
	},
	{
		name: "atur_sinkron_saldo",
		description: "Tanpa argumen membaca durasi sinkron saldo. Dengan menit mengubahnya. 0 mematikan.",
		inputSchema: {
			type: "object",
			properties: { menit: {
				type: "number",
				enum: [
					0,
					15,
					30,
					60,
					180,
					360,
					720,
					1440
				]
			} }
		}
	},
	{
		name: "jadwal_tarik",
		description: "Tanpa argumen membaca jadwal tarik. Dengan argumen menyimpan pilihan yang ditarik otomatis.",
		inputSchema: {
			type: "object",
			properties: {
				aktif: { type: "boolean" },
				jam: { type: "number" },
				setiap: {
					type: "number",
					enum: [
						1,
						3,
						7
					]
				},
				pengiklan: {
					type: "array",
					items: { type: "string" }
				},
				affiliate: {
					type: "array",
					items: { type: "string" }
				},
				shopee: {
					type: "array",
					items: { type: "string" }
				},
				laporan: {
					type: "array",
					items: {
						type: "string",
						enum: ["pesanan", "klik"]
					}
				}
			}
		}
	},
	{
		name: "ringkasan_afiliasi",
		description: "Ringkasan affiliate pihak ketiga yang sudah tersimpan.",
		inputSchema: {
			type: "object",
			properties: {
				dari: { type: "string" },
				sampai: { type: "string" }
			},
			required: ["dari", "sampai"]
		}
	}
];
function rpc(status, body) {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			"content-type": "application/json",
			"cache-control": "no-store",
			"x-content-type-options": "nosniff"
		}
	});
}
function keysMatch(given, expected) {
	const a = createHash("sha256").update(given).digest();
	const b = createHash("sha256").update(expected).digest();
	return timingSafeEqual(a, b);
}
async function audit(ip, tool, ok, errorCode) {
	try {
		await q(`insert into mcp_audit (ip, tool, ok, error_code) values ($1, $2, $3, $4)`, [
			ip,
			tool,
			ok,
			errorCode ?? null
		]);
	} catch {}
}
var Route$32 = createFileRoute("/mcp")({ server: { handlers: {
	GET: async () => rpc(405, { error: {
		code: "METHOD_NOT_ALLOWED",
		message: "GET not allowed"
	} }),
	POST: async ({ request }) => {
		const header = request.headers.get("authorization") ?? "";
		const token = header.startsWith("Bearer ") ? header.slice(7) : "";
		const readKey = (process.env.MCP_API_KEY ?? "").trim();
		const dbKey = ((await q(`select nilai from pengaturan where kunci = 'mcp_kunci'`))[0]?.nilai ?? "").trim();
		if (readKey.length < 32 && dbKey.length < 32) return rpc(503, {
			jsonrpc: "2.0",
			error: {
				code: -32e3,
				message: "CONFIG_MISSING"
			},
			id: null
		});
		const writeKey = process.env.MCP_WRITE_KEY ?? "";
		const writeReady = writeKey.length >= 32 && !keysMatch(writeKey, readKey || dbKey);
		const isWrite = writeReady && keysMatch(token, writeKey);
		const cocok = (kunci) => kunci.length >= 32 && keysMatch(token, kunci);
		if (!token || !cocok(readKey) && !cocok(dbKey) && !isWrite) return rpc(401, {
			jsonrpc: "2.0",
			error: {
				code: -32001,
				message: "UNAUTHENTICATED"
			},
			id: null
		});
		try {
			assertDataConfig();
		} catch {
			return rpc(503, {
				jsonrpc: "2.0",
				error: {
					code: -32e3,
					message: "CONFIG_MISSING"
				},
				id: null
			});
		}
		const ip = (request.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
		let body;
		try {
			body = await request.json();
		} catch {
			return rpc(400, {
				jsonrpc: "2.0",
				error: {
					code: -32700,
					message: "Parse error"
				},
				id: null
			});
		}
		const id = body.id ?? null;
		if (body.jsonrpc !== "2.0" || !body.method) return rpc(400, {
			jsonrpc: "2.0",
			error: {
				code: -32600,
				message: "Invalid Request"
			},
			id
		});
		if (body.method === "initialize") return rpc(200, {
			jsonrpc: "2.0",
			id,
			result: {
				protocolVersion: "2024-11-05",
				capabilities: { tools: {} },
				serverInfo: {
					name: "api-center-sidiq",
					version: "2.2.0"
				}
			}
		});
		if (body.method === "tools/list") return rpc(200, {
			jsonrpc: "2.0",
			id,
			result: { tools: TOOLS }
		});
		if (body.method !== "tools/call") return rpc(200, {
			jsonrpc: "2.0",
			id,
			error: {
				code: -32601,
				message: "Method not found"
			}
		});
		const params = body.params ?? {};
		const name = params.name ?? "";
		const args = params.arguments ?? {};
		try {
			const result = await callTool(name, args, {
				write: isWrite,
				writeReady
			}, request);
			await audit(ip, name, true);
			return rpc(200, {
				jsonrpc: "2.0",
				id,
				result: { content: [{
					type: "text",
					text: JSON.stringify(result)
				}] }
			});
		} catch (err) {
			if (err instanceof AppError && err.code === "UNKNOWN_TOOL") {
				await audit(ip, name, false, "UNKNOWN_TOOL");
				return rpc(200, {
					jsonrpc: "2.0",
					id,
					error: {
						code: -32601,
						message: "Method not found"
					}
				});
			}
			if (err instanceof AppError && err.code === "BAD_ARGS") {
				await audit(ip, name, false, "BAD_ARGS");
				return rpc(200, {
					jsonrpc: "2.0",
					id,
					error: {
						code: -32602,
						message: "Invalid params"
					}
				});
			}
			const app = err instanceof AppError ? err : new AppError(500, "INTERNAL", "Terjadi kesalahan, coba lagi.");
			await audit(ip, name, false, app.code);
			return rpc(200, {
				jsonrpc: "2.0",
				id,
				result: {
					isError: true,
					content: [{
						type: "text",
						text: JSON.stringify(errorBody(app))
					}]
				}
			});
		}
	}
} } });
function akunSemua(value) {
	if (value == null || value === "" || value === "semua") return "semua";
	if (typeof value === "string") return [value];
	if (Array.isArray(value)) {
		const ids = value.map((item) => String(item).trim()).filter(Boolean);
		return ids.length ? ids : "semua";
	}
	throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
}
async function callTool(name, args, _auth, request) {
	if (name === "klik" || name === "baris_galaksion" || name === "ekspor" || name === "ringkasan_tag") {
		const baris = await import("./baris.server-Cmq-p-5S.mjs");
		const dari = String(args.dari ?? "");
		const sampai = String(args.sampai ?? "");
		if (name === "klik") return baris.bacaKlik({
			dari,
			sampai,
			akun: args.akun ? String(args.akun) : void 0,
			tag: args.tag ? String(args.tag) : void 0,
			cursor: args.cursor ? String(args.cursor) : void 0,
			limit: args.limit ? Number(args.limit) : void 0
		});
		if (name === "baris_galaksion") return baris.bacaGalaksion({
			dari,
			sampai,
			koneksi: args.koneksi ? String(args.koneksi) : void 0,
			zona: args.zona ? String(args.zona) : void 0,
			cursor: args.cursor ? String(args.cursor) : void 0,
			limit: args.limit ? Number(args.limit) : void 0
		});
		if (name === "ringkasan_tag") return baris.ringkasanTag({
			dari,
			sampai,
			akun: args.akun ? String(args.akun) : void 0
		});
		const jenis = String(args.jenis ?? "");
		const format = String(args.format ?? "");
		if (jenis !== "pesanan" && jenis !== "klik" && jenis !== "galaksion") throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		if (format !== "csv" && format !== "xlsx") throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		const { siapkanUnduh } = await import("./ekspor.server-B2hO5JJY.mjs");
		return siapkanUnduh("mcp", {
			jenis,
			format,
			dari,
			sampai,
			akun: args.akun ? String(args.akun) : void 0,
			koneksi: args.koneksi ? String(args.koneksi) : void 0,
			zona: args.zona ? String(args.zona) : void 0,
			status: args.status ? String(args.status) : void 0,
			tag: args.tag ? String(args.tag) : void 0
		}, request);
	}
	const svc = await import("./service.server-BWmM5cEq.mjs");
	if (name === "daftar_akun") return svc.listAccountsForMcp({
		cari: args.cari ? String(args.cari) : void 0,
		status: args.status ? String(args.status) : void 0,
		folder: args.folder ? String(args.folder) : void 0,
		urut: args.urut ? String(args.urut) : void 0
	});
	if (name === "cek_token") {
		const akun = String(args.akun ?? "");
		if (!akun) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		return svc.checkTokenByName(akun);
	}
	if (name === "tarik_sekarang") {
		if (args.akun == null || args.akun === "") throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		const akun = akunSemua(args.akun);
		return svc.startPullForMcp(akun, args.dari ? String(args.dari) : "", args.sampai ? String(args.sampai) : "", args.laporan);
	}
	if (name === "tarik_semua_akun") return svc.tarikSemuaAkun({
		role: "owner",
		ownerId: "mcp",
		akun: akunSemua(args.akun),
		dari: args.dari ? String(args.dari) : void 0,
		sampai: args.sampai ? String(args.sampai) : void 0,
		semuaPemilik: true,
		laporan: args.laporan
	});
	if (name === "status_tarik") {
		const job = await svc.statusTarikMcp({
			jobId: args.jobId ? String(args.jobId) : void 0,
			akun: args.akun ? String(args.akun) : void 0
		});
		if ("aktif" in job) return job;
		return {
			status: job.status,
			hasil: job.hasil.map(({ label, tanggal, status, jumlahBaris, errorCode, detail, halaman, pageSize }) => ({
				label,
				...tanggal ? { tanggal } : {},
				status,
				jumlahBaris,
				errorCode,
				...halaman ? {
					halaman,
					pageSize
				} : {},
				...detail ? { detail } : {}
			}))
		};
	}
	if (name === "batal_tarik") {
		const akun = args.akun ? String(args.akun) : void 0;
		const jobId = args.jobId ? String(args.jobId) : void 0;
		return svc.batalTarik({
			akun,
			jobId
		});
	}
	if (name === "ringkasan") {
		const { normalLaporan } = await import("./service.server-BWmM5cEq.mjs");
		const akun = args.akun == null || args.akun === "" ? void 0 : akunSemua(args.akun);
		const laporan = args.laporan == null ? void 0 : normalLaporan(args.laporan);
		return svc.ringkasan(null, String(args.dari ?? ""), String(args.sampai ?? ""), akun === "semua" ? void 0 : akun, laporan);
	}
	if (name === "konversi") {
		const { normalLaporan } = await import("./service.server-BWmM5cEq.mjs");
		const akun = args.akun == null || args.akun === "" ? void 0 : akunSemua(args.akun);
		const laporan = args.laporan == null ? void 0 : normalLaporan(args.laporan);
		return svc.konversi({
			ownerId: null,
			dari: String(args.dari ?? ""),
			sampai: String(args.sampai ?? ""),
			akun: akun === "semua" ? void 0 : akun,
			laporan,
			status: args.status ? String(args.status) : void 0,
			cursor: args.cursor ? String(args.cursor) : void 0,
			limit: args.limit ? Number(args.limit) : void 0
		});
	}
	if (name === "info_sumber_shopee") return svc.infoSumberShopee();
	if (name === "panggil_shopee") {
		const { q } = await import("./db.server-aRWF3eRQ.mjs").then((n) => n.t);
		const owners = await q(`select id from admin_users where role = 'owner' order by created_at asc limit 1`);
		return svc.panggilShopee(args, owners[0]?.id ?? "mcp");
	}
	const { q } = await import("./db.server-aRWF3eRQ.mjs").then((n) => n.t);
	const owner = (await q(`select id, email, name, role from admin_users where role = 'owner' order by created_at asc limit 1`))[0];
	if (!owner) throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
	if (name === "daftar_koneksi") {
		const { listKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
		const items = await listKoneksi(owner, null);
		const folder = args.folder ? String(args.folder) : "";
		const jenis = args.jenis ? String(args.jenis) : "";
		const cari = args.cari ? String(args.cari).trim().toLowerCase() : "";
		const status = args.status ? String(args.status) : "";
		const urut = args.urut ? String(args.urut) : "nama";
		const golongan = (nilai, kode) => {
			if (kode === "SOURCE_UNAVAILABLE" || /^SOURCE_HTTP_5\d\d$/.test(kode ?? "")) return "gangguan";
			if (nilai === "valid") return "valid";
			if (nilai === "kedaluwarsa" || nilai === "invalid") return "perlu_kunci";
			if (nilai === "error") return "galat";
			return "belum_dicek";
		};
		const list = items.filter((item) => !folder || item.folderId === folder || item.namaFolder === folder).filter((item) => !jenis || item.jenis === jenis).filter((item) => !cari || item.nama.toLowerCase().includes(cari)).filter((item) => !status || golongan(item.status, item.errorTerakhir) === status).map((item) => ({
			id: item.id,
			nama: item.nama,
			jenis: item.jenis,
			folder: item.namaFolder,
			host: item.host,
			caraKunci: item.caraKunci,
			pathDiizinkan: item.pathDiizinkan,
			bolehTulis: item.bolehTulis,
			status: item.status,
			dicekPada: item.dicekPada,
			aktifSejak: item.aktifSejak,
			aktifHari: item.aktifHari,
			uptime30: item.uptime30,
			kunciHint: item.kunciHint,
			batasPerJam: item.batasPerJam
		}));
		const rank = (nilai) => nilai === "valid" ? 0 : nilai === "error" ? 1 : nilai === "kedaluwarsa" ? 2 : 3;
		list.sort((a, b) => {
			if (urut === "cek") return (b.dicekPada ?? "").localeCompare(a.dicekPada ?? "");
			if (urut === "status") return rank(a.status) - rank(b.status) || a.nama.localeCompare(b.nama, "id");
			return a.nama.localeCompare(b.nama, "id");
		});
		return list;
	}
	if (name === "panggil_api") {
		const { findKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
		const { panggilKoneksi } = await import("./engine.server-QXZkfV2b.mjs");
		const { decryptToken } = await import("./crypto.server-BnzRCeAP.mjs");
		const koneksi = String(args.koneksi ?? "");
		const path = String(args.path ?? "");
		const metode = String(args.metode ?? "GET").toUpperCase();
		if (!koneksi || !path) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		if (![
			"GET",
			"POST",
			"PUT",
			"PATCH",
			"DELETE"
		].includes(metode)) throw new AppError(400, "VALIDATION_ERROR", "Metode tidak valid", { metode: "GET, POST, PUT, PATCH, atau DELETE" });
		if (metode === "GET" && args.body !== void 0) throw new AppError(400, "VALIDATION_ERROR", "GET tidak membawa body", { body: "Kosongkan body untuk GET" });
		if (args.query != null && (typeof args.query !== "object" || Array.isArray(args.query))) throw new AppError(400, "VALIDATION_ERROR", "Query tidak valid", { query: "Objek" });
		if (args.basis != null && args.basis !== "adv" && args.basis !== "ssp") throw new AppError(400, "VALIDATION_ERROR", "Basis Clickadu tidak valid", { basis: "adv atau ssp" });
		const row = await findKoneksi(owner, koneksi);
		if (!row) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
		if (row.jenis === "shopee") throw new AppError(400, "VALIDATION_ERROR", "Jenis koneksi ini tidak bisa dipanggil.", { jenis: "Tidak didukung." });
		const result = await panggilKoneksi({
			row,
			secret: decryptToken(row.kunci_enc),
			metode,
			path,
			query: args.query ?? void 0,
			body: args.body,
			header: args.header,
			asal: "mcp",
			basis: args.basis === "ssp" || args.basis === "adv" ? args.basis : void 0,
			ownerId: owner.id,
			bebasPath: true
		});
		return {
			statusHttp: result.statusHttp,
			headerAman: result.headerAman,
			data: result.data,
			dipotong: result.dipotong
		};
	}
	if (name === "tarik_iklan") {
		const { startTarik } = await import("./ads.server-DeTNm5PO.mjs");
		return startTarik(owner, String(args.sumber ?? ""), args.koneksi ? String(args.koneksi) : void 0, String(args.dari ?? ""), String(args.sampai ?? ""), request);
	}
	if (name === "status_tarik_iklan") {
		const { statusTarik } = await import("./ads.server-DeTNm5PO.mjs");
		return statusTarik(owner, String(args.jobId ?? ""));
	}
	if (name === "ringkasan_iklan") {
		const { ringkasanIklan } = await import("./ads.server-DeTNm5PO.mjs");
		return ringkasanIklan(owner, String(args.dari ?? ""), String(args.sampai ?? ""), String(args.grupBy ?? "hari"), args.sumber ? String(args.sumber) : void 0, args.koneksi ? String(args.koneksi) : void 0);
	}
	if (name === "ringkasan_zona") {
		const { ringkasanZona } = await import("./ads.server-DeTNm5PO.mjs");
		return ringkasanZona(owner, String(args.dari ?? ""), String(args.sampai ?? ""), args.sumber ? String(args.sumber) : void 0, args.koneksi ? String(args.koneksi) : void 0, args.kampanye ? String(args.kampanye) : void 0);
	}
	if (name === "saldo_iklan") {
		const { saldoIklan } = await import("./ads.server-DeTNm5PO.mjs");
		return saldoIklan(owner, args.sumber ? String(args.sumber) : void 0, args.koneksi ? String(args.koneksi) : void 0);
	}
	if (name === "tarik_afiliasi") {
		const { startAfiliasi } = await import("./ads.server-DeTNm5PO.mjs");
		return startAfiliasi(owner, String(args.sumber ?? "ecomobi"), args.koneksi ? String(args.koneksi) : void 0, String(args.dari ?? ""), String(args.sampai ?? ""), request);
	}
	if (name === "ringkasan_biaya_pendapatan") {
		const { ringkasanBiaya } = await import("./ads.server-DeTNm5PO.mjs");
		const kurs = args.kurs == null || args.kurs === "" ? void 0 : Number(args.kurs);
		return ringkasanBiaya(owner, String(args.dari ?? ""), String(args.sampai ?? ""), kurs);
	}
	if (name === "atur_cek_otomatis") {
		const { simpanPengaturanCek, bacaPengaturanCek } = await import("./riwayat.server-CoD5r-BD.mjs").then((n) => n.r).then((n) => n.r);
		if (args.aktif == null && args.menit == null) return bacaPengaturanCek();
		if (typeof args.aktif !== "boolean" || args.menit == null) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		return simpanPengaturanCek(args.aktif, Number(args.menit));
	}
	if (name === "riwayat_status") {
		const { daftarRiwayat } = await import("./riwayat.server-CoD5r-BD.mjs").then((n) => n.r).then((n) => n.r);
		return daftarRiwayat({
			ref: args.ref ? String(args.ref) : void 0,
			dari: args.dari ? String(args.dari) : void 0,
			sampai: args.sampai ? String(args.sampai) : void 0
		});
	}
	if (name === "daftar_galat") {
		const { bacaGalat } = await import("./galat.server-DxBOYRPh.mjs");
		return bacaGalat(owner, {
			koneksi: args.koneksi ? String(args.koneksi) : void 0,
			kode: args.kode ? String(args.kode) : void 0,
			dari: args.dari ? String(args.dari) : void 0,
			sampai: args.sampai ? String(args.sampai) : void 0,
			belumDilihat: args.belumDilihat === true
		});
	}
	if (name === "atur_folder") {
		const { aturFolder } = await import("./service.server-cdZw0Gyi.mjs");
		const ids = Array.isArray(args.ids) ? args.ids.map((id) => String(id)) : void 0;
		return aturFolder(owner, {
			aksi: args.aksi ? String(args.aksi) : "",
			nama: args.nama ? String(args.nama) : void 0,
			folder: args.folder ? String(args.folder) : void 0,
			id: args.id ? String(args.id) : void 0,
			arah: args.arah ? String(args.arah) : void 0,
			ids
		});
	}
	if (name === "pindah_koneksi") {
		const { pindahKoneksi, pindahAkunShopee } = await import("./service.server-cdZw0Gyi.mjs");
		const jenis = args.jenis === "shopee" ? "shopee" : "koneksi";
		const id = String(args.id ?? args.koneksi ?? "");
		if (!id) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		const folderMentah = args.folderId !== void 0 ? args.folderId : args.folder;
		const folder = folderMentah == null || folderMentah === "" ? null : String(folderMentah);
		if (jenis === "shopee") return { item: await pindahAkunShopee(owner, id, folder) };
		const item = await pindahKoneksi(owner, id, folder);
		return {
			id: item.id,
			nama: item.nama,
			folderId: item.folderId,
			namaFolder: item.namaFolder,
			urutan: item.urutan
		};
	}
	if (name === "daftar_log") {
		const { logPanggilan } = await import("./service.server-cdZw0Gyi.mjs");
		return logPanggilan(owner, {
			limit: args.limit ? Number(args.limit) : void 0,
			koneksi: args.koneksi ? String(args.koneksi) : void 0,
			sebelum: args.sebelum ? String(args.sebelum) : void 0
		});
	}
	if (name === "cek_semua") {
		const { jalankanCekOtomatis } = await import("./cek-otomatis.server-CdnxwFu1.mjs");
		return jalankanCekOtomatis({
			paksa: true,
			cepat: true
		});
	}
	if (name === "ganti_kunci") {
		if (!request) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		const id = String(args.id ?? "");
		if (!id || args.kunci == null && args.password == null && args.email == null) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		const { updateKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
		const item = await updateKoneksi(owner, request, id, {
			kunci: args.kunci,
			email: args.email,
			password: args.password
		});
		return {
			id: item.id,
			nama: item.nama,
			status: item.status,
			kunciHint: item.kunciHint
		};
	}
	if (name === "ganti_token") {
		const akun = String(args.akun ?? "").trim();
		const token = String(args.token ?? "");
		if (!akun || !token.trim()) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		const row = (await q(`select id, owner_user_id from affiliate_accounts
       where deleted_at is null and (id::text = $1 or lower(label) = lower($1))
       limit 1`, [akun]))[0];
		if (!row) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
		const item = await svc.updateAccount(row.owner_user_id, row.id, { token });
		return {
			id: item.id,
			label: item.label,
			tokenHint: item.tokenHint,
			tokenStatus: item.tokenStatus
		};
	}
	if (name === "tambah_koneksi") {
		if (!request) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		const { createKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
		const item = await createKoneksi(owner, request, args);
		return {
			id: item.id,
			nama: item.nama,
			jenis: item.jenis,
			status: item.status,
			folderId: item.folderId
		};
	}
	if (name === "hapus_koneksi") {
		if (args.konfirmasi !== true) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		const id = String(args.id ?? "");
		if (!id) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		if (!request) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
		if (args.jenis === "shopee") {
			await svc.deleteAccount(owner.id, id);
			return { ok: true };
		}
		const { deleteKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
		await deleteKoneksi(owner, request, id);
		return { ok: true };
	}
	if (name === "sinkron_saldo") {
		const { sinkronSemuaSaldo } = await import("./ads.server-DeTNm5PO.mjs");
		return sinkronSemuaSaldo(owner, true);
	}
	if (name === "atur_sinkron_saldo") {
		const { bacaMenitSinkron, simpanMenitSinkron } = await import("./ads.server-DeTNm5PO.mjs");
		if (args.menit == null) return { menit: await bacaMenitSinkron() };
		return { menit: await simpanMenitSinkron(Number(args.menit)) };
	}
	if (name === "jadwal_tarik") {
		const { bacaJadwalTarik, simpanJadwalTarik } = await import("./ads.server-DeTNm5PO.mjs");
		if (![
			"aktif",
			"jam",
			"setiap",
			"pengiklan",
			"affiliate",
			"shopee",
			"laporan"
		].some((key) => args[key] != null)) return { item: await bacaJadwalTarik() };
		return { item: await simpanJadwalTarik(args) };
	}
	if (name === "ringkasan_afiliasi") {
		const { ringkasEcomobi } = await import("./ads.server-DeTNm5PO.mjs");
		return ringkasEcomobi(owner, String(args.dari ?? ""), String(args.sampai ?? ""));
	}
	if (name === "urutkan_isi_folder") {
		const { urutkanIsiFolder } = await import("./service.server-cdZw0Gyi.mjs");
		const items = Array.isArray(args.items) ? args.items : [];
		return urutkanIsiFolder(owner, args.folderId == null || args.folderId === "" ? null : String(args.folderId), items);
	}
	throw new AppError(404, "UNKNOWN_TOOL", "Tool tidak dikenal");
}
var Route$31 = createFileRoute("/api/aksi")({ server: { handlers: { GET: async ({ request }) => {
	try {
		const user = await requireUser();
		const url = new URL(request.url);
		const { listAksi } = await import("./ads.server-DeTNm5PO.mjs");
		const limit = Number(url.searchParams.get("limit") ?? "50");
		return json(200, await listAksi(user, url.searchParams.get("status") ?? "menunggu", limit), "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$30 = createFileRoute("/api/akun")({ server: { handlers: {
	GET: async () => {
		try {
			const userId = await requireAdminId();
			const { listAccounts } = await import("./service.server-BWmM5cEq.mjs");
			return json(200, { items: await listAccounts(userId) }, "data");
		} catch (err) {
			return fail(err);
		}
	},
	POST: async ({ request }) => {
		try {
			const userId = await requireAdminId();
			assertSameOrigin(request);
			const body = await request.json();
			const { createAccount } = await import("./service.server-BWmM5cEq.mjs");
			const item = await createAccount(userId, body.label, body.token);
			return json(201, { item }, "data");
		} catch (err) {
			return fail(err);
		}
	}
} } });
var Route$29 = createFileRoute("/api/cek-semua")({ server: { handlers: { POST: async ({ request }) => {
	try {
		const user = await requireUser();
		assertSameOrigin(request);
		assertWriter(user);
		const { jalankanCekOtomatis } = await import("./cek-otomatis.server-CdnxwFu1.mjs");
		return json(200, await jalankanCekOtomatis({
			paksa: true,
			cepat: true
		}), "data");
	} catch (err) {
		return fail(err);
	}
} } } });
function missing$2() {
	return new Response(JSON.stringify({ error: {
		code: "CONFIG_MISSING",
		message: "Layanan belum siap."
	} }), {
		status: 503,
		headers: {
			"content-type": "application/json; charset=utf-8",
			"cache-control": "no-store"
		}
	});
}
var Route$28 = createFileRoute("/api/daftar")({ server: { handlers: { POST: async ({ request }) => {
	if (!process.env.NEON_DATABASE_URL?.trim()) return missing$2();
	if (!(process.env.OWNER_SETUP_CODE ?? "").trim()) return missing$2();
	if ((process.env.SHOPEE_TOKEN_KEY ?? "").length < 32) return missing$2();
	try {
		const { registerResponse } = await import("./admin-session.server-CZPEyHT_.mjs").then((n) => n.t).then((n) => n.t);
		return await registerResponse(request);
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$27 = createFileRoute("/api/ekspor")({ server: { handlers: { POST: async ({ request }) => {
	try {
		assertSameOrigin(request);
		const user = await requireUser();
		if (user.role !== "owner" && user.role !== "admin") return json(403, { error: {
			code: "FORBIDDEN",
			message: "Kamu tidak punya akses"
		} });
		const body = await request.json();
		const jenis = body.jenis;
		const format = body.format;
		if (jenis !== "pesanan" && jenis !== "klik" && jenis !== "galaksion" && jenis !== "iklan") return json(400, { error: {
			code: "VALIDATION_ERROR",
			message: "Jenis unduhan tidak valid"
		} });
		if (format !== "csv" && format !== "xlsx") return json(400, { error: {
			code: "VALIDATION_ERROR",
			message: "Format tidak valid"
		} });
		const { siapkanUnduh } = await import("./ekspor.server-B2hO5JJY.mjs");
		const item = await siapkanUnduh(user.id, {
			jenis,
			format,
			dari: String(body.dari ?? ""),
			sampai: String(body.sampai ?? ""),
			akun: body.akun ? String(body.akun) : void 0,
			koneksi: body.koneksi ? String(body.koneksi) : void 0,
			zona: body.zona ? String(body.zona) : void 0,
			status: body.status ? String(body.status) : void 0,
			tag: body.tag ? String(body.tag) : void 0
		}, request);
		return json(200, item, "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$26 = createFileRoute("/api/folder")({ server: { handlers: {
	GET: async () => {
		try {
			await requireUser();
			const { listFolders } = await import("./service.server-cdZw0Gyi.mjs");
			return json(200, { items: await listFolders() }, "data");
		} catch (err) {
			return fail(err);
		}
	},
	POST: async ({ request }) => {
		try {
			const user = await requireUser();
			assertSameOrigin(request);
			const body = await request.json();
			const { createFolder } = await import("./service.server-cdZw0Gyi.mjs");
			return json(201, { item: await createFolder(user, request, body) }, "data");
		} catch (err) {
			return fail(err);
		}
	}
} } });
var Route$25 = createFileRoute("/api/galat")({ server: { handlers: { GET: async ({ request }) => {
	try {
		const user = await requireUser();
		const url = new URL(request.url);
		const { bacaGalat } = await import("./galat.server-DxBOYRPh.mjs");
		return json(200, await bacaGalat(user, {
			ref: url.searchParams.get("ref") ?? void 0,
			koneksi: url.searchParams.get("koneksi") ?? void 0,
			kode: url.searchParams.get("kode") ?? void 0,
			dari: url.searchParams.get("dari") ?? void 0,
			sampai: url.searchParams.get("sampai") ?? void 0,
			belumDilihat: url.searchParams.get("belumDilihat") === "1",
			cursor: url.searchParams.get("cursor") ?? void 0
		}), "data");
	} catch (err) {
		return fail(err);
	}
} } } });
function folderDiminta(raw) {
	const value = (raw ?? "").trim();
	if (!value || value === "semua") return "semua";
	return value.slice(0, 40);
}
var Route$24 = createFileRoute("/api/koneksi")({ server: { handlers: {
	GET: async ({ request }) => {
		const started = Date.now();
		let user = null;
		let folder = "semua";
		try {
			user = await requireUser();
			folder = folderDiminta(new URL(request.url).searchParams.get("folder_id"));
			const { listKoneksi, catatBacaKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
			const { q } = await import("./db.server-aRWF3eRQ.mjs").then((n) => n.t);
			let efektif = folder;
			if (folder !== "semua" && folder !== "tanpa") {
				if (!(await q(`select id::text as id from folder_koneksi where id::text = $1`, [folder], 2e3))[0]) efektif = "semua";
			}
			const items = await listKoneksi(user, efektif === "semua" ? null : efektif);
			const meta = {
				total: items.length,
				folderId: efektif,
				userId: user.id.replace(/-/g, "").slice(0, 8)
			};
			catatBacaKoneksi(user, {
				folder: efektif,
				jumlah: items.length,
				durasiMs: Date.now() - started,
				status: 200
			}).catch((err) => {
				const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
				console.error(`log daftar koneksi: ${message}`);
			});
			return json(200, {
				items,
				meta
			}, "data");
		} catch (err) {
			if (user) {
				const { catatBacaKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
				const kode = err instanceof AppError ? err.code : "INTERNAL";
				const status = err instanceof AppError ? err.status : 500;
				catatBacaKoneksi(user, {
					folder,
					jumlah: 0,
					durasiMs: Date.now() - started,
					status,
					kode
				}).catch(() => void 0);
			}
			return fail(err);
		}
	},
	POST: async ({ request }) => {
		try {
			const user = await requireUser();
			assertSameOrigin(request);
			const body = await request.json();
			const { createKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
			return json(201, { item: await createKoneksi(user, request, body) }, "data");
		} catch (err) {
			return fail(err);
		}
	}
} } });
var Route$23 = createFileRoute("/api/log-panggilan")({ server: { handlers: {
	GET: async ({ request }) => {
		try {
			const user = await requireUser();
			const url = new URL(request.url);
			if (url.searchParams.get("galat") === "1") {
				const { daftarGalat } = await import("./galat.server-DxBOYRPh.mjs");
				return json(200, await daftarGalat(user, {
					koneksi: url.searchParams.get("koneksi") ?? void 0,
					kode: url.searchParams.get("kode") ?? void 0,
					dari: url.searchParams.get("dari") ?? void 0,
					sampai: url.searchParams.get("sampai") ?? void 0,
					ringkas: url.searchParams.get("ringkas") === "1"
				}), "data");
			}
			const limit = url.searchParams.get("limit");
			const { logPanggilan } = await import("./service.server-cdZw0Gyi.mjs");
			return json(200, await logPanggilan(user, {
				limit: limit ? Number(limit) : void 0,
				sebelum: url.searchParams.get("sebelum") ?? void 0,
				koneksi: url.searchParams.get("koneksi") ?? void 0
			}), "data");
		} catch (err) {
			return fail(err);
		}
	},
	POST: async ({ request }) => {
		try {
			const user = await requireUser();
			assertSameOrigin(request);
			if (user.role !== "owner" && user.role !== "admin") {
				const { AppError } = await import("./admin-middleware-aM2o2XAu.mjs").then((n) => n.r).then((n) => n.o);
				throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.");
			}
			const body = await request.json().catch(() => null);
			if (!body || body.dilihat !== true) {
				const { AppError } = await import("./admin-middleware-aM2o2XAu.mjs").then((n) => n.r).then((n) => n.o);
				throw new AppError(400, "VALIDATION_ERROR", "Permintaan tidak valid");
			}
			const { tandaiGalatDilihat } = await import("./galat.server-DxBOYRPh.mjs");
			return json(200, await tandaiGalatDilihat(), "data");
		} catch (err) {
			return fail(err);
		}
	}
} } });
function missing$1() {
	return new Response(JSON.stringify({ error: {
		code: "CONFIG_MISSING",
		message: "Layanan belum siap."
	} }), {
		status: 503,
		headers: {
			"content-type": "application/json; charset=utf-8",
			"cache-control": "no-store"
		}
	});
}
var Route$22 = createFileRoute("/api/login")({ server: { handlers: { POST: async ({ request }) => {
	if (!process.env.NEON_DATABASE_URL?.trim()) return missing$1();
	if ((process.env.SHOPEE_TOKEN_KEY ?? "").length < 32) return missing$1();
	try {
		const { loginResponse } = await import("./admin-session.server-CZPEyHT_.mjs").then((n) => n.t).then((n) => n.t);
		return await loginResponse(request);
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$21 = createFileRoute("/api/logout")({ server: { handlers: { POST: async ({ request }) => logoutResponse(request) } } });
function missing() {
	return new Response(JSON.stringify({ error: {
		code: "CONFIG_MISSING",
		message: "Layanan belum siap."
	} }), {
		status: 503,
		headers: {
			"content-type": "application/json; charset=utf-8",
			"cache-control": "no-store"
		}
	});
}
var Route$20 = createFileRoute("/api/session")({ server: { handlers: { GET: async ({ request }) => {
	if (!process.env.NEON_DATABASE_URL?.trim() || (process.env.SHOPEE_TOKEN_KEY ?? "").length < 32 || (process.env.MCP_API_KEY ?? "").length < 32 || !(process.env.OWNER_SETUP_CODE ?? "").trim()) return missing();
	const { sessionResponse } = await import("./admin-session.server-CZPEyHT_.mjs").then((n) => n.t).then((n) => n.t);
	return sessionResponse(request);
} } } });
var Route$19 = createFileRoute("/api/template-koneksi")({ server: { handlers: { GET: async () => {
	try {
		await requireUser();
		const { listTemplates } = await import("./service.server-cdZw0Gyi.mjs");
		return json(200, { items: listTemplates() }, "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$18 = createFileRoute("/api/unduh")({ server: { handlers: { GET: async ({ request }) => {
	try {
		const url = new URL(request.url);
		const token = url.searchParams.get("t") ?? "";
		const { bacaTautan } = await import("./baris.server-Cmq-p-5S.mjs");
		const { badanUnduh } = await import("./ekspor.server-B2hO5JJY.mjs");
		if (token) {
			const tautan = await bacaTautan(token);
			if (!tautan) throw new AppError(403, "FORBIDDEN", "Tautan unduh tidak berlaku.");
			return badanUnduh(tautan);
		}
		const user = await readSession(request);
		if (!user) throw new AppError(401, "UNAUTHENTICATED", "Silakan masuk dulu.");
		if (user.role !== "owner" && user.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const jenis = url.searchParams.get("jenis");
		const format = url.searchParams.get("format");
		if (jenis !== "pesanan" && jenis !== "klik" && jenis !== "galaksion") throw new AppError(400, "VALIDATION_ERROR", "Jenis unduhan tidak valid");
		if (format !== "csv" && format !== "xlsx") throw new AppError(400, "VALIDATION_ERROR", "Format tidak valid");
		return badanUnduh({
			jenis,
			format,
			dari: url.searchParams.get("dari") ?? "",
			sampai: url.searchParams.get("sampai") ?? "",
			akun: url.searchParams.get("akun") ?? void 0,
			koneksi: url.searchParams.get("koneksi") ?? void 0,
			zona: url.searchParams.get("zona") ?? void 0,
			status: url.searchParams.get("status") ?? void 0,
			tag: url.searchParams.get("tag") ?? void 0
		});
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$17 = createFileRoute("/api/akun/$id")({ server: { handlers: {
	PATCH: async ({ request, params }) => {
		try {
			const userId = await requireAdminId();
			assertSameOrigin(request);
			const body = await request.json();
			const { updateAccount } = await import("./service.server-BWmM5cEq.mjs");
			const item = await updateAccount(userId, params.id, body);
			return json(200, { item }, "data");
		} catch (err) {
			return fail(err);
		}
	},
	DELETE: async ({ request, params }) => {
		try {
			const userId = await requireAdminId();
			assertSameOrigin(request);
			const { deleteAccount } = await import("./service.server-BWmM5cEq.mjs");
			await deleteAccount(userId, params.id);
			return new Response(null, {
				status: 204,
				headers: {
					"cache-control": "no-store",
					"x-content-type-options": "nosniff"
				}
			});
		} catch (err) {
			return fail(err);
		}
	}
} } });
function assertCronSecret(request) {
	const secret = process.env.CRON_SECRET ?? "";
	if (!secret.trim()) throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
	const header = request.headers.get("authorization") ?? "";
	const given = header.startsWith("Bearer ") ? header.slice(7) : "";
	const a = createHash("sha256").update(given).digest();
	const b = createHash("sha256").update(secret).digest();
	if (!given || !timingSafeEqual(a, b)) throw new AppError(401, "UNAUTHENTICATED", "Tidak diizinkan.");
}
async function run$1(request) {
	assertCronSecret(request);
	const { dorongTarik } = await import("./service.server-BWmM5cEq.mjs");
	await dorongTarik(2e4).catch((err) => {
		const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
		console.error(`dorong tarik cron: ${message}`);
	});
	const { jalankanCekOtomatis } = await import("./cek-otomatis.server-CdnxwFu1.mjs");
	const { bersihkanDataLama } = await import("./retensi.server-Bg3AGSoS.mjs");
	await bersihkanDataLama().catch(() => void 0);
	return json(200, await jalankanCekOtomatis({ paksa: false }), "data");
}
var Route$16 = createFileRoute("/api/cron/cek-otomatis")({ server: { handlers: {
	GET: async ({ request }) => {
		try {
			return await run$1(request);
		} catch (err) {
			return fail(err);
		}
	},
	POST: async ({ request }) => {
		try {
			return await run$1(request);
		} catch (err) {
			return fail(err);
		}
	}
} } });
function cronGate(request) {
	const secret = process.env.CRON_SECRET ?? "";
	if (!secret.trim()) throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
	const header = request.headers.get("authorization") ?? "";
	const given = header.startsWith("Bearer ") ? header.slice(7) : "";
	const a = createHash("sha256").update(given).digest();
	const b = createHash("sha256").update(secret).digest();
	if (!given || !timingSafeEqual(a, b)) throw new AppError(401, "UNAUTHENTICATED", "Tidak diizinkan.");
}
async function run(request) {
	cronGate(request);
	const { bersihkanDataLama } = await import("./retensi.server-Bg3AGSoS.mjs");
	await bersihkanDataLama().catch(() => void 0);
	const { startHarian } = await import("./ads.server-DeTNm5PO.mjs");
	return json(200, await startHarian(request));
}
var Route$15 = createFileRoute("/api/cron/tarik-harian")({ server: { handlers: {
	GET: async ({ request }) => {
		try {
			return await run(request);
		} catch (err) {
			return fail(err);
		}
	},
	POST: async ({ request }) => {
		try {
			return await run(request);
		} catch (err) {
			return fail(err);
		}
	}
} } });
var Route$14 = createFileRoute("/api/folder/$id")({ server: { handlers: {
	PATCH: async ({ request, params }) => {
		try {
			const user = await requireUser();
			assertSameOrigin(request);
			const body = await request.json();
			const { updateFolder } = await import("./service.server-cdZw0Gyi.mjs");
			return json(200, { item: await updateFolder(user, request, params.id, body) }, "data");
		} catch (err) {
			return fail(err);
		}
	},
	DELETE: async ({ request, params }) => {
		try {
			const user = await requireUser();
			assertSameOrigin(request);
			const { deleteFolder } = await import("./service.server-cdZw0Gyi.mjs");
			return json(200, await deleteFolder(user, request, params.id), "data");
		} catch (err) {
			return fail(err);
		}
	}
} } });
var Route$13 = createFileRoute("/api/folder/urutan")({ server: { handlers: { PUT: async ({ request }) => {
	try {
		const user = await requireUser();
		assertCanWrite(user, request);
		const body = await request.json();
		const { urutkanFolder } = await import("./service.server-cdZw0Gyi.mjs");
		return json(200, await urutkanFolder(body.ids ?? []), "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$12 = createFileRoute("/api/galat/tandai-dilihat")({ server: { handlers: { POST: async ({ request }) => {
	try {
		const user = await requireUser();
		assertCanWrite(user, request);
		const body = await request.json().catch(() => ({}));
		if (user.role !== "owner" && user.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.");
		const { tandaiGalatSampai } = await import("./galat.server-DxBOYRPh.mjs");
		return json(200, await tandaiGalatSampai(body.sampai), "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$11 = createFileRoute("/api/izin/cabut-semua")({ server: { handlers: { POST: async ({ request }) => {
	try {
		const user = await requireUser();
		assertSameOrigin(request);
		const { cabutSemua } = await import("./ads.server-DeTNm5PO.mjs");
		return json(200, await cabutSemua(user, request), "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$10 = createFileRoute("/api/koneksi/$id")({ server: { handlers: {
	PATCH: async ({ request, params }) => {
		try {
			const user = await requireUser();
			assertSameOrigin(request);
			const body = await request.json();
			const { updateKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
			return json(200, { item: await updateKoneksi(user, request, params.id, body) }, "data");
		} catch (err) {
			return fail(err);
		}
	},
	DELETE: async ({ request, params }) => {
		try {
			const user = await requireUser();
			assertSameOrigin(request);
			const { deleteKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
			await deleteKoneksi(user, request, params.id);
			return new Response(null, {
				status: 204,
				headers: { "cache-control": "no-store" }
			});
		} catch (err) {
			return fail(err);
		}
	}
} } });
var Route$9 = createFileRoute("/api/pengaturan/cek-otomatis")({ server: { handlers: {
	GET: async ({ request }) => {
		try {
			const user = await requireUser();
			assertSameOrigin(request);
			assertWriter(user);
			const { bacaPengaturanCek } = await import("./riwayat.server-CoD5r-BD.mjs").then((n) => n.r).then((n) => n.r);
			return json(200, await bacaPengaturanCek(), "data");
		} catch (err) {
			return fail(err);
		}
	},
	POST: async ({ request }) => {
		try {
			const user = await requireUser();
			assertSameOrigin(request);
			assertWriter(user);
			const body = await request.json();
			const { simpanPengaturanCek } = await import("./riwayat.server-CoD5r-BD.mjs").then((n) => n.r).then((n) => n.r);
			return json(200, await simpanPengaturanCek(Boolean(body.aktif), Number(body.menit)), "data");
		} catch (err) {
			return fail(err);
		}
	}
} } });
var Route$8 = createFileRoute("/api/aksi/$id/setujui")({ server: { handlers: { POST: async ({ request, params }) => {
	try {
		const user = await requireUser();
		assertSameOrigin(request);
		const { setujuiAksi } = await import("./ads.server-DeTNm5PO.mjs");
		return json(200, await setujuiAksi(user, request, params.id), "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$7 = createFileRoute("/api/aksi/$id/tolak")({ server: { handlers: { POST: async ({ request, params }) => {
	try {
		const user = await requireUser();
		assertSameOrigin(request);
		const { tolakAksi } = await import("./ads.server-DeTNm5PO.mjs");
		return json(200, await tolakAksi(user, request, params.id), "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$6 = createFileRoute("/api/akun-shopee/$id/folder")({ server: { handlers: { PATCH: async ({ request, params }) => {
	try {
		const user = await requireUser();
		assertCanWrite(user, request);
		const body = await request.json();
		const { pindahAkunShopee } = await import("./service.server-cdZw0Gyi.mjs");
		const folder = body.folderId == null || body.folderId === "" ? null : String(body.folderId);
		return json(200, { item: await pindahAkunShopee(user, params.id, folder) }, "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$5 = createFileRoute("/api/akun/$id/cek-token")({ server: { handlers: { POST: async ({ request, params }) => {
	try {
		const userId = await requireAdminId();
		assertSameOrigin(request);
		const { checkToken } = await import("./service.server-BWmM5cEq.mjs");
		return json(200, await checkToken(userId, params.id), "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$4 = createFileRoute("/api/akun/$id/interval")({ server: { handlers: { POST: async ({ request, params }) => {
	try {
		const user = await requireUser();
		assertSameOrigin(request);
		assertWriter(user);
		const body = await request.json();
		const menit = body.menit == null ? null : Number(body.menit);
		const { setIntervalAkun } = await import("./service.server-BWmM5cEq.mjs");
		return json(200, await setIntervalAkun(user.id, params.id, menit), "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$3 = createFileRoute("/api/folder/$id/urutan-isi")({ server: { handlers: { PUT: async ({ request, params }) => {
	try {
		const user = await requireUser();
		assertCanWrite(user, request);
		const body = await request.json();
		const { urutkanIsiFolder } = await import("./service.server-cdZw0Gyi.mjs");
		return json(200, await urutkanIsiFolder(user, params.id, body.items ?? []), "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$2 = createFileRoute("/api/koneksi/$id/cek")({ server: { handlers: { POST: async ({ request, params }) => {
	try {
		const user = await requireUser();
		assertSameOrigin(request);
		assertWriter(user);
		const { checkKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
		return json(200, await checkKoneksi(user, params.id), "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route$1 = createFileRoute("/api/koneksi/$id/folder")({ server: { handlers: { PATCH: async ({ request, params }) => {
	try {
		const user = await requireUser();
		assertCanWrite(user, request);
		const body = await request.json();
		const { pindahKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
		const folder = body.folderId == null || body.folderId === "" ? null : String(body.folderId);
		const item = await pindahKoneksi(user, params.id, folder);
		return json(200, { item }, "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var Route = createFileRoute("/api/koneksi/$id/interval")({ server: { handlers: { POST: async ({ request, params }) => {
	try {
		const user = await requireUser();
		assertSameOrigin(request);
		assertWriter(user);
		const body = await request.json();
		const menit = body.menit == null ? null : Number(body.menit);
		const { setIntervalKoneksi } = await import("./service.server-cdZw0Gyi.mjs");
		return json(200, { item: await setIntervalKoneksi(user, params.id, menit) }, "data");
	} catch (err) {
		return fail(err);
	}
} } } });
var IndexRoute = Route$34.update({
	id: "/",
	path: "/",
	getParentRoute: () => Route$35
});
var LoginRoute = Route$33.update({
	id: "/login",
	path: "/login",
	getParentRoute: () => Route$35
});
var McpRoute = Route$32.update({
	id: "/mcp",
	path: "/mcp",
	getParentRoute: () => Route$35
});
var ApiAksiRoute = Route$31.update({
	id: "/api/aksi",
	path: "/api/aksi",
	getParentRoute: () => Route$35
});
var ApiAkunRoute = Route$30.update({
	id: "/api/akun",
	path: "/api/akun",
	getParentRoute: () => Route$35
});
var ApiCekSemuaRoute = Route$29.update({
	id: "/api/cek-semua",
	path: "/api/cek-semua",
	getParentRoute: () => Route$35
});
var ApiDaftarRoute = Route$28.update({
	id: "/api/daftar",
	path: "/api/daftar",
	getParentRoute: () => Route$35
});
var ApiEksporRoute = Route$27.update({
	id: "/api/ekspor",
	path: "/api/ekspor",
	getParentRoute: () => Route$35
});
var ApiFolderRoute = Route$26.update({
	id: "/api/folder",
	path: "/api/folder",
	getParentRoute: () => Route$35
});
var ApiGalatRoute = Route$25.update({
	id: "/api/galat",
	path: "/api/galat",
	getParentRoute: () => Route$35
});
var ApiKoneksiRoute = Route$24.update({
	id: "/api/koneksi",
	path: "/api/koneksi",
	getParentRoute: () => Route$35
});
var ApiLogPanggilanRoute = Route$23.update({
	id: "/api/log-panggilan",
	path: "/api/log-panggilan",
	getParentRoute: () => Route$35
});
var ApiLoginRoute = Route$22.update({
	id: "/api/login",
	path: "/api/login",
	getParentRoute: () => Route$35
});
var ApiLogoutRoute = Route$21.update({
	id: "/api/logout",
	path: "/api/logout",
	getParentRoute: () => Route$35
});
var ApiSessionRoute = Route$20.update({
	id: "/api/session",
	path: "/api/session",
	getParentRoute: () => Route$35
});
var ApiTemplateKoneksiRoute = Route$19.update({
	id: "/api/template-koneksi",
	path: "/api/template-koneksi",
	getParentRoute: () => Route$35
});
var ApiUnduhRoute = Route$18.update({
	id: "/api/unduh",
	path: "/api/unduh",
	getParentRoute: () => Route$35
});
var ApiAkunIdRoute = Route$17.update({
	id: "/$id",
	path: "/$id",
	getParentRoute: () => ApiAkunRoute
});
var ApiCronCekOtomatisRoute = Route$16.update({
	id: "/api/cron/cek-otomatis",
	path: "/api/cron/cek-otomatis",
	getParentRoute: () => Route$35
});
var ApiCronTarikHarianRoute = Route$15.update({
	id: "/api/cron/tarik-harian",
	path: "/api/cron/tarik-harian",
	getParentRoute: () => Route$35
});
var ApiFolderIdRoute = Route$14.update({
	id: "/$id",
	path: "/$id",
	getParentRoute: () => ApiFolderRoute
});
var ApiFolderUrutanRoute = Route$13.update({
	id: "/urutan",
	path: "/urutan",
	getParentRoute: () => ApiFolderRoute
});
var ApiGalatTandaiDilihatRoute = Route$12.update({
	id: "/tandai-dilihat",
	path: "/tandai-dilihat",
	getParentRoute: () => ApiGalatRoute
});
var ApiIzinCabutSemuaRoute = Route$11.update({
	id: "/api/izin/cabut-semua",
	path: "/api/izin/cabut-semua",
	getParentRoute: () => Route$35
});
var ApiKoneksiIdRoute = Route$10.update({
	id: "/$id",
	path: "/$id",
	getParentRoute: () => ApiKoneksiRoute
});
var ApiPengaturanCekOtomatisRoute = Route$9.update({
	id: "/api/pengaturan/cek-otomatis",
	path: "/api/pengaturan/cek-otomatis",
	getParentRoute: () => Route$35
});
var ApiAksiIdSetujuiRoute = Route$8.update({
	id: "/$id/setujui",
	path: "/$id/setujui",
	getParentRoute: () => ApiAksiRoute
});
var ApiAksiIdTolakRoute = Route$7.update({
	id: "/$id/tolak",
	path: "/$id/tolak",
	getParentRoute: () => ApiAksiRoute
});
var ApiAkunShopeeIdFolderRoute = Route$6.update({
	id: "/api/akun-shopee/$id/folder",
	path: "/api/akun-shopee/$id/folder",
	getParentRoute: () => Route$35
});
var ApiAkunIdCekTokenRoute = Route$5.update({
	id: "/cek-token",
	path: "/cek-token",
	getParentRoute: () => ApiAkunIdRoute
});
var ApiAkunIdIntervalRoute = Route$4.update({
	id: "/interval",
	path: "/interval",
	getParentRoute: () => ApiAkunIdRoute
});
var ApiFolderIdUrutanIsiRoute = Route$3.update({
	id: "/urutan-isi",
	path: "/urutan-isi",
	getParentRoute: () => ApiFolderIdRoute
});
var ApiKoneksiIdCekRoute = Route$2.update({
	id: "/cek",
	path: "/cek",
	getParentRoute: () => ApiKoneksiIdRoute
});
var ApiKoneksiIdFolderRoute = Route$1.update({
	id: "/folder",
	path: "/folder",
	getParentRoute: () => ApiKoneksiIdRoute
});
var ApiKoneksiIdIntervalRoute = Route.update({
	id: "/interval",
	path: "/interval",
	getParentRoute: () => ApiKoneksiIdRoute
});
var ApiAksiRouteChildren = {
	ApiAksiIdSetujuiRoute,
	ApiAksiIdTolakRoute
};
var ApiAksiRouteWithChildren = ApiAksiRoute._addFileChildren(ApiAksiRouteChildren);
var ApiAkunIdRouteChildren = {
	ApiAkunIdCekTokenRoute,
	ApiAkunIdIntervalRoute
};
var ApiAkunRouteChildren = { ApiAkunIdRoute: ApiAkunIdRoute._addFileChildren(ApiAkunIdRouteChildren) };
var ApiAkunRouteWithChildren = ApiAkunRoute._addFileChildren(ApiAkunRouteChildren);
var ApiFolderIdRouteChildren = { ApiFolderIdUrutanIsiRoute };
var ApiFolderRouteChildren = {
	ApiFolderIdRoute: ApiFolderIdRoute._addFileChildren(ApiFolderIdRouteChildren),
	ApiFolderUrutanRoute
};
var ApiFolderRouteWithChildren = ApiFolderRoute._addFileChildren(ApiFolderRouteChildren);
var ApiGalatRouteChildren = { ApiGalatTandaiDilihatRoute };
var ApiGalatRouteWithChildren = ApiGalatRoute._addFileChildren(ApiGalatRouteChildren);
var ApiKoneksiIdRouteChildren = {
	ApiKoneksiIdCekRoute,
	ApiKoneksiIdFolderRoute,
	ApiKoneksiIdIntervalRoute
};
var ApiKoneksiRouteChildren = { ApiKoneksiIdRoute: ApiKoneksiIdRoute._addFileChildren(ApiKoneksiIdRouteChildren) };
var rootRouteChildren = {
	IndexRoute,
	LoginRoute,
	McpRoute,
	ApiAksiRoute: ApiAksiRouteWithChildren,
	ApiAkunRoute: ApiAkunRouteWithChildren,
	ApiCekSemuaRoute,
	ApiDaftarRoute,
	ApiEksporRoute,
	ApiFolderRoute: ApiFolderRouteWithChildren,
	ApiGalatRoute: ApiGalatRouteWithChildren,
	ApiKoneksiRoute: ApiKoneksiRoute._addFileChildren(ApiKoneksiRouteChildren),
	ApiLogPanggilanRoute,
	ApiLoginRoute,
	ApiLogoutRoute,
	ApiSessionRoute,
	ApiTemplateKoneksiRoute,
	ApiUnduhRoute,
	ApiCronCekOtomatisRoute,
	ApiCronTarikHarianRoute,
	ApiIzinCabutSemuaRoute,
	ApiPengaturanCekOtomatisRoute,
	ApiAkunShopeeIdFolderRoute
};
var routeTree = Route$35._addFileChildren(rootRouteChildren)._addFileTypes();
var router_exports = /* @__PURE__ */ __exportAll({ getRouter: () => getRouter });
function getRouter() {
	return createRouter({
		routeTree,
		rewrite: previewPathRewrite(),
		defaultErrorComponent: AppErrorComponent
	});
}
//#endregion
export { modalSinkronSimpan as A, iklanTarikStatus as C, kunciMcpBaca as D, jadwalTarikSimpan as E, tarikBatal as M, tarikSemua as N, kunciMcpBaru as O, tarikSemuaStatus as P, iklanTarik as S, jadwalTarikBaca as T, iklanBatal as _, afiliasiTarik as a, iklanSaldo as b, akunDelete as c, barisLihat as d, bersihkanRetensi as f, hapusDataTanggal as g, dataRingkas as h, afiliasiRingkas as i, tampilkanShopee as j, modalSinkronBaca as k, akunList as l, cekIsiBerkas as m, Route$33 as n, akunCek as o, buatAdmin as p, Route$34 as r, akunCreate as s, router_exports as t, akunUpdate as u, iklanKampanye as v, iklanUlang as w, iklanSinkron as x, iklanRingkas as y };
