import { o as __toESM } from "../_runtime.mjs";
import { J as require_react, n as require_react_dom, x as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { i as pecahWib, n as formatWibPenuh } from "./durasi-DLSYsWD1.mjs";
import { _ as ChartColumn, a as Search, c as Link2, d as Download, f as Database, g as ChevronDown, h as ChevronLeft, i as Settings, l as KeyRound, m as ChevronRight, n as TriangleAlert, o as ScrollText, p as CircleAlert, r as ShoppingBag, s as Plus, t as Wifi, u as EllipsisVertical, v as Activity } from "../_libs/lucide-react.mjs";
import { A as modalSinkronSimpan, C as iklanTarikStatus, D as kunciMcpBaca, E as jadwalTarikSimpan, M as tarikBatal, N as tarikSemua, O as kunciMcpBaru, P as tarikSemuaStatus, S as iklanTarik, T as jadwalTarikBaca, _ as iklanBatal, a as afiliasiTarik, b as iklanSaldo, c as akunDelete, d as barisLihat, f as bersihkanRetensi, g as hapusDataTanggal, h as dataRingkas, i as afiliasiRingkas, j as tampilkanShopee, k as modalSinkronBaca, l as akunList, m as cekIsiBerkas, o as akunCek, p as buatAdmin, s as akunCreate, u as akunUpdate, v as iklanKampanye, w as iklanUlang, x as iklanSinkron, y as iklanRingkas } from "./router-DXXTnm_H.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/center-page-B32ofHn4.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var import_react_dom = require_react_dom();
function when$1(value) {
	return formatWibPenuh(value);
}
function AngkaChip({ nilai, aktif }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: `nums inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[11px] font-semibold leading-none ${aktif ? "bg-bg text-ink" : "bg-line text-ink"}`,
		children: nilai
	});
}
var BULAN = [
	"Januari",
	"Februari",
	"Maret",
	"April",
	"Mei",
	"Juni",
	"Juli",
	"Agustus",
	"September",
	"Oktober",
	"November",
	"Desember"
];
var BULAN_PENDEK = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"Mei",
	"Jun",
	"Jul",
	"Agu",
	"Sep",
	"Okt",
	"Nov",
	"Des"
];
function parseIso(iso) {
	const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
	if (!cocok) return null;
	return {
		y: Number(cocok[1]),
		m: Number(cocok[2]),
		d: Number(cocok[3])
	};
}
function isoDari(y, m, d) {
	return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
function geserIso(iso, hari) {
	const p = parseIso(iso);
	if (!p) return iso;
	const dt = new Date(Date.UTC(p.y, p.m - 1, p.d));
	dt.setUTCDate(dt.getUTCDate() + hari);
	return dt.toISOString().slice(0, 10);
}
function labelPendek(iso) {
	const p = parseIso(iso);
	if (!p) return "Pilih";
	return `${p.d} ${BULAN_PENDEK[p.m - 1]}`;
}
function dalamBatas(iso, min, max) {
	if (min && iso < min) return false;
	if (max && iso > max) return false;
	return true;
}
function PilihTanggal({ label, value, onChange, min, max, senyap = false, rapat = false, diAlur = false }) {
	const [buka, setBuka] = (0, import_react.useState)(false);
	const akar = (0, import_react.useRef)(null);
	const awal = parseIso(value);
	const [lihat, setLihat] = (0, import_react.useState)(() => awal ? {
		y: awal.y,
		m: awal.m
	} : {
		y: 2026,
		m: 11
	});
	(0, import_react.useEffect)(() => {
		if (!buka) return;
		const p = parseIso(value);
		if (p) setLihat({
			y: p.y,
			m: p.m
		});
		function tutup(event) {
			if (!akar.current?.contains(event.target)) setBuka(false);
		}
		function kunci(event) {
			if (event.key === "Escape") setBuka(false);
		}
		document.addEventListener("pointerdown", tutup);
		document.addEventListener("keydown", kunci);
		return () => {
			document.removeEventListener("pointerdown", tutup);
			document.removeEventListener("keydown", kunci);
		};
	}, [buka, value]);
	function pilih(iso) {
		if (!dalamBatas(iso, min, max)) return;
		onChange(iso);
		setBuka(false);
	}
	function geser(hari) {
		if (!value) return;
		const next = geserIso(value, hari);
		if (dalamBatas(next, min, max)) onChange(next);
	}
	function geserBulan(delta) {
		setLihat((now) => {
			const dt = new Date(Date.UTC(now.y, now.m - 1 + delta, 1));
			return {
				y: dt.getUTCFullYear(),
				m: dt.getUTCMonth() + 1
			};
		});
	}
	const offset = (new Date(Date.UTC(lihat.y, lihat.m - 1, 1)).getUTCDay() + 6) % 7;
	const jumlah = new Date(Date.UTC(lihat.y, lihat.m, 0)).getUTCDate();
	const sel = [...Array(offset).fill(null), ...Array.from({ length: jumlah }, (_, i) => i + 1)];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: akar,
		className: "relative min-w-0",
		children: [
			senyap ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex h-8 items-center",
				children: [
					senyap ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `${rapat ? "w-12" : "w-11"} shrink-0 text-[12px] text-muted`,
						children: label
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": `${label}, hari sebelumnya`,
						className: `grid shrink-0 place-items-center rounded-lg text-ink ${rapat ? "size-7" : "size-8"}`,
						onClick: () => geser(-1),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, {
							size: 16,
							"aria-hidden": true
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-expanded": buka,
						"aria-label": `${label} ${labelPendek(value)}, buka kalender`,
						className: `${rapat ? "w-[3.25rem] shrink-0" : "min-w-0 flex-1"} truncate px-0.5 text-center text-sm font-medium`,
						onClick: () => setBuka((nyala) => !nyala),
						children: labelPendek(value)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": `${label}, hari berikutnya`,
						className: `grid shrink-0 place-items-center rounded-lg text-ink ${rapat ? "size-7" : "size-8"}`,
						onClick: () => geser(1),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
							size: 16,
							"aria-hidden": true
						})
					})
				]
			}),
			buka ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `${diAlur ? "relative mt-1 w-full" : "absolute left-0 z-40 mt-1 w-64"} rounded-xl border border-line bg-surface p-2`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Bulan sebelumnya",
								className: "grid size-8 place-items-center rounded-lg",
								onClick: () => geserBulan(-1),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, {
									size: 16,
									"aria-hidden": true
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "flex-1 text-center text-sm font-medium",
								children: [
									BULAN[lihat.m - 1],
									" ",
									lihat.y
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Bulan berikutnya",
								className: "grid size-8 place-items-center rounded-lg",
								onClick: () => geserBulan(1),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
									size: 16,
									"aria-hidden": true
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-1 grid grid-cols-7 text-center text-[11px] text-muted",
						children: [
							"Sn",
							"Sl",
							"Rb",
							"Km",
							"Jm",
							"Sb",
							"Mg"
						].map((hari) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "py-1",
							children: hari
						}, hari))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-7",
						children: sel.map((hari, index) => {
							if (!hari) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}, `kosong-${index}`);
							const iso = isoDari(lihat.y, lihat.m, hari);
							const aktif = iso === value;
							const mati = !dalamBatas(iso, min, max);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: mati,
								className: `grid h-8 place-items-center rounded-lg text-sm ${aktif ? "bg-accent text-accent-ink" : ""} disabled:opacity-30`,
								onClick: () => pilih(iso),
								children: hari
							}, iso);
						})
					})
				]
			}) : null
		]
	});
}
function teksPenuh(iso) {
	const p = parseIso(iso);
	if (!p) return "—";
	return `${String(p.d).padStart(2, "0")}-${String(p.m).padStart(2, "0")}-${p.y}`;
}
var WARNA_AWAL = {
	pengiklan: "#7A4B2A",
	affiliate: "#2F6B4F",
	shopee: "#5E3920"
};
var WARNA_KEY = "warna-grup-v1";
function bacaWarna() {
	try {
		const raw = JSON.parse(localStorage.getItem(WARNA_KEY) || "");
		return {
			...WARNA_AWAL,
			...raw
		};
	} catch {
		return WARNA_AWAL;
	}
}
function simpanWarna(next) {
	try {
		localStorage.setItem(WARNA_KEY, JSON.stringify(next));
	} catch {}
}
function RentangTanggal({ dari, sampai, onChange }) {
	const [buka, setBuka] = (0, import_react.useState)(false);
	const [sempit, setSempit] = (0, import_react.useState)(false);
	const akar = (0, import_react.useRef)(null);
	const lembar = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const mq = window.matchMedia("(max-width: 959px)");
		const sync = () => setSempit(mq.matches);
		sync();
		mq.addEventListener("change", sync);
		return () => mq.removeEventListener("change", sync);
	}, []);
	(0, import_react.useEffect)(() => {
		if (!buka) return;
		function tutup(event) {
			const target = event.target;
			if (akar.current?.contains(target) || lembar.current?.contains(target)) return;
			setBuka(false);
		}
		document.addEventListener("pointerdown", tutup);
		return () => document.removeEventListener("pointerdown", tutup);
	}, [buka]);
	(0, import_react.useEffect)(() => {
		if (!buka || !sempit) return;
		const prev = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = prev;
		};
	}, [buka, sempit]);
	const bidang = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PilihTanggal, {
		label: "Dari",
		value: dari,
		max: sampai || void 0,
		diAlur: sempit,
		onChange: (next) => onChange(next, sampai && next > sampai ? next : sampai)
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PilihTanggal, {
		label: "Sampai",
		value: sampai,
		min: dari || void 0,
		diAlur: sempit,
		onChange: (next) => onChange(dari, next)
	})] });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: akar,
		className: "relative",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				className: "flex h-8 w-full min-w-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-line bg-white px-2 text-[13px] font-semibold text-ink",
				onClick: () => setBuka((nyala) => !nyala),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: teksPenuh(dari)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "shrink-0 font-normal text-muted",
						children: "~"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: teksPenuh(sampai)
					})
				]
			}),
			buka && sempit && typeof document !== "undefined" ? (0, import_react_dom.createPortal)(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-[80] flex items-end bg-[#21170f]/45",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					ref: lembar,
					className: "max-h-[85dvh] w-full overflow-y-auto rounded-t-2xl border border-line bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto mb-2 h-1 w-10 rounded-full bg-line" }), bidang]
				})
			}), document.body) : null,
			buka && !sempit ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute left-0 z-40 mt-2 w-64 rounded-xl border border-line bg-surface p-2",
				children: bidang
			}) : null
		]
	});
}
var NAMA_AWAL = {
	pengiklan: "Tarik pengiklan",
	affiliate: "Tarik affiliate",
	shopee: "Tarik Shopee"
};
var NAMA_KEY = "nama-grup-v1";
function bacaNama() {
	try {
		const raw = JSON.parse(localStorage.getItem(NAMA_KEY) || "");
		return {
			pengiklan: typeof raw.pengiklan === "string" && raw.pengiklan.trim() ? raw.pengiklan.trim().slice(0, 40) : NAMA_AWAL.pengiklan,
			affiliate: typeof raw.affiliate === "string" && raw.affiliate.trim() ? raw.affiliate.trim().slice(0, 40) : NAMA_AWAL.affiliate,
			shopee: typeof raw.shopee === "string" && raw.shopee.trim() ? raw.shopee.trim().slice(0, 40) : NAMA_AWAL.shopee
		};
	} catch {
		return NAMA_AWAL;
	}
}
function simpanNamaGrup(next) {
	try {
		localStorage.setItem(NAMA_KEY, JSON.stringify(next));
	} catch {}
}
function MenuGrup({ nama, warna, onNama, onWarna }) {
	const [buka, setBuka] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(nama);
	const akar = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		setDraft(nama);
	}, [nama]);
	(0, import_react.useEffect)(() => {
		if (!buka) return;
		function tutup(event) {
			if (!akar.current?.contains(event.target)) setBuka(false);
		}
		document.addEventListener("pointerdown", tutup);
		return () => document.removeEventListener("pointerdown", tutup);
	}, [buka]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: akar,
		className: "relative",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			"aria-label": "Menu grup",
			"aria-expanded": buka,
			className: "grid size-7 place-items-center rounded-lg text-ink",
			onClick: () => setBuka((nyala) => !nyala),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EllipsisVertical, {
				size: 14,
				"aria-hidden": true
			})
		}), buka ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "absolute right-0 z-40 mt-1 w-56 rounded-xl border border-line bg-surface p-2 shadow-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block text-[12px] text-muted",
					children: ["Nama", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: draft,
						maxLength: 40,
						onChange: (event) => setDraft(event.target.value),
						className: "field field-padat mt-1 w-full"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "padat mt-2 w-full border border-line bg-white",
					onClick: () => {
						const next = draft.trim();
						if (next) onNama(next);
						setBuka(false);
					},
					children: "Simpan nama"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "mt-2 flex items-center justify-between text-sm",
					children: ["Warna", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "color",
						"aria-label": "Warna grup",
						value: warna,
						onChange: (event) => onWarna(event.target.value),
						className: "size-7 cursor-pointer rounded-full border border-line bg-transparent p-0"
					})]
				})
			]
		}) : null]
	});
}
async function simpanBerkas(url, nama) {
	const tujuan = new URL(url, window.location.origin);
	const response = await fetch(`${tujuan.pathname}${tujuan.search}`, { credentials: "same-origin" });
	if (!response.ok) throw new Error("Unduhan gagal");
	const blob = await response.blob();
	const file = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = file;
	link.download = nama;
	document.body.appendChild(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(file), 6e4);
}
function uang(value, kode) {
	if (value == null || Number.isNaN(Number(value))) return {
		text: "—",
		neg: false
	};
	const n = Number(value);
	const neg = n < 0;
	const body = angkaId(Math.abs(n), 2);
	const unit = !kode || kode === "IDR" ? "Rp " : `${kode} `;
	return {
		text: `${neg ? "−" : ""}${unit}${body}`,
		neg
	};
}
function gangguanPenyedia(kode) {
	return kode === "SOURCE_UNAVAILABLE" || /^SOURCE_HTTP_5\d\d$/.test(kode ?? "");
}
function badge$1(status, kode) {
	if (gangguanPenyedia(kode)) return {
		text: "Gangguan",
		className: "bg-warn-bg text-warn"
	};
	if (kode === "SOURCE_AUTH_FAILED") return {
		text: "Kunci ditolak",
		className: "bg-bad-bg text-bad"
	};
	if (status === "valid") return {
		text: "Aktif",
		className: "bg-ok-bg text-ok"
	};
	if (status === "kedaluwarsa" || status === "invalid") return {
		text: "Perlu kunci baru",
		className: "bg-bad-bg text-bad"
	};
	if (status === "error") return {
		text: "Error",
		className: "bg-bad-bg text-bad"
	};
	return {
		text: "Belum dicek",
		className: "bg-wait-bg text-wait"
	};
}
var INTERVAL_LABEL = [
	[15, "15 menit"],
	[30, "30 menit"],
	[60, "1 jam"],
	[120, "2 jam"],
	[360, "6 jam"],
	[720, "12 jam"],
	[1440, "24 jam"]
];
function kemarinWib() {
	const p = pecahWib(/* @__PURE__ */ new Date());
	if (!p) return "";
	const date = new Date(Date.UTC(Number(p.yy), Number(p.mm) - 1, Number(p.dd)));
	date.setUTCDate(date.getUTCDate() - 1);
	return date.toISOString().slice(0, 10);
}
function gagalPanggil(result) {
	if (result.ok) return null;
	return result.error?.message || "Gagal";
}
function golongan(status, kode) {
	if (gangguanPenyedia(kode)) return "semua";
	if (status === "valid") return "valid";
	if (status === "kedaluwarsa" || status === "invalid") return "perlu";
	if (status === "error") return "galat";
	return "belum";
}
function gabungHasilIklan(sekarang, baru, ulang, status, kunci) {
	const simpanKampanye = (item) => {
		const lama = sekarang.find((row) => kunci(row) === kunci(item));
		if (lama?.kampanye?.length && !item.kampanye?.length) return {
			...item,
			kampanye: lama.kampanye
		};
		return item;
	};
	if (!ulang) return baru.map(simpanKampanye);
	const peta = new Map(sekarang.map((row) => [kunci(row), row]));
	for (const item of baru) peta.set(kunci(item), simpanKampanye(item));
	if ((status === "antri" || status === "jalan") && !baru.some((item) => kunci(item) === ulang)) {
		const lama = peta.get(ulang);
		if (lama) peta.set(ulang, {
			...lama,
			status: "jalan",
			errorCode: void 0
		});
	}
	return [...peta.values()];
}
function labelProgres(status) {
	if (status === "antri") return "Antre";
	if (status === "jalan") return "Menarik";
	if (status === "sukses" || status === "selesai") return "Sukses";
	if (status === "gagal") return "Gagal";
	if (status === "dilewati") return "Dilewati";
	if (status === "sebagian") return "Sebagian";
	return status;
}
function durasiTeks(ms) {
	const detik = Math.max(0, Math.floor(ms / 1e3));
	const menit = Math.floor(detik / 60);
	const jam = Math.floor(menit / 60);
	if (jam > 0) return `${jam} jam ${menit % 60} mnt`;
	if (menit > 0) return `${menit} mnt ${detik % 60} dtk`;
	return `${detik} dtk`;
}
function angkaId(value, pecahan = 0) {
	const neg = value < 0;
	const abs = Math.abs(value);
	const [whole, frac = ""] = (pecahan > 0 ? abs.toFixed(pecahan) : String(Math.round(abs))).split(".");
	const body = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
	const trimmed = frac.replace(/0+$/, "");
	const text = trimmed ? `${body},${trimmed}` : body;
	return neg ? `-${text}` : text;
}
var PILIH_AKUN = "sidiq.tarik.akun";
var PILIH_LAPORAN = "sidiq.tarik.laporan";
var CHIP_AKUN = "sidiq.akun.chip";
function bacaPilihan(key, fallback) {
	if (typeof localStorage === "undefined") return fallback;
	try {
		const raw = localStorage.getItem(key);
		const parsed = raw ? JSON.parse(raw) : null;
		return Array.isArray(parsed) ? parsed.map((item) => String(item)) : fallback;
	} catch {
		return fallback;
	}
}
function bacaChip() {
	if (typeof localStorage === "undefined") return [];
	try {
		const raw = localStorage.getItem(CHIP_AKUN);
		const parsed = raw ? JSON.parse(raw) : [];
		if (!Array.isArray(parsed)) return [];
		return parsed.flatMap((item) => {
			if (!item || typeof item !== "object") return [];
			const row = item;
			if (typeof row.id !== "string" || typeof row.label !== "string") return [];
			return [{
				id: row.id,
				label: row.label,
				tokenStatus: typeof row.tokenStatus === "string" ? row.tokenStatus : "belum_dicek"
			}];
		});
	} catch {
		return [];
	}
}
var SUMBER_IKLAN = [
	{
		id: "clickadu",
		label: "Clickadu"
	},
	{
		id: "propellerads",
		label: "Propeller"
	},
	{
		id: "adsterra",
		label: "Adsterra"
	},
	{
		id: "hilltopads",
		label: "Hilltop"
	},
	{
		id: "galaksion",
		label: "Galaksion"
	}
];
function TarikIklanBar({ onSiap, onBaca, onTampilkan, tanggal, nama = NAMA_AWAL.pengiklan, onNama, warna = WARNA_AWAL.pengiklan, onWarna } = {}) {
	const [sumber, setSumber] = (0, import_react.useState)(SUMBER_IKLAN.map((item) => item.id));
	const [bukaSumber, setBukaSumber] = (0, import_react.useState)(false);
	const [dari, setDari] = (0, import_react.useState)("");
	const [sampai, setSampai] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	const [jobId, setJobId] = (0, import_react.useState)(null);
	const [status, setStatus] = (0, import_react.useState)("");
	const [total, setTotal] = (0, import_react.useState)(0);
	const [hasil, setHasil] = (0, import_react.useState)([]);
	const [kartu, setKartu] = (0, import_react.useState)([]);
	const [saringKampanye, setSaringKampanye] = (0, import_react.useState)({});
	const [unduhSibuk, setUnduhSibuk] = (0, import_react.useState)("");
	const [lama, setLama] = (0, import_react.useState)(0);
	const [waktuAkhir, setWaktuAkhir] = (0, import_react.useState)(null);
	const sampel = (0, import_react.useRef)({
		ms: 0,
		pada: 0
	});
	const ulangNama = (0, import_react.useRef)("");
	const mintaKampanye = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	(0, import_react.useEffect)(() => {
		if (!tanggal?.dari) return;
		setDari(tanggal.dari);
		setSampai(tanggal.sampai);
	}, [tanggal?.dari, tanggal?.sampai]);
	(0, import_react.useEffect)(() => {
		if (!jobId || status && status !== "antri" && status !== "jalan") return;
		const timer = setInterval(() => {
			iklanTarikStatus({ data: jobId }).then((result) => {
				if (!result.ok) {
					setError(result.error.message);
					return;
				}
				setStatus(result.status);
				setHasil((now) => gabungHasilIklan(now, result.hasil ?? [], ulangNama.current, result.status, (row) => row.koneksi));
				if (Array.isArray(result.akun)) setKartu((now) => gabungHasilIklan(now, result.akun ?? [], ulangNama.current, result.status, (row) => row.nama));
				if (result.status !== "antri" && result.status !== "jalan") ulangNama.current = "";
				if (!ulangNama.current) setTotal(result.total ?? 0);
				if (typeof result.waktuMs === "number") {
					sampel.current = {
						ms: result.waktuMs,
						pada: Date.now()
					};
					setLama(result.waktuMs);
					if (result.status !== "antri" && result.status !== "jalan") setWaktuAkhir(result.waktuMs);
				}
			});
		}, 3e3);
		return () => clearInterval(timer);
	}, [jobId, status]);
	(0, import_react.useEffect)(() => {
		if (status !== "antri" && status !== "jalan") return;
		const tick = () => {
			if (!sampel.current.pada) return;
			setLama(sampel.current.ms + Math.max(0, Date.now() - sampel.current.pada));
		};
		tick();
		const timer = setInterval(tick, 1e3);
		return () => clearInterval(timer);
	}, [status, jobId]);
	(0, import_react.useEffect)(() => {
		if (!dari || !sampai) return;
		const kosong = kartu.filter((row) => {
			const daftar = row.kampanye ?? [];
			const belumNama = !daftar.length || daftar.every((item) => !item.nama || item.nama === item.id);
			return row.status !== "jalan" && row.status !== "antri" && belumNama && !mintaKampanye.current.has(row.nama);
		});
		if (!kosong.length) return;
		for (const row of kosong) mintaKampanye.current.add(row.nama);
		iklanKampanye({ data: {
			nama: kosong.map((row) => row.nama),
			dari,
			sampai
		} }).then((result) => {
			if (!result.ok) return;
			setKartu((now) => now.map((row) => {
				const tambahan = result.akun.find((item) => item.nama === row.nama);
				if (!tambahan?.kampanye.length) return row;
				return {
					...row,
					kampanye: tambahan.kampanye
				};
			}));
		});
	}, [
		kartu,
		dari,
		sampai
	]);
	async function mulai() {
		if (busy || !sumber.length || !dari || !sampai || dari > sampai) return null;
		setBusy(true);
		setError("");
		ulangNama.current = "";
		sampel.current = {
			ms: 0,
			pada: Date.now()
		};
		setLama(0);
		setWaktuAkhir(null);
		setHasil([]);
		setKartu([]);
		setTotal(0);
		setStatus("antri");
		const result = await iklanTarik({ data: {
			sumber: sumber.length === SUMBER_IKLAN.length ? "semua" : sumber,
			dari,
			sampai
		} });
		setBusy(false);
		if (!result.ok) {
			setError(result.error.message);
			return null;
		}
		setJobId(result.jobId);
		setStatus("antri");
		setHasil([]);
		setTotal(0);
		return result.jobId;
	}
	const sedang = status === "antri" || status === "jalan";
	const daftarKartu = kartu.length ? kartu : hasil.map((row) => ({
		nama: row.koneksi,
		status: row.status,
		tayangan: row.tayangan,
		biaya: row.biaya,
		errorCode: row.errorCode,
		kampanye: []
	}));
	const selesaiBaris = daftarKartu.filter((row) => row.status !== "jalan" && row.status !== "antri").length;
	const persen = daftarKartu.length ? Math.min(100, Math.round(selesaiBaris / daftarKartu.length * 100)) : sedang ? 0 : 100;
	const kerjaRef = (0, import_react.useRef)(async () => {});
	const jobRef = (0, import_react.useRef)(jobId);
	jobRef.current = jobId;
	kerjaRef.current = async () => {
		const tunggu = async (id) => {
			for (let i = 0; i < 80; i += 1) {
				const view = await iklanTarikStatus({ data: id });
				if (!view.ok) return;
				setStatus(view.status);
				setHasil((now) => gabungHasilIklan(now, view.hasil ?? [], ulangNama.current, view.status, (row) => row.koneksi));
				if (Array.isArray(view.akun)) setKartu((now) => gabungHasilIklan(now, view.akun ?? [], ulangNama.current, view.status, (row) => row.nama));
				if (view.status !== "antri" && view.status !== "jalan") ulangNama.current = "";
				if (!ulangNama.current) setTotal(view.total ?? 0);
				if (view.status !== "antri" && view.status !== "jalan") return;
				await new Promise((resolve) => setTimeout(resolve, 2500));
			}
		};
		if (status === "antri" || status === "jalan") {
			if (jobRef.current) await tunggu(jobRef.current);
			return;
		}
		if (!sumber.length || !dari || !sampai || dari > sampai) return;
		const id = await mulai();
		if (id) await tunggu(id);
	};
	(0, import_react.useEffect)(() => {
		onSiap?.(() => kerjaRef.current());
	}, [onSiap]);
	const bacaIklan = (0, import_react.useRef)(() => sumber);
	bacaIklan.current = () => sumber;
	(0, import_react.useEffect)(() => {
		onBaca?.(() => bacaIklan.current());
	}, [onBaca]);
	async function unduhExcelIklan(akun) {
		if (!dari || !sampai || dari > sampai || unduhSibuk) return;
		setUnduhSibuk(akun || "semua");
		setError("");
		try {
			const result = await api("/api/ekspor", {
				method: "POST",
				body: JSON.stringify({
					jenis: "iklan",
					format: "xlsx",
					dari,
					sampai,
					koneksi: sumber.join(","),
					akun: akun || void 0
				})
			});
			const body = result.body;
			if (!result.ok || !body?.url) {
				setError(body?.error?.message ?? "Unduhan gagal");
				return;
			}
			const aman = (akun ?? "semua").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").slice(0, 40);
			await simpanBerkas(body.url, `pengiklan-${aman}.xlsx`);
		} catch {
			setError("Unduhan gagal");
		} finally {
			setUnduhSibuk("");
		}
	}
	async function batalIklan() {
		if (!jobId) return;
		const result = await iklanBatal({ data: jobId });
		if (!result.ok) {
			setError(result.error.message);
			return;
		}
		setStatus("gagal");
	}
	async function ulangSatu(nama) {
		if (sedang || busy || !dari || !sampai || dari > sampai) return;
		ulangNama.current = nama;
		setHasil((now) => now.map((row) => row.koneksi === nama ? {
			...row,
			status: "jalan",
			errorCode: void 0
		} : row));
		setKartu((now) => now.map((row) => row.nama === nama ? {
			...row,
			status: "jalan",
			errorCode: void 0
		} : row));
		setStatus("antri");
		setError("");
		const result = await iklanUlang({ data: {
			nama,
			dari,
			sampai
		} });
		if (!result.ok) {
			ulangNama.current = "";
			setStatus("");
			setError(result.error.message);
			return;
		}
		setJobId(result.jobId);
		setStatus("jalan");
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "row-card min-w-0 border-2 p-3",
		style: {
			borderColor: warna,
			background: `${warna}14`
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "min-w-0 truncate text-base font-semibold",
					children: nama
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuGrup, {
					nama,
					warna,
					onNama: (next) => onNama?.(next),
					onWarna: (next) => onWarna?.(next)
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				"aria-expanded": bukaSumber,
				className: "padat mt-2 w-full justify-between border border-line bg-surface",
				onClick: () => setBukaSumber((nyala) => !nyala),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Pengiklan" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-muted",
					children: [sumber.length, " dipilih"]
				})]
			}),
			bukaSumber ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-1 overflow-hidden rounded-xl border border-line",
				children: SUMBER_IKLAN.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "flex items-center gap-2 border-t border-line px-3 py-2 text-sm first:border-t-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "checkbox",
						checked: sumber.includes(item.id),
						onChange: () => setSumber((now) => now.includes(item.id) ? now.filter((id) => id !== item.id) : [...now, item.id])
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label })]
				}, item.id))
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 flex items-center gap-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "min-w-0 flex-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RentangTanggal, {
							dari,
							sampai,
							onChange: (nextDari, nextSampai) => {
								setDari(nextDari);
								setSampai(nextSampai);
							}
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "padat shrink-0 border border-line bg-white px-2",
						disabled: !dari || !sampai || dari > sampai,
						onClick: () => onTampilkan?.(dari, sampai),
						children: "Tampil"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: busy || sedang || sumber.length === 0 || !dari || !sampai || dari > sampai,
						className: "padat shrink-0 bg-accent px-2 text-accent-ink disabled:opacity-60",
						onClick: () => void mulai(),
						children: "Tarik"
					})
				]
			}),
			sedang ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between text-[13px] text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Menarik · ", durasiTeks(lama)] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "nums font-semibold text-ink",
						children: [persen, "%"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-1 h-1.5 overflow-hidden rounded-full bg-line",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-full bg-accent",
						style: { width: `${persen}%` }
					})
				})]
			}) : waktuAkhir != null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-[13px] text-muted",
				children: ["Waktu ", durasiTeks(waktuAkhir)]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 flex flex-nowrap gap-1.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "padat border border-line bg-white disabled:opacity-60",
					disabled: Boolean(unduhSibuk) || !dari || !sampai || dari > sampai,
					onClick: () => void unduhExcelIklan(),
					children: unduhSibuk === "semua" ? "…" : "Excel"
				}), sedang ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "padat border border-bad text-bad",
					onClick: () => void batalIklan(),
					children: "Batal"
				}) : null]
			}),
			daftarKartu.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-2 grid gap-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "grid gap-2",
					children: daftarKartu.map((row) => {
						const pilihan = saringKampanye[row.nama] ?? "";
						const kampanye = (row.kampanye ?? []).filter((item) => (item.tayangan ?? 0) > 0);
						const angka = pilihan ? kampanye.find((item) => item.id === pilihan) ?? row : row;
						const persenAkun = row.status === "jalan" || row.status === "antri" ? 0 : 100;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "min-w-0 rounded-xl border border-line bg-surface px-3 py-2 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "min-w-0 truncate font-semibold",
										children: row.nama
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "flex shrink-0 items-center gap-2",
										children: [kampanye.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: pilihan,
											"aria-label": `Kampanye ${row.nama}`,
											onChange: (event) => setSaringKampanye((now) => ({
												...now,
												[row.nama]: event.target.value
											})),
											className: "field field-padat max-w-[9rem] min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: "Semua"
											}), kampanye.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: item.id,
												children: item.nama && item.nama !== item.id ? `${item.nama} · ${item.id}` : item.id
											}, item.id))]
										}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "nums font-semibold text-ink",
											children: [persenAkun, "%"]
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-muted",
									children: [labelProgres(row.status), ` · ${angkaId(angka.tayangan ?? 0)} view · Modal ${uang(angka.biaya ?? 0, "USD").text}`]
								}),
								row.status === "jalan" || row.status === "antri" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-1 h-1 overflow-hidden rounded-full bg-line",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-full bg-accent",
										style: { width: `${persenAkun}%` }
									})
								}) : null,
								row.errorCode ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-bad",
									children: row.errorCode === "JOB_TIMEOUT" ? "Waktu habis" : row.errorCode
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-2 flex gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										className: "padat border border-line bg-white disabled:opacity-60",
										disabled: Boolean(unduhSibuk) || row.status === "jalan" || row.status === "antri" || !dari || !sampai,
										onClick: () => void unduhExcelIklan(row.nama),
										children: unduhSibuk === row.nama ? "…" : "Excel"
									}), row.status === "gagal" || row.errorCode ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										className: "padat border border-line bg-white disabled:opacity-60",
										disabled: sedang || busy,
										onClick: () => void ulangSatu(row.nama),
										children: "Ulang"
									}) : null]
								})
							]
						}, row.nama);
					})
				})
			}) : null,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-bad",
				children: error
			}) : null
		]
	});
}
var HOST_AFILIASI = /* @__PURE__ */ new Set([
	"ecotrackings.passio.eco",
	"cps.ecomobi.com",
	"affiliate.passio.eco"
]);
function koneksiAfiliasi(item) {
	return item.jenis === "kustom" && HOST_AFILIASI.has((item.host ?? "").toLowerCase()) && item.caraKunci === "query" && item.namaParam === "api_token";
}
function TarikAfiliasiBar({ onSiap, onBaca, onTampilkan, tanggal, nama = NAMA_AWAL.affiliate, onNama, warna = WARNA_AWAL.affiliate, onWarna } = {}) {
	const [daftar, setDaftar] = (0, import_react.useState)([]);
	const [pilih, setPilih] = (0, import_react.useState)([]);
	const [buka, setBuka] = (0, import_react.useState)(false);
	const [dari, setDari] = (0, import_react.useState)("");
	const [sampai, setSampai] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	const [jobId, setJobId] = (0, import_react.useState)(null);
	const [status, setStatus] = (0, import_react.useState)("");
	const [total, setTotal] = (0, import_react.useState)(0);
	const [hasil, setHasil] = (0, import_react.useState)([]);
	(0, import_react.useEffect)(() => {
		const hari = kemarinWib();
		setDari((now) => now || hari);
		setSampai((now) => now || hari);
		api("/api/koneksi").then((result) => {
			if (!result.ok) return;
			const items = (result.body.items ?? []).filter(koneksiAfiliasi);
			setDaftar(items.map((item) => ({
				id: item.id,
				nama: item.nama
			})));
			setPilih(items.map((item) => item.id));
		});
	}, []);
	(0, import_react.useEffect)(() => {
		if (!tanggal?.dari) return;
		setDari(tanggal.dari);
		setSampai(tanggal.sampai);
	}, [tanggal?.dari, tanggal?.sampai]);
	(0, import_react.useEffect)(() => {
		if (!jobId || status && status !== "antri" && status !== "jalan") return;
		const timer = setInterval(() => {
			iklanTarikStatus({ data: jobId }).then((result) => {
				if (!result.ok) {
					setError(result.error.message);
					return;
				}
				setStatus(result.status);
				setHasil(result.hasil ?? []);
				setTotal(result.total ?? 0);
			});
		}, 3e3);
		return () => clearInterval(timer);
	}, [jobId, status]);
	async function mulai() {
		if (busy || !pilih.length || !dari || !sampai || dari > sampai) return null;
		setBusy(true);
		setError("");
		setHasil([]);
		setTotal(0);
		setStatus("antri");
		const result = await afiliasiTarik({ data: {
			koneksi: pilih,
			dari,
			sampai
		} });
		setBusy(false);
		if (!result.ok) {
			setError(result.error.message);
			return null;
		}
		setJobId(result.jobId);
		setStatus("antri");
		setHasil([]);
		setTotal(0);
		return result.jobId;
	}
	const sedang = status === "antri" || status === "jalan";
	const persen = total > 0 ? Math.min(100, Math.round(hasil.length / total * 100)) : sedang ? 0 : 100;
	const kerjaRef = (0, import_react.useRef)(async () => {});
	const jobRef = (0, import_react.useRef)(jobId);
	jobRef.current = jobId;
	kerjaRef.current = async () => {
		const tunggu = async (id) => {
			for (let i = 0; i < 80; i += 1) {
				const view = await iklanTarikStatus({ data: id });
				if (!view.ok) return;
				setStatus(view.status);
				setHasil(view.hasil ?? []);
				setTotal(view.total ?? 0);
				if (view.status !== "antri" && view.status !== "jalan") return;
				await new Promise((resolve) => setTimeout(resolve, 2500));
			}
		};
		if (status === "antri" || status === "jalan") {
			if (jobRef.current) await tunggu(jobRef.current);
			return;
		}
		if (!pilih.length || !dari || !sampai || dari > sampai) return;
		const id = await mulai();
		if (id) await tunggu(id);
	};
	(0, import_react.useEffect)(() => {
		onSiap?.(() => kerjaRef.current());
	}, [onSiap]);
	const bacaAfil = (0, import_react.useRef)(() => pilih);
	bacaAfil.current = () => pilih;
	(0, import_react.useEffect)(() => {
		onBaca?.(() => bacaAfil.current());
	}, [onBaca]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "row-card min-w-0 border-2 p-3",
		style: {
			borderColor: warna,
			background: `${warna}14`
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "min-w-0 truncate text-base font-semibold",
					children: nama
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuGrup, {
					nama,
					warna,
					onNama: (next) => onNama?.(next),
					onWarna: (next) => onWarna?.(next)
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				"aria-expanded": buka,
				className: "padat mt-2 w-full justify-between border border-line bg-surface",
				onClick: () => setBuka((nyala) => !nyala),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Affiliate" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-muted",
					children: [pilih.length, " dipilih"]
				})]
			}),
			buka ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-1 overflow-hidden rounded-xl border border-line",
				children: [daftar.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "px-3 py-2 text-sm text-muted",
					children: "Belum ada koneksi affiliate pihak ketiga."
				}) : null, daftar.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "flex items-center gap-2 border-t border-line px-3 py-2 text-sm first:border-t-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "checkbox",
						checked: pilih.includes(item.id),
						onChange: () => setPilih((now) => now.includes(item.id) ? now.filter((id) => id !== item.id) : [...now, item.id])
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "min-w-0 truncate",
						children: item.nama
					})]
				}, item.id))]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 flex items-center gap-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "min-w-0 flex-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RentangTanggal, {
							dari,
							sampai,
							onChange: (nextDari, nextSampai) => {
								setDari(nextDari);
								setSampai(nextSampai);
							}
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "padat shrink-0 border border-line bg-white px-2",
						disabled: !dari || !sampai || dari > sampai,
						onClick: () => onTampilkan?.(dari, sampai),
						children: "Tampil"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: busy || sedang || pilih.length === 0 || !dari || !sampai || dari > sampai,
						className: "padat shrink-0 bg-accent px-2 text-accent-ink disabled:opacity-60",
						onClick: () => void mulai(),
						children: busy || sedang ? "…" : "Tarik"
					})
				]
			}),
			sedang ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between text-[13px] text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Menarik" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "nums font-semibold text-ink",
						children: [persen, "%"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-1 h-1.5 overflow-hidden rounded-full bg-line",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-full bg-accent",
						style: { width: `${persen}%` }
					})
				})]
			}) : null,
			hasil.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-2 grid gap-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "grid gap-2",
					children: hasil.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "min-w-0 rounded-xl border border-line bg-surface px-3 py-2 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold",
								children: row.koneksi
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-muted",
								children: [
									" · ",
									labelProgres(row.status),
									row.jumlahBaris ? ` · ${angkaId(row.jumlahBaris)} hari` : ""
								]
							}),
							row.errorCode ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-bad",
								children: row.errorCode
							}) : null
						]
					}, row.koneksi))
				})
			}) : null,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-bad",
				children: error
			}) : null
		]
	});
}
function TarikSemuaBar({ accounts, akunSiap = false, akunGagal = false, onLabel, onSiap, onBaca, onTampilkan, tanggal, nama = NAMA_AWAL.shopee, onNama, warna = WARNA_AWAL.shopee, onWarna }) {
	const hidupSumber = accounts.filter((item) => item.tokenStatus !== "dihapus");
	const [cache, setCache] = (0, import_react.useState)([]);
	const [dari, setDari] = (0, import_react.useState)("");
	const [sampai, setSampai] = (0, import_react.useState)("");
	const [pilih, setPilih] = (0, import_react.useState)([]);
	const [laporan, setLaporan] = (0, import_react.useState)(["pesanan", "klik"]);
	const [siap, setSiap] = (0, import_react.useState)(false);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	const [ringkas, setRingkas] = (0, import_react.useState)(null);
	const [baru, setBaru] = (0, import_react.useState)(false);
	const urutanTarik = (0, import_react.useRef)(0);
	const [unduhSibuk, setUnduhSibuk] = (0, import_react.useState)("");
	const [unduhPesan, setUnduhPesan] = (0, import_react.useState)("");
	const [cekSibuk, setCekSibuk] = (0, import_react.useState)("");
	const [cekDetik, setCekDetik] = (0, import_react.useState)(null);
	const cekMulai = (0, import_react.useRef)(0);
	const [cekJumlah, setCekJumlah] = (0, import_react.useState)([]);
	const [saringTag, setSaringTag] = (0, import_react.useState)({});
	const [menuAksi, setMenuAksi] = (0, import_react.useState)("");
	const sembunyi = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const [bukaAkun, setBukaAkun] = (0, import_react.useState)(false);
	const [teks, setTeks] = (0, import_react.useState)({});
	const hidup = hidupSumber.length || akunSiap && !akunGagal ? hidupSumber : cache.filter((item) => item.tokenStatus !== "dihapus");
	(0, import_react.useEffect)(() => {
		setCache((now) => now.length ? now : bacaChip());
		const hari = kemarinWib();
		setDari((now) => now || hari);
		setSampai((now) => now || hari);
	}, []);
	(0, import_react.useEffect)(() => {
		if (!cekSibuk) return;
		cekMulai.current = Date.now();
		setCekDetik(0);
		const timer = setInterval(() => setCekDetik(Math.round((Date.now() - cekMulai.current) / 1e3)), 1e3);
		return () => clearInterval(timer);
	}, [cekSibuk]);
	(0, import_react.useEffect)(() => {
		if (!tanggal?.dari) return;
		setDari(tanggal.dari);
		setSampai(tanggal.sampai);
	}, [tanggal?.dari, tanggal?.sampai]);
	(0, import_react.useEffect)(() => {
		if (!hidupSumber.length) return;
		const slim = hidupSumber.map((item) => ({
			id: item.id,
			label: item.label,
			tokenStatus: item.tokenStatus
		}));
		setCache(slim);
		try {
			localStorage.setItem(CHIP_AKUN, JSON.stringify(slim));
		} catch {}
	}, [hidupSumber.map((item) => `${item.id}:${item.label}`).join("|")]);
	(0, import_react.useEffect)(() => {
		const ids = bacaPilihan(PILIH_AKUN, hidup.map((item) => item.id));
		const ada = new Set(hidup.map((item) => item.id));
		const simpan = ids.filter((id) => ada.has(id));
		setPilih(simpan.length ? simpan : hidup.map((item) => item.id));
		const lap = bacaPilihan(PILIH_LAPORAN, ["pesanan", "klik"]).filter((item) => item === "pesanan" || item === "klik");
		setLaporan(lap.length ? lap : ["pesanan", "klik"]);
		setSiap(true);
	}, [hidup.map((item) => item.id).join("|")]);
	(0, import_react.useEffect)(() => {
		if (!siap) return;
		localStorage.setItem(PILIH_AKUN, JSON.stringify(pilih));
	}, [pilih, siap]);
	(0, import_react.useEffect)(() => {
		if (!siap) return;
		localStorage.setItem(PILIH_LAPORAN, JSON.stringify(laporan));
	}, [laporan, siap]);
	(0, import_react.useEffect)(() => {
		const ids = ringkas?.jobIds?.length ? ringkas.jobIds : ringkas?.jobId ? [ringkas.jobId] : [];
		const status = ringkas?.status;
		if (!ids.length || status && status !== "antri" && status !== "jalan") return;
		let mati = false;
		const tarik = () => {
			tarikSemuaStatus({ data: { jobIds: ids } }).then((result) => {
				if (mati || !result.ok) {
					if (!mati && !result.ok) setError(result.error.message);
					return;
				}
				setRingkas({
					...result,
					akun: result.akun.filter((row) => !sembunyi.current.has(row.id))
				});
			});
		};
		const timer = setInterval(tarik, 4e3);
		const bangun = () => {
			if (document.visibilityState === "visible") tarik();
		};
		document.addEventListener("visibilitychange", bangun);
		window.addEventListener("focus", bangun);
		return () => {
			mati = true;
			clearInterval(timer);
			document.removeEventListener("visibilitychange", bangun);
			window.removeEventListener("focus", bangun);
		};
	}, [
		ringkas?.jobId,
		ringkas?.jobIds?.join("|"),
		ringkas?.status
	]);
	function pilihLaporan(jenis) {
		setLaporan((now) => {
			const ada = now.includes(jenis);
			if (ada && now.length === 1) return now;
			return ada ? now.filter((item) => item !== jenis) : [...now, jenis];
		});
	}
	function reset() {
		const hari = kemarinWib();
		setDari(hari);
		setSampai(hari);
		setPilih(hidup.map((item) => item.id));
		setLaporan(["pesanan", "klik"]);
		setBukaAkun(false);
		setError("");
	}
	async function simpanNama(item) {
		const nama = (teks[item.id] ?? item.label).trim();
		if (!nama || nama === item.label || !onLabel) return;
		const pesan = await onLabel(item.id, nama);
		if (pesan) setError(pesan);
	}
	async function mulai() {
		if (busy || !pilih.length || !laporan.length) return null;
		if (!dari || !sampai || dari > sampai) {
			setError("Dari harus sebelum atau sama dengan Sampai.");
			return null;
		}
		setBusy(true);
		setError("");
		setUnduhPesan("");
		setCekJumlah([]);
		setSaringTag({});
		sembunyi.current.clear();
		setBaru(true);
		const urutan = ++urutanTarik.current;
		setRingkas({
			jobId: null,
			dari,
			sampai,
			status: "jalan",
			waktuMs: 0,
			laporan,
			akun: hidupSumber.filter((item) => pilih.includes(item.id)).map((item) => ({
				id: item.id,
				label: item.label,
				status: "antri",
				jumlahBaris: 0,
				komisiBersihIdr: 0,
				klik: null,
				persen: 0,
				pesan: null
			}))
		});
		try {
			const result = await tarikSemua({ data: {
				akun: pilih,
				dari,
				sampai,
				laporan
			} });
			if (urutan !== urutanTarik.current) return null;
			if (!result.ok) {
				setError(result.error.message);
				setRingkas(null);
				return null;
			}
			setRingkas(result);
			return result;
		} catch (err) {
			const pesan = err instanceof Error ? err.message : "";
			setError(pesan && pesan.length < 120 ? pesan : "Tarikan gagal dimulai. Coba lagi.");
			setRingkas(null);
			return null;
		} finally {
			if (urutan === urutanTarik.current) {
				setBusy(false);
				setBaru(false);
			}
		}
	}
	async function batalTarikan(akunId) {
		const ids = ringkas?.jobIds?.length ? ringkas.jobIds : ringkas?.jobId ? [ringkas.jobId] : [];
		const akunIds = akunId ? [akunId] : ringkas?.akun.map((row) => row.id).filter(Boolean) ?? [];
		const sasaran = akunIds.length ? akunIds : pilih;
		if (!ids.length && !sasaran.length) return;
		if (!akunId) urutanTarik.current += 1;
		for (const id of sasaran) sembunyi.current.add(id);
		setCekJumlah((now) => now.filter((row) => !sasaran.includes(row.id)));
		setRingkas((now) => {
			if (!now || !akunId) return null;
			const akun = now.akun.filter((row) => row.id !== akunId);
			return akun.length ? {
				...now,
				akun
			} : null;
		});
		if (!akunId) {
			setBaru(false);
			setBusy(false);
			setError("");
		}
		const result = await tarikBatal({ data: {
			jobId: ids[0],
			jobIds: ids,
			akunIds: sasaran
		} });
		if (!result.ok) setError(result.error.message);
	}
	async function tampilAkun(akunId) {
		const dariT = ringkas?.dari || dari;
		const sampaiT = ringkas?.sampai || sampai;
		const akun = akunId ? [akunId] : ringkas?.akun.map((row) => row.id).filter(Boolean) ?? pilih;
		if (!dariT || !sampaiT || !akun.length) return;
		setError("");
		const result = await tampilkanShopee({ data: {
			akun,
			dari: dariT,
			sampai: sampaiT
		} });
		if (!result.ok) {
			setError(result.error.message);
			return;
		}
		onTampilkan?.(dariT, sampaiT);
	}
	async function cekAngka(akunId) {
		if (!ringkas?.dari || !ringkas.sampai || cekSibuk) return;
		setCekSibuk(akunId ?? "semua");
		setUnduhPesan("");
		const mulai = Date.now();
		const akun = akunId ? [akunId] : ringkas.akun.map((row) => row.id).filter(Boolean);
		try {
			const result = await Promise.race([cekIsiBerkas({ data: {
				dari: ringkas.dari,
				sampai: ringkas.sampai,
				akun
			} }), new Promise((resolve) => {
				setTimeout(() => resolve({
					ok: false,
					error: { message: "Hitung terlalu lama. Coba satu akun dulu." }
				}), 45e3);
			})]);
			if (!result.ok) {
				setUnduhPesan(result.error.message);
				return;
			}
			setCekJumlah((now) => [...now.filter((row) => !akun.includes(row.id)), ...result.akun]);
		} catch {
			setUnduhPesan("Hitung gagal. Coba lagi.");
		} finally {
			setCekSibuk("");
			setCekDetik(Math.max(0, Math.round((Date.now() - mulai) / 1e3)));
		}
	}
	async function unduhExcel(jenis, akunId, label) {
		if (!ringkas?.dari || !ringkas.sampai || unduhSibuk) return;
		setUnduhSibuk(akunId ? `${jenis}:${akunId}` : jenis);
		setUnduhPesan("");
		try {
			const akun = akunId ?? ringkas.akun.map((row) => row.id).filter(Boolean).join(",");
			const result = await api("/api/ekspor", {
				method: "POST",
				body: JSON.stringify({
					jenis,
					format: "xlsx",
					dari: ringkas.dari,
					sampai: ringkas.sampai,
					akun: akun || void 0
				})
			});
			const body = result.body;
			if (!result.ok || !body?.url) {
				setUnduhPesan(body?.error?.message ?? "Unduhan gagal");
				return;
			}
			const aman = (label ?? "semua").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").slice(0, 40);
			await simpanBerkas(body.url, `shopee-${aman}-${jenis}.xlsx`);
		} catch {
			setUnduhPesan("Unduhan gagal");
		} finally {
			setUnduhSibuk("");
		}
	}
	const sedangTarik = baru || ringkas?.status === "jalan" || ringkas?.status === "antri";
	const [lama, setLama] = (0, import_react.useState)(ringkas?.waktuMs ?? 0);
	const sampelWaktu = (0, import_react.useRef)({
		ms: 0,
		pada: 0
	});
	(0, import_react.useEffect)(() => {
		const ms = ringkas?.waktuMs ?? 0;
		sampelWaktu.current = {
			ms,
			pada: Date.now()
		};
		if (!sedangTarik) {
			setLama(ms);
			return;
		}
		const tick = () => {
			const { ms: dasar, pada } = sampelWaktu.current;
			setLama(dasar + Math.max(0, Date.now() - pada));
		};
		tick();
		const timer = setInterval(tick, 1e3);
		return () => clearInterval(timer);
	}, [
		sedangTarik,
		ringkas?.jobId,
		ringkas?.waktuMs
	]);
	const kerjaRef = (0, import_react.useRef)(async () => {});
	kerjaRef.current = async () => {
		let view = sedangTarik ? ringkas : await mulai();
		if (!view) return;
		const ids = view.jobIds?.length ? view.jobIds : view.jobId ? [view.jobId] : [];
		if (!ids.length) return;
		for (let i = 0; i < 80; i += 1) {
			const result = await tarikSemuaStatus({ data: { jobIds: ids } });
			if (!result.ok) {
				setError(result.error.message);
				return;
			}
			view = result;
			setRingkas(result);
			if (result.status !== "antri" && result.status !== "jalan") return;
			await new Promise((resolve) => setTimeout(resolve, 2500));
		}
	};
	(0, import_react.useEffect)(() => {
		onSiap?.(() => kerjaRef.current());
	}, [onSiap]);
	const bacaShopee = (0, import_react.useRef)(() => ({
		akun: pilih,
		laporan
	}));
	bacaShopee.current = () => ({
		akun: pilih,
		laporan
	});
	(0, import_react.useEffect)(() => {
		onBaca?.(() => bacaShopee.current());
	}, [onBaca]);
	const persenTarik = ringkas?.akun.length ? Math.round(ringkas.akun.reduce((sum, row) => sum + (row.persen ?? (row.status === "antri" || row.status === "jalan" ? 0 : 100)), 0) / ringkas.akun.length) : 0;
	const persenTampil = sedangTarik ? Math.min(persenTarik, 90) : persenTarik;
	ringkas?.laporan?.length && ringkas.laporan;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "row-card mb-3 min-w-0 border-2 p-3",
		style: {
			borderColor: warna,
			background: `${warna}14`
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "min-w-0 truncate text-base font-semibold",
					children: nama
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuGrup, {
						nama,
						warna,
						onNama: (next) => onNama?.(next),
						onWarna: (next) => onWarna?.(next)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "text-sm font-semibold text-muted",
						onClick: reset,
						children: "Reset"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				"aria-expanded": bukaAkun,
				className: "padat mt-2 w-full justify-between border border-line bg-surface",
				onClick: () => setBukaAkun((nyala) => !nyala),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Akun" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-muted",
					children: [pilih.length, " dipilih"]
				})]
			}),
			bukaAkun ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-1 overflow-hidden rounded-xl border border-line",
				children: hidup.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 border-t border-line px-3 py-1.5 text-sm first:border-t-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "checkbox",
						"aria-label": item.label,
						checked: pilih.includes(item.id),
						onChange: () => setPilih((now) => now.includes(item.id) ? now.filter((id) => id !== item.id) : [...now, item.id])
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: teks[item.id] ?? item.label,
						onChange: (event) => setTeks((now) => ({
							...now,
							[item.id]: event.target.value
						})),
						onBlur: () => void simpanNama(item),
						onKeyDown: (event) => {
							if (event.key === "Enter") event.currentTarget.blur();
						},
						maxLength: 40,
						"aria-label": `Nama ${item.label}`,
						className: "min-w-0 flex-1 bg-transparent py-1 outline-none"
					})]
				}, item.id))
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 flex gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "flex items-center gap-2 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "checkbox",
						checked: laporan.includes("pesanan"),
						onChange: () => pilihLaporan("pesanan")
					}), "Pesanan"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "flex items-center gap-2 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "checkbox",
						checked: laporan.includes("klik"),
						onChange: () => pilihLaporan("klik")
					}), "Klik"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 flex items-center gap-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "min-w-0 flex-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RentangTanggal, {
							dari,
							sampai,
							onChange: (nextDari, nextSampai) => {
								setDari(nextDari);
								setSampai(nextSampai);
							}
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "padat shrink-0 border border-line bg-white px-2",
						disabled: !dari || !sampai || dari > sampai || pilih.length === 0,
						onClick: () => void (async () => {
							setError("");
							const result = await tampilkanShopee({ data: {
								akun: pilih,
								dari,
								sampai
							} });
							if (!result.ok) {
								setError(result.error.message);
								return;
							}
							onTampilkan?.(dari, sampai);
						})(),
						children: "Tampil"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: busy || pilih.length === 0 || !dari || !sampai || dari > sampai,
						className: "padat shrink-0 bg-accent px-2 text-accent-ink disabled:opacity-60",
						onClick: () => void mulai(),
						children: busy || sedangTarik ? "…" : "Tarik"
					})
				]
			}),
			dari && sampai && dari > sampai ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-bad",
				children: "Dari harus sebelum atau sama dengan Sampai."
			}) : null,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-bad",
				children: error
			}) : null,
			sedangTarik ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between text-[13px] text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Menarik · ", durasiTeks(lama)] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "nums font-semibold text-ink",
						children: [persenTampil, "%"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-1 h-1.5 overflow-hidden rounded-full bg-line",
					role: "progressbar",
					"aria-valuenow": persenTampil,
					"aria-valuemin": 0,
					"aria-valuemax": 100,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-full bg-accent",
						style: { width: `${persenTampil}%` }
					})
				})]
			}) : null,
			ringkas?.akun.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				className: "mt-2 grid gap-2",
				children: [
					!sedangTarik ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "flex justify-end",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Tutup hasil tarikan",
							className: "px-1 text-lg leading-none text-muted",
							onClick: () => {
								setRingkas(null);
								setUnduhPesan("");
								setCekJumlah([]);
								setSaringTag({});
							},
							children: "×"
						})
					}) : null,
					ringkas.akun.map((row) => {
						const jenis = ringkas.laporan?.length ? ringkas.laporan : laporan;
						const potong = jenis.includes("pesanan");
						const mauKlik = jenis.includes("klik");
						const jalan = row.status === "jalan" || row.status === "antri";
						const hitung = cekJumlah.find((item) => item.id === row.id);
						const pilihTag = saringTag[row.id] ?? "";
						const tagAkun = hitung?.tag ?? [];
						const angka = !hitung ? void 0 : pilihTag ? hitung.tag.find((item) => item.nama === pilihTag) ?? {
							pesanan: 0,
							klik: 0,
							komisi: 0
						} : hitung;
						const bagian = [];
						if (jalan && row.halaman) bagian.push(`${row.halaman} halaman`);
						if (angka) {
							bagian.push(`${angkaId(angka.pesanan)} pesanan`);
							bagian.push(uang(angka.komisi).text);
							bagian.push(`${angkaId(angka.klik)} klik`);
						}
						const persenAkun = row.persen ?? (jalan ? 0 : 100);
						const judul = sedangTarik ? mauKlik && !potong ? "Mengunduh klik" : potong && !mauKlik ? "Mengunduh pesanan" : "Mengunduh file" : labelProgres(row.status);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "min-w-0 rounded-xl border border-line bg-surface px-3 py-2 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "min-w-0 truncate font-semibold",
										children: row.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "flex shrink-0 items-center gap-2",
										children: [
											jalan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												className: "font-semibold text-bad",
												onClick: () => void batalTarikan(row.id),
												children: "Batal"
											}) : null,
											tagAkun.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: pilihTag,
												"aria-label": `Tag link ${row.label}`,
												onChange: (event) => setSaringTag((now) => ({
													...now,
													[row.id]: event.target.value
												})),
												className: "field field-padat max-w-[9rem] min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "",
													children: "Semua"
												}), tagAkun.map((tag) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: tag.nama,
													children: tag.nama || "Tanpa tag"
												}, tag.nama || "kosong"))]
											}) : null,
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "nums font-semibold text-ink",
												children: [persenAkun, "%"]
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-muted",
									children: [judul, bagian.length ? ` · ${bagian.join(" · ")}` : ""]
								}),
								jalan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-1 h-1 overflow-hidden rounded-full bg-line",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-full bg-accent",
										style: { width: `${persenAkun}%` }
									})
								}) : null,
								row.pesan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-bad",
									children: row.pesan
								}) : null,
								!jalan ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-2 flex flex-nowrap gap-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuDua, {
											label: "Excel",
											sibuk: unduhSibuk.endsWith(`:${row.id}`),
											terbuka: menuAksi === `excel:${row.id}`,
											onBuka: () => {
												setMenuAksi((now) => now === `excel:${row.id}` ? "" : `excel:${row.id}`);
											},
											onPilih: (jenis) => {
												setMenuAksi("");
												unduhExcel(jenis, row.id, row.label);
											}
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											className: "padat border border-line bg-white disabled:opacity-60",
											disabled: Boolean(cekSibuk),
											onClick: () => void cekAngka(row.id),
											children: "Cek"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											className: "padat border border-line bg-white disabled:opacity-60",
											disabled: sedangTarik,
											onClick: () => void tampilAkun(row.id),
											children: "Tampil"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											className: "padat border border-bad text-bad",
											onClick: () => void batalTarikan(row.id),
											children: "Batal"
										})
									]
								}) : null
							]
						}, row.id);
					}),
					ringkas.waktuMs != null && !sedangTarik ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "text-[13px] text-muted",
						children: [
							"Waktu ",
							Math.round(ringkas.waktuMs / 1e3),
							" dtk"
						]
					}) : null,
					cekSibuk ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "text-[13px] text-muted",
						children: [
							"Menghitung · ",
							cekDetik ?? 0,
							" dtk"
						]
					}) : cekDetik != null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "text-[13px] text-muted",
						children: [
							"Hitung ",
							cekDetik,
							" dtk"
						]
					}) : null
				]
			}) : null,
			ringkas?.akun.length && ringkas.akun.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[13px] font-semibold text-muted",
					children: "Semua akun"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-1 flex flex-nowrap gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuDua, {
							label: "Excel",
							sibuk: unduhSibuk === "pesanan" || unduhSibuk === "klik",
							terbuka: menuAksi === "excel:",
							onBuka: () => {
								if (sedangTarik) return;
								setMenuAksi((now) => now === "excel:" ? "" : "excel:");
							},
							onPilih: (jenis) => {
								setMenuAksi("");
								unduhExcel(jenis);
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "padat border border-line bg-surface disabled:opacity-60",
							disabled: Boolean(cekSibuk) || sedangTarik,
							onClick: () => void cekAngka(),
							children: "Cek"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "padat border border-line bg-surface disabled:opacity-60",
							disabled: sedangTarik,
							onClick: () => void tampilAkun(),
							children: "Tampil"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "padat border border-bad text-bad",
							onClick: () => void batalTarikan(),
							children: "Batal"
						})
					]
				})]
			}) : null,
			unduhPesan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-bad",
				children: unduhPesan
			}) : null,
			sedangTarik ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-[13px] text-muted",
				children: "Yang ditarik hanya file Excel dari Shopee. Jumlah pesanan dan klik tidak dihitung dulu. Tombol Excel muncul setelah file selesai."
			}) : null
		]
	});
}
function StatusDurasi({ baris, titik, uptime }) {
	const dots = titik?.length === 14 ? titik : Array.from({ length: 14 }, () => "abu");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-2",
		children: [
			baris ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-[13px]",
				children: baris
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-1 flex flex-wrap gap-1",
				"aria-label": "Riwayat 14 hari",
				children: dots.map((warna, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					title: warna === "hijau" ? "Semua cek valid" : warna === "merah" ? "Ada error" : "Tidak dicek",
					className: `h-2.5 w-2.5 rounded-full ${warna === "hijau" ? "bg-ok" : warna === "merah" ? "bg-bad" : "bg-line"}`
				}, index))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-[13px] text-muted",
				children: ["Uptime 30 hari: ", uptime == null ? "—" : `${uptime}%`]
			})
		]
	});
}
function IntervalPilih({ value, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "mt-2 block text-[13px] text-muted",
		children: ["Cek tiap", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
			value: value ?? "",
			onChange: (event) => onChange(event.target.value === "" ? null : Number(event.target.value)),
			className: "field mt-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
				value: "",
				children: "Ikut global"
			}), INTERVAL_LABEL.map(([menit, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
				value: menit,
				children: label
			}, menit))]
		})]
	});
}
function withTimeout(ms) {
	if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") return AbortSignal.timeout(ms);
	const controller = new AbortController();
	setTimeout(() => controller.abort(), ms);
	return controller.signal;
}
async function api(path, init, timeoutMs) {
	const method = (init?.method ?? "GET").toUpperCase();
	const headers = new Headers(init?.headers);
	headers.set("cache-control", "no-cache");
	headers.set("pragma", "no-cache");
	if (method !== "GET" && method !== "HEAD" && !headers.has("content-type")) headers.set("content-type", "application/json");
	const response = await fetch(path, {
		...init,
		method,
		cache: "no-store",
		headers,
		signal: timeoutMs ? withTimeout(timeoutMs) : init?.signal
	});
	const body = await response.json().catch(() => null);
	return {
		ok: response.ok,
		status: response.status,
		body
	};
}
function mergeKoneksi(items, patch) {
	const idx = items.findIndex((row) => row.id === patch.id);
	if (idx === -1) {
		if (!patch.nama || !patch.host) return items;
		return [...items, patch].sort((a, b) => (a.urutan ?? 0) - (b.urutan ?? 0) || a.nama.localeCompare(b.nama, "id"));
	}
	const merged = { ...items[idx] };
	for (const key of Object.keys(patch)) {
		const value = patch[key];
		if (value !== void 0) merged[key] = value;
	}
	const next = items.slice();
	next[idx] = merged;
	return next;
}
function applyOverlay(items, folders, overlay) {
	let nextItems = items;
	let nextFolders = folders;
	if (overlay?.removeId) nextItems = nextItems.filter((row) => row.id !== overlay.removeId);
	if (overlay?.removeFolderId) {
		nextFolders = nextFolders.filter((row) => row.id !== overlay.removeFolderId);
		nextItems = nextItems.map((item) => item.folderId === overlay.removeFolderId ? {
			...item,
			folderId: null,
			namaFolder: null
		} : item);
	}
	if (overlay?.upsert?.id) nextItems = mergeKoneksi(nextItems, overlay.upsert);
	return {
		items: nextItems,
		folders: nextFolders
	};
}
function savedItem(body) {
	const item = body?.item;
	if (!item || typeof item.id !== "string") return null;
	return item;
}
function bacaDaftar(body) {
	if (!body || typeof body !== "object") return {
		items: [],
		meta: null,
		masalah: "respons bukan JSON"
	};
	const rec = body;
	if (!Array.isArray(rec.items)) return {
		items: [],
		meta: null,
		masalah: "bentuk respons tidak sesuai"
	};
	const items = rec.items.filter((row) => {
		if (!row || typeof row !== "object") return false;
		const item = row;
		return typeof item.id === "string" && typeof item.nama === "string";
	});
	const metaRaw = rec.meta;
	const meta = metaRaw && typeof metaRaw === "object" ? {
		total: typeof metaRaw.total === "number" ? metaRaw.total : items.length,
		folderId: typeof metaRaw.folderId === "string" ? metaRaw.folderId : "semua",
		userId: typeof metaRaw.userId === "string" ? metaRaw.userId : ""
	} : null;
	if (!meta) return {
		items,
		meta: null,
		masalah: items.length ? "" : "respons tanpa meta"
	};
	if (meta.total > 0 && items.length === 0) return {
		items,
		meta,
		masalah: "server mengirim data tetapi daftar kosong"
	};
	if (items.length !== rec.items.length) return {
		items,
		meta,
		masalah: items.length ? "ada baris yang tidak bisa dibaca" : "bentuk baris tidak sesuai"
	};
	return {
		items,
		meta,
		masalah: ""
	};
}
function folderDariItem(items) {
	const map = /* @__PURE__ */ new Map();
	for (const item of items) {
		if (!item.folderId || map.has(item.folderId)) continue;
		map.set(item.folderId, {
			id: item.folderId,
			nama: item.namaFolder || "Folder",
			urutan: map.size + 1,
			jumlahKoneksi: 0
		});
	}
	return [...map.values()];
}
function alasanJaringan(err) {
	if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) return "waktu habis";
	return "jaringan terputus";
}
var FOLDER_KEY = "acs.folder";
function bacaFolderTersimpan() {
	if (typeof window === "undefined") return "";
	const fromUrl = new URLSearchParams(window.location.search).get("folder") ?? "";
	if (fromUrl) return fromUrl;
	try {
		return localStorage.getItem(FOLDER_KEY) ?? "";
	} catch {
		return "";
	}
}
function simpanPilihanFolder(id) {
	try {
		if (id === "semua") localStorage.removeItem(FOLDER_KEY);
		else localStorage.setItem(FOLDER_KEY, id);
	} catch {}
	const url = new URL(window.location.href);
	if (id === "semua") url.searchParams.delete("folder");
	else url.searchParams.set("folder", id);
	window.history.replaceState(null, "", `${url.pathname}${url.search}`);
}
var DaftarAman = class extends import_react.Component {
	state = { pesan: "" };
	static getDerivedStateFromError(err) {
		return { pesan: (err instanceof Error ? err.message : "gagal menggambar kartu").replace(/[\r\n]/g, " ").slice(0, 140) || "gagal menggambar kartu" };
	}
	componentDidUpdate(prev) {
		if (prev.resetKey !== this.props.resetKey && this.state.pesan) this.setState({ pesan: "" });
	}
	render() {
		if (!this.state.pesan) return this.props.children;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-3 rounded-xl bg-bad-bg px-3 py-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm text-bad",
				children: ["Gagal memuat koneksi: ", this.state.pesan]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "tap mt-2 border border-line bg-surface",
				onClick: () => {
					this.setState({ pesan: "" });
					this.props.onRetry();
				},
				children: "Muat ulang"
			})]
		});
	}
};
function KoneksiHome({ role, accounts, akunSiap = true, onAccounts, shopee, galatBaru = 0, onOpenGalat, onGalatDilihat, paksaSaring = null, onPaksaSelesai }) {
	const [folders, setFolders] = (0, import_react.useState)([]);
	const [items, setItems] = (0, import_react.useState)([]);
	const [templates, setTemplates] = (0, import_react.useState)([]);
	const [sheet, setSheet] = (0, import_react.useState)(null);
	const [menu, setMenu] = (0, import_react.useState)(null);
	const [note, setNote] = (0, import_react.useState)({});
	const [busy, setBusy] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)("");
	const [folderMenu, setFolderMenu] = (0, import_react.useState)(null);
	const [rename, setRename] = (0, import_react.useState)(null);
	const [renameNama, setRenameNama] = (0, import_react.useState)("");
	const [hapusFolderTarget, setHapusFolderTarget] = (0, import_react.useState)(null);
	const [buatFolder, setBuatFolder] = (0, import_react.useState)(false);
	const [buatNama, setBuatNama] = (0, import_react.useState)("");
	const [tabFolder, setTabFolder] = (0, import_react.useState)("semua");
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [meta, setMeta] = (0, import_react.useState)(null);
	const [folderNote, setFolderNote] = (0, import_react.useState)("");
	const [folderSiap, setFolderSiap] = (0, import_react.useState)(false);
	const [cekAktif, setCekAktif] = (0, import_react.useState)(false);
	const [cekMenit, setCekMenit] = (0, import_react.useState)(60);
	const [cekNote, setCekNote] = (0, import_react.useState)("");
	const [cekBusy, setCekBusy] = (0, import_react.useState)(false);
	const [cari, setCari] = (0, import_react.useState)("");
	const [saring, setSaring] = (0, import_react.useState)("semua");
	const [urut, setUrut] = (0, import_react.useState)("nama");
	const [buka, setBuka] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const [bukaSemua, setBukaSemua] = (0, import_react.useState)(false);
	const [siapTampil, setSiapTampil] = (0, import_react.useState)(false);
	const [editAkun, setEditAkun] = (0, import_react.useState)(null);
	const [tokenAkun, setTokenAkun] = (0, import_react.useState)("");
	const canWrite = role === "owner" || role === "admin";
	const loadSeq = (0, import_react.useRef)(0);
	const tabAktif = (0, import_react.useRef)(null);
	async function load(overlay) {
		const seq = ++loadSeq.current;
		const stamp = Date.now();
		setFolderNote("");
		let parsedItems = null;
		try {
			const koneksiRes = await api(`/api/koneksi?_=${stamp}`, void 0, 8e3);
			if (seq !== loadSeq.current) return;
			if (!koneksiRes.ok || koneksiRes.body == null) {
				const alasan = koneksiRes.body?.error?.message || (koneksiRes.status ? `HTTP ${koneksiRes.status}` : "tidak ada jawaban");
				setError(`Gagal memuat koneksi: ${alasan}`);
				setFolderSiap(true);
				return;
			}
			const parsed = bacaDaftar(koneksiRes.body);
			parsedItems = applyOverlay(parsed.items, [], overlay).items;
			setMeta(parsed.meta);
			setItems(parsedItems);
			if (parsed.masalah) setError(`Gagal memuat koneksi: ${parsed.masalah}`);
			else if ((parsed.meta?.total ?? 0) > 0 && parsedItems.length === 0) setError("Gagal memuat koneksi: server mengirim data tetapi daftar kosong");
			else setError("");
		} catch (err) {
			if (seq !== loadSeq.current) return;
			setError(`Gagal memuat koneksi: ${alasanJaringan(err)}`);
		} finally {
			if (seq === loadSeq.current) setLoading(false);
		}
		if (seq !== loadSeq.current) return;
		try {
			const folderRes = await api(`/api/folder?_=${stamp}`, void 0, 25e3);
			if (seq !== loadSeq.current) return;
			if (folderRes.ok && Array.isArray(folderRes.body?.items)) {
				const applied = applyOverlay(parsedItems ?? [], folderRes.body.items, overlay);
				setFolders(applied.folders);
				if (overlay && parsedItems) setItems(applied.items);
			} else if (parsedItems) {
				setFolders(folderDariItem(parsedItems));
				setFolderNote("Folder tidak terbaca. Kartu tetap ditampilkan.");
			}
		} catch {
			if (seq === loadSeq.current && parsedItems) {
				setFolders(folderDariItem(parsedItems));
				setFolderNote("Folder tidak terbaca. Kartu tetap ditampilkan.");
			}
		}
		if (seq === loadSeq.current) setFolderSiap(true);
		api(`/api/template-koneksi?_=${stamp}`, void 0, 25e3).then((templateRes) => {
			if (seq !== loadSeq.current) return;
			if (Array.isArray(templateRes?.body?.items)) setTemplates(templateRes.body.items);
		}).catch(() => void 0);
	}
	(0, import_react.useEffect)(() => {
		load();
	}, []);
	(0, import_react.useEffect)(() => {
		if (!loading && akunSiap && folderSiap || error && !loading) setSiapTampil(true);
	}, [
		loading,
		akunSiap,
		folderSiap,
		error
	]);
	(0, import_react.useEffect)(() => {
		if (paksaSaring !== "perlu" && paksaSaring !== "galat") return;
		setSaring(paksaSaring);
		onPaksaSelesai?.();
	}, [paksaSaring]);
	(0, import_react.useEffect)(() => {
		if (!canWrite) return;
		api("/api/pengaturan/cek-otomatis").then((result) => {
			if (!result.ok || !result.body) return;
			if (typeof result.body.aktif === "boolean") setCekAktif(result.body.aktif);
			if (typeof result.body.menit === "number") setCekMenit(result.body.menit);
		});
	}, [canWrite]);
	async function simpanCek(aktif, menit) {
		setCekAktif(aktif);
		setCekMenit(menit);
		const result = await api("/api/pengaturan/cek-otomatis", {
			method: "POST",
			body: JSON.stringify({
				aktif,
				menit
			})
		});
		if (!result.ok) setCekNote(result.body?.error?.message ?? "Gagal menyimpan cek otomatis");
		else setCekNote("");
	}
	async function cekSemua() {
		if (cekBusy) return;
		setCekBusy(true);
		setCekNote("");
		try {
			const result = await api("/api/cek-semua", {
				method: "POST",
				body: "{}"
			}, 12e4);
			if (!result.ok) {
				setCekNote(result.body?.error?.message ?? "Cek gagal");
				return;
			}
			const n = typeof result.body?.dicek === "number" ? result.body.dicek : 0;
			setCekNote(`${n} kartu dicek.`);
			await load();
			onAccounts();
		} catch (err) {
			setCekNote(alasanJaringan(err) === "waktu habis" ? "Waktu habis" : "Cek gagal");
		} finally {
			setCekBusy(false);
		}
	}
	async function ubahInterval(id, menit) {
		const result = await api(`/api/koneksi/${id}/interval`, {
			method: "POST",
			body: JSON.stringify({ menit })
		});
		if (!result.ok) setNote((prev) => ({
			...prev,
			[id]: result.body?.error?.message ?? "Gagal menyimpan interval"
		}));
		else setItems((prev) => prev.map((item) => item.id === id ? {
			...item,
			intervalCekMenit: menit
		} : item));
	}
	function bukaTambah(id, event) {
		event.preventDefault();
		event.stopPropagation();
		setSheet(id);
	}
	async function cek(id) {
		if (busy) return;
		setBusy(id);
		setNote((prev) => {
			if (!prev[id]) return prev;
			const next = { ...prev };
			delete next[id];
			return next;
		});
		try {
			const result = await api(`/api/koneksi/${id}/cek`, { method: "POST" });
			const body = result.body;
			const status = typeof body?.status === "string" ? body.status : typeof body?.item?.status === "string" ? body.item.status : "";
			const dicekPada = typeof body?.dicekPada === "string" ? body.dicekPada : typeof body?.dicek_pada === "string" ? body.dicek_pada : typeof body?.item?.dicekPada === "string" ? body.item.dicekPada : (/* @__PURE__ */ new Date()).toISOString();
			const errorTerakhir = typeof body?.errorTerakhir === "string" ? body.errorTerakhir : null;
			if (!result.ok) {
				const code = body?.error?.code ?? "";
				if (code === "SOURCE_UNAVAILABLE" || /^SOURCE_HTTP_5\d\d$/.test(code)) setItems((prev) => prev.map((item) => item.id === id ? {
					...item,
					errorTerakhir: code
				} : item));
				else {
					const message = code === "RATE_LIMITED" ? body?.error?.message?.includes("Batas 20") ? body.error.message : "Batas 20 cek per jam tercapai. Coba lagi nanti." : code === "FORBIDDEN" ? body?.error?.message || "Kamu tidak punya akses" : body?.error?.message ?? "Cek gagal";
					setNote((prev) => ({
						...prev,
						[id]: message
					}));
				}
			}
			const patch = result.ok && status ? {
				id,
				status,
				dicekPada,
				errorTerakhir
			} : null;
			await load(patch ? { upsert: patch } : void 0);
			if (patch) {
				setError("");
				setItems((prev) => prev.map((item) => item.id === id ? {
					...item,
					status: patch.status,
					dicekPada: patch.dicekPada,
					errorTerakhir: patch.errorTerakhir
				} : item));
			}
		} catch {
			setNote((prev) => ({
				...prev,
				[id]: "Cek gagal"
			}));
		}
		setBusy(null);
	}
	async function hapus(id) {
		if (!confirm("Hapus koneksi ini?")) return;
		setBusy(id);
		const result = await api(`/api/koneksi/${id}`, { method: "DELETE" });
		setMenu(null);
		await load(result.ok ? { removeId: id } : void 0);
		setBusy(null);
	}
	async function hapusFolder(folder) {
		const result = await api(`/api/folder/${folder.id}`, { method: "DELETE" });
		setHapusFolderTarget(null);
		setFolderMenu(null);
		await load(result.ok ? { removeFolderId: folder.id } : void 0);
	}
	async function simpanNama() {
		if (!rename) return;
		const result = await api(`/api/folder/${rename.id}`, {
			method: "PATCH",
			body: JSON.stringify({ nama: renameNama })
		});
		if (!result.ok) {
			setError(result.body?.error?.message ?? "Gagal mengganti nama folder.");
			return;
		}
		setRename(null);
		setFolderMenu(null);
		await load();
	}
	async function simpanFolder() {
		const nama = buatNama.trim();
		if (!nama) return;
		const result = await api("/api/folder", {
			method: "POST",
			body: JSON.stringify({ nama })
		});
		if (!result.ok) {
			setError(result.body?.error?.message ?? "Gagal membuat folder.");
			return;
		}
		setBuatFolder(false);
		setBuatNama("");
		const id = typeof result.body?.item?.id === "string" ? result.body.item.id : "";
		await load();
		if (id) pilihFolder(id);
	}
	async function geserKartu(id, arah) {
		const result = await api(`/api/koneksi/${id}`, {
			method: "PATCH",
			body: JSON.stringify({ arah })
		});
		if (!result.ok) setNote((prev) => ({
			...prev,
			[id]: result.body?.error?.message ?? "Gagal mengurutkan"
		}));
		else await load();
	}
	async function geserTab(arah) {
		if (!tabFolder || tabFolder === "semua" || tabFolder === "tanpa") return;
		const result = await api(`/api/folder/${tabFolder}`, {
			method: "PATCH",
			body: JSON.stringify({ arah })
		});
		if (!result.ok) setError(result.body?.error?.message ?? "Gagal mengurutkan folder.");
		else await load();
	}
	function pilihFolder(id) {
		setTabFolder(id);
		setFolderMenu(null);
		simpanPilihanFolder(id);
	}
	async function setTulis(item) {
		const result = await api(`/api/koneksi/${item.id}`, {
			method: "PATCH",
			body: JSON.stringify({ bolehTulis: !item.bolehTulis })
		});
		if (!result.ok) setNote((prev) => ({
			...prev,
			[item.id]: result.body?.error?.message ?? "Gagal mengubah izin tulis"
		}));
		setMenu(null);
		await load(result.ok ? { upsert: savedItem(result.body) ?? {
			id: item.id,
			bolehTulis: !item.bolehTulis
		} } : void 0);
	}
	const akunHidup = accounts.filter((item) => item.tokenStatus !== "dihapus");
	const aff = folders.find((item) => item.nama.trim().toLowerCase() === "affiliate") ?? folders.find((item) => item.nama.trim().toLowerCase().startsWith("affiliate")) ?? null;
	function folderAda(id) {
		return Boolean(id) && folders.some((folder) => folder.id === id);
	}
	function shopeeDi(folderId, akun) {
		if (folderId === "semua") return true;
		if (aff && folderId === aff.id && (!akun.folderId || akun.folderId === aff.id)) return true;
		if (folderId === "tanpa") {
			if (aff && (!akun.folderId || akun.folderId === aff.id)) return false;
			return !folderAda(akun.folderId);
		}
		return akun.folderId === folderId;
	}
	function perluStatus(status) {
		return status === "kedaluwarsa" || status === "invalid";
	}
	const perlu = [...items.filter((item) => perluStatus(item.status)).map((item) => item.nama), ...akunHidup.filter((item) => perluStatus(item.tokenStatus)).map((item) => item.label)].length;
	const totalKartu = items.length + akunHidup.length;
	const aktif = items.filter((item) => item.status === "valid").length + akunHidup.filter((item) => item.tokenStatus === "valid").length;
	const galat = items.filter((item) => item.status === "error" && !gangguanPenyedia(item.errorTerakhir)).length + akunHidup.filter((item) => item.tokenStatus === "error").length;
	const belum = Math.max(0, totalKartu - aktif - perlu - galat);
	const folderGroups = folders.slice().sort((a, b) => a.urutan - b.urutan || a.nama.localeCompare(b.nama, "id")).map((folder) => ({
		...folder,
		items: items.filter((item) => item.folderId === folder.id)
	}));
	const tanpaItems = items.filter((item) => !item.folderId);
	const tabs = [
		{
			id: "semua",
			nama: "Semua",
			urutan: -1,
			jumlahKoneksi: items.length,
			items
		},
		...folderGroups,
		...tanpaItems.length > 0 || akunHidup.some((item) => shopeeDi("tanpa", item)) ? [{
			id: "tanpa",
			nama: "Tanpa folder",
			urutan: 1e4,
			jumlahKoneksi: tanpaItems.length,
			items: tanpaItems
		}] : []
	];
	const active = tabs.find((folder) => folder.id === tabFolder) ?? tabs[0] ?? null;
	const layarKosong = !loading && !error && (meta?.total ?? 0) > 0 && items.length === 0 && akunHidup.length === 0;
	function barisFolder(folderId, daftar) {
		const koneksi = daftar.map((item) => ({
			id: item.id,
			jenis: "koneksi",
			nama: item.nama,
			status: item.status,
			cek: item.dicekPada,
			kode: item.errorTerakhir,
			koneksi: item
		}));
		const akun = akunHidup.filter((item) => shopeeDi(folderId, item)).map((item) => ({
			id: item.id,
			jenis: "shopee",
			nama: item.label,
			status: item.tokenStatus,
			cek: item.tokenCheckedAt ?? null,
			kode: item.lastErrorCode ?? null,
			akun: item
		}));
		return [...koneksi, ...akun];
	}
	function saringBaris(rows) {
		const q = cari.trim().toLowerCase();
		const next = rows.filter((row) => {
			if (q && !row.nama.toLowerCase().includes(q)) return false;
			if (saring === "semua") return true;
			if (gangguanPenyedia(row.kode)) return false;
			return golongan(row.status, row.kode) === saring;
		});
		const rank = (status) => status === "valid" ? 0 : status === "error" ? 1 : status === "kedaluwarsa" || status === "invalid" ? 2 : 3;
		next.sort((a, b) => {
			if (urut === "cek") return (b.cek ?? "").localeCompare(a.cek ?? "");
			if (urut === "status") return rank(a.status) - rank(b.status) || a.nama.localeCompare(b.nama, "id");
			return a.nama.localeCompare(b.nama, "id");
		});
		return next;
	}
	const dasar = active ? barisFolder(active.id, active.items).filter((row) => !cari.trim() || row.nama.toLowerCase().includes(cari.trim().toLowerCase())) : [];
	const activeRows = active ? saringBaris(barisFolder(active.id, active.items)) : [];
	const jumlahTab = (folder) => {
		const rows = barisFolder(folder.id, folder.items);
		return folder.id === active?.id ? saringBaris(rows).length : rows.length;
	};
	const hitungChip = (key) => key === "semua" ? dasar.length : dasar.filter((row) => !gangguanPenyedia(row.kode) && golongan(row.status, row.kode) === key).length;
	const memuat = !siapTampil;
	const terbuka = (id) => bukaSemua || buka.has(id);
	function bukaKartu(id) {
		setBuka((prev) => {
			const next = bukaSemua ? new Set(activeRows.map((row) => row.id)) : new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
		if (bukaSemua) setBukaSemua(false);
	}
	async function cekAkun(id) {
		if (busy) return;
		setBusy(id);
		try {
			const pesan = gagalPanggil(await akunCek({ data: id }));
			if (pesan) setNote((prev) => ({
				...prev,
				[id]: pesan
			}));
			onAccounts();
		} catch {
			setNote((prev) => ({
				...prev,
				[id]: "Cek gagal"
			}));
		} finally {
			setBusy(null);
		}
	}
	async function simpanTokenAkun(id) {
		const pesan = gagalPanggil(await akunUpdate({ data: {
			id,
			token: tokenAkun || void 0
		} }));
		if (pesan) setNote((prev) => ({
			...prev,
			[id]: pesan
		}));
		else {
			setEditAkun(null);
			setTokenAkun("");
			onAccounts();
		}
	}
	async function hapusAkun(id) {
		if (!confirm("Hapus akun ini?")) return;
		const pesan = gagalPanggil(await akunDelete({ data: id }));
		if (pesan) setNote((prev) => ({
			...prev,
			[id]: pesan
		}));
		else onAccounts();
	}
	(0, import_react.useEffect)(() => {
		if (loading || !folderSiap) return;
		const saved = bacaFolderTersimpan();
		const known = /* @__PURE__ */ new Set(["semua", ...folders.map((folder) => folder.id)]);
		if (items.some((item) => !item.folderId)) known.add("tanpa");
		if (saved && !known.has(saved)) {
			setTabFolder("semua");
			simpanPilihanFolder("semua");
			return;
		}
		if (saved && saved !== tabFolder && known.has(saved)) setTabFolder(saved);
	}, [
		loading,
		folderSiap,
		folders,
		items,
		tabFolder
	]);
	(0, import_react.useEffect)(() => {
		const el = tabAktif.current;
		const parent = el?.parentElement;
		if (!el || !parent) return;
		const pad = 12;
		const start = el.offsetLeft - pad;
		const end = el.offsetLeft + el.offsetWidth + pad;
		if (start < parent.scrollLeft) parent.scrollTo({ left: Math.max(0, start) });
		else if (end > parent.scrollLeft + parent.clientWidth) parent.scrollTo({ left: Math.max(0, end - parent.clientWidth) });
	}, [
		tabFolder,
		active?.id,
		siapTampil
	]);
	const folderBisaAtur = Boolean(active && active.id !== "semua" && active.id !== "tanpa");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-w-0 max-w-full",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "mb-5 flex items-start justify-between gap-4 pt-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] font-bold uppercase tracking-[0.16em] text-accent",
						children: "Pusat aktivitas"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-1 text-[26px] font-extrabold leading-tight min-[480px]:text-[30px]",
						children: "Koneksi Anda"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: "Pantau kesehatan seluruh sumber data dalam satu tempat."
					})
				] }), canWrite && active ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-white shadow-[0_8px_20px_rgba(94,57,32,0.24)]",
					"aria-label": "Tambah koneksi",
					onClick: (event) => bukaTambah(active.id === "semua" || active.id === "tanpa" ? "tanpa" : active.id, event),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
						size: 20,
						strokeWidth: 2.5,
						"aria-hidden": true
					})
				}) : null]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "mb-5 grid grid-cols-2 gap-2.5 min-[700px]:grid-cols-4",
				"aria-label": "Ringkasan koneksi",
				children: [
					{
						label: "Total koneksi",
						nilai: totalKartu,
						Icon: Database,
						tone: "bg-[var(--color-warn-bg)] text-accent"
					},
					{
						label: "Aktif",
						nilai: aktif,
						Icon: Wifi,
						tone: "bg-ok-bg text-ok"
					},
					{
						label: "Perlu kunci",
						nilai: perlu,
						Icon: KeyRound,
						tone: "bg-wait-bg text-wait"
					},
					{
						label: "Perlu ditinjau",
						nilai: galat + belum,
						Icon: CircleAlert,
						tone: galat ? "bg-bad-bg text-bad" : "bg-wait-bg text-wait"
					}
				].map(({ label, nilai, Icon, tone }) => {
					const saringKe = label === "Perlu kunci" ? "perlu" : label === "Perlu ditinjau" ? "galat" : null;
					const isi = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `grid size-9 place-items-center rounded-xl ${tone}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
								size: 18,
								"aria-hidden": true
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "nums mt-3 text-2xl font-extrabold leading-none",
							children: memuat ? "—" : nilai
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1.5 text-xs font-semibold text-muted",
							children: label
						})
					] });
					return saringKe ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: `row-card p-3.5 text-left min-[480px]:p-4 ${saring === saringKe ? "ring-2 ring-accent" : ""}`,
						onClick: () => setSaring(saringKe),
						children: isi
					}, label) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("article", {
						className: "row-card p-3.5 min-[480px]:p-4",
						children: isi
					}, label);
				})
			}),
			galatBaru > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 flex items-center gap-3 rounded-2xl border border-bad/15 bg-bad-bg p-3.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid size-10 shrink-0 place-items-center rounded-xl bg-white text-bad",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
							size: 19,
							"aria-hidden": true
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm font-bold text-bad",
							children: [galatBaru, " eror baru"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "text-left text-xs font-semibold text-muted underline decoration-line underline-offset-2",
							onClick: () => onGalatDilihat?.(),
							children: "Tandai sudah dilihat"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex shrink-0 gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "padat border border-bad/20 bg-white text-bad",
							onClick: () => setSaring("galat"),
							children: "Saring"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "padat bg-bad text-white",
							onClick: () => onOpenGalat?.(),
							children: "Lihat"
						})]
					})
				]
			}) : null,
			memuat ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid gap-3 min-[700px]:grid-cols-2",
				"aria-busy": "true",
				children: Array.from({ length: 4 }, (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "row-card flex items-center gap-3 p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "size-12 animate-pulse rounded-2xl bg-line/70" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3 w-2/5 animate-pulse rounded bg-line/70" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-3 h-2.5 w-3/5 animate-pulse rounded bg-line/60" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-8 w-14 animate-pulse rounded-lg bg-line/60" })
					]
				}, i))
			}) : null,
			error || layarKosong ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-3 rounded-xl bg-bad-bg px-3 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-bad",
					children: error || "Gagal memuat koneksi: server mengirim data tetapi daftar kosong"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "tap mt-2 border border-line bg-surface",
					onClick: () => void load(),
					children: "Muat ulang"
				})]
			}) : null,
			folderNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-4 text-sm text-muted",
				children: folderNote
			}) : null,
			!memuat && !error && totalKartu === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "row-card mb-5 grid justify-items-center px-5 py-10 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid size-14 place-items-center rounded-2xl bg-[var(--color-warn-bg)] text-accent",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Database, {
							size: 25,
							"aria-hidden": true
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-4 text-lg font-bold",
						children: "Belum ada koneksi"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 max-w-xs text-sm text-muted",
						children: "Tambahkan sumber data pertama untuk mulai memantau status dan menarik laporan."
					}),
					canWrite && active ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "tap mt-5 gap-2 bg-accent text-white",
						onClick: (event) => bukaTambah("tanpa", event),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
							size: 17,
							"aria-hidden": true
						}), "Tambah koneksi"]
					}) : null
				]
			}) : null,
			!memuat && !(error && totalKartu === 0) && !layarKosong ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "row-card mb-4 min-w-0 p-3.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-3 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-bold",
							children: "Kelola koneksi"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: "Pilih folder atau cari sumber data."
						})] }), canWrite ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Menu folder",
							className: "grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-surface text-lg font-semibold",
							onClick: () => setFolderMenu(folderMenu ? null : active?.id ?? "semua"),
							children: "⋯"
						}) : null]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "folder-scroll -mx-3 flex min-w-0 flex-1 gap-2 overflow-x-auto px-3 pb-1",
							children: tabs.map((folder) => {
								const on = active?.id === folder.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									title: folder.nama,
									ref: on ? tabAktif : void 0,
									style: {
										maxWidth: "none",
										flex: "none"
									},
									className: `padat shrink-0 rounded-full border px-3 ${on ? "border-accent bg-accent text-accent-ink" : "border-line bg-bg text-ink"}`,
									onClick: () => pilihFolder(folder.id),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: folder.nama }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AngkaChip, {
										nilai: jumlahTab(folder),
										aktif: on
									})]
								}, folder.id);
							})
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative mt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
							className: "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted",
							size: 17,
							"aria-hidden": true
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: cari,
							onChange: (event) => setCari(event.target.value),
							placeholder: "Cari koneksi atau akun",
							className: "field min-w-0 flex-1 pl-10",
							"aria-label": "Cari koneksi atau akun"
						})]
					}),
					folderMenu ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 grid w-full gap-1 rounded-xl border border-line bg-surface p-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "tap w-full justify-start",
								onClick: () => {
									setFolderMenu(null);
									setBuatFolder(true);
								},
								children: "Tambah folder"
							}),
							folderBisaAtur ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "tap w-full justify-start",
								onClick: () => {
									if (!active) return;
									setRename({
										id: active.id,
										nama: active.nama,
										urutan: active.urutan,
										jumlahKoneksi: active.items.length
									});
									setRenameNama(active.nama);
									setFolderMenu(null);
								},
								children: "Ganti nama"
							}) : null,
							folderBisaAtur ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "tap w-full justify-start text-bad",
								onClick: () => {
									if (!active) return;
									setHapusFolderTarget({
										id: active.id,
										nama: active.nama,
										urutan: active.urutan,
										jumlahKoneksi: active.items.length
									});
									setFolderMenu(null);
								},
								children: "Hapus"
							}) : null,
							folderBisaAtur ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "px-3 pt-1 text-[13px] text-muted",
									children: "Urutkan"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "tap w-full justify-start",
									onClick: () => {
										setFolderMenu(null);
										geserTab("naik");
									},
									children: "Naik"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "tap w-full justify-start",
									onClick: () => {
										setFolderMenu(null);
										geserTab("turun");
									},
									children: "Turun"
								})
							] }) : null
						]
					}) : null
				]
			}) : null,
			!memuat && active ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-[3.75rem] z-20 -mx-3.5 mb-4 border-y border-line bg-bg/95 px-3.5 py-2.5 backdrop-blur-xl min-[480px]:-mx-5 min-[480px]:px-5 min-[960px]:top-0 min-[960px]:-mx-8 min-[960px]:px-8",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-2 overflow-x-auto pb-0.5",
					children: [
						["semua", "Semua"],
						["valid", "Valid"],
						["perlu", "Perlu kunci baru"],
						["galat", "Eror"],
						["belum", "Belum dicek"]
					].map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: `padat shrink-0 rounded-full px-3 ${saring === key ? "bg-accent text-accent-ink" : "border border-line bg-surface"}`,
						onClick: () => setSaring(key),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AngkaChip, {
							nilai: hitungChip(key),
							aktif: saring === key
						})]
					}, key))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2.5 flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: urut,
						onChange: (event) => setUrut(event.target.value),
						className: "pilih-padat",
						"aria-label": "Urutkan",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "nama",
								children: "Nama"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "cek",
								children: "Cek terakhir"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "status",
								children: "Status"
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "padat shrink-0 border border-line bg-surface",
						onClick: () => {
							setBukaSemua((on) => !on);
							setBuka(/* @__PURE__ */ new Set());
						},
						children: bukaSemua ? "Lipat" : "Buka"
					})]
				})]
			}) : null,
			canWrite ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-3 flex flex-wrap items-center gap-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: cekBusy,
						className: "padat bg-ink text-surface disabled:opacity-60",
						onClick: () => void cekSemua(),
						children: cekBusy ? "Mengecek…" : "Cek token"
					}),
					active && active.id !== "tanpa" && (0, import_react.isValidElement)(shopee) ? (0, import_react.cloneElement)(shopee, {
						bebas: Boolean(active && active.id !== "semua" && active.id !== "tanpa" && active.id !== aff?.id),
						saringan: !active || active.id === "semua" ? { mode: "semua" } : {
							mode: "folder",
							id: active.id,
							ikutNull: Boolean(aff && active.id === aff.id),
							form: true
						},
						folders,
						bolehPindah: false,
						sembunyiDaftar: true,
						onPindah: onAccounts
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", {
						className: "min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", {
								className: "padat cursor-pointer border border-line bg-surface",
								children: "Jadwal"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1.5 flex flex-wrap items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-1.5 text-[13px] font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: cekAktif,
										onChange: (event) => void simpanCek(event.target.checked, cekMenit)
									}), "Nyalakan"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: cekMenit,
									onChange: (event) => void simpanCek(cekAktif, Number(event.target.value)),
									className: "pilih-padat",
									"aria-label": "Interval cek",
									children: INTERVAL_LABEL.map(([menit, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: menit,
										children: label
									}, menit))
								})]
							}),
							cekNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-[13px] text-muted",
								children: cekNote
							}) : null
						]
					})
				]
			}) : null,
			!memuat && !(error && totalKartu === 0) && !layarKosong && active ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DaftarAman, {
				resetKey: `${active.id}:${activeRows.map((row) => row.id).join(",")}`,
				onRetry: () => void load(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "mb-4 grid min-w-0 gap-3 min-[760px]:grid-cols-2",
					children: [activeRows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "row-card col-span-full grid justify-items-center px-5 py-9 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid size-12 place-items-center rounded-2xl bg-wait-bg text-wait",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
									size: 21,
									"aria-hidden": true
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "mt-3 font-bold",
								children: "Tidak ada hasil"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm text-muted",
								children: cari.trim() || saring !== "semua" ? "Coba ubah kata pencarian atau filter status." : active.id === "tanpa" ? "Tidak ada koneksi di luar folder." : "Belum ada koneksi di folder ini."
							})
						]
					}) : null, activeRows.map((row) => {
						if (row.jenis === "shopee" && row.akun) {
							const akun = row.akun;
							const mark = badge$1(akun.tokenStatus);
							const bukaIni = terbuka(akun.id);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: "row-card min-w-0 overflow-hidden p-4 transition-shadow hover:shadow-[0_8px_24px_rgba(44,33,27,0.08)]",
								onClick: () => bukaKartu(akun.id),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex min-w-0 items-center gap-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--color-warn-bg)] text-accent",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingBag, {
													size: 21,
													strokeWidth: 2,
													"aria-hidden": true
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0 flex-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "truncate font-bold",
													children: akun.label
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-0.5 truncate text-xs text-muted",
													children: [
														akun.situs && !/shopee\.co\.id$/i.test(akun.situs) ? akun.situs : "Shopee",
														" · Dicek ",
														when$1(akun.tokenCheckedAt ?? null),
														" WIB"
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
												size: 18,
												className: `shrink-0 text-muted transition-transform ${bukaIni ? "rotate-180" : ""}`,
												"aria-hidden": true
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-3 flex items-center justify-between gap-2 border-t border-line pt-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex items-center gap-1.5 rounded-full px-2.5 text-[12px] font-bold leading-7 ${mark.className}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-1.5 rounded-full bg-current" }), mark.text]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex shrink-0 gap-1",
											onClick: (event) => event.stopPropagation(),
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: !canWrite || busy === akun.id,
												className: "padat shrink-0 gap-1.5 bg-accent px-3 text-accent-ink disabled:opacity-60",
												onClick: () => void cekAkun(akun.id),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, {
													size: 14,
													"aria-hidden": true
												}), busy === akun.id ? "Mengecek" : "Cek status"]
											})
										})]
									}),
									note[akun.id] ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 rounded-xl bg-bad-bg px-3 py-2 text-sm text-bad",
										children: note[akun.id]
									}) : null,
									bukaIni ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-3",
										onClick: (event) => event.stopPropagation(),
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[13px] text-muted",
												children: [
													"Token ••••",
													akun.tokenHint ?? "",
													" · Tarik: ",
													when$1(akun.lastPullAt ?? null)
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusDurasi, {
												baris: akun.barisStatus,
												titik: akun.titik14,
												uptime: akun.uptime30
											}),
											canWrite ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IntervalPilih, {
												value: akun.intervalCekMenit,
												onChange: (menit) => {
													fetch(`/api/akun/${akun.id}/interval`, {
														method: "POST",
														headers: { "content-type": "application/json" },
														body: JSON.stringify({ menit })
													}).then(() => onAccounts());
												}
											}) : null,
											canWrite && folders.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "mt-2 block text-[13px] text-muted",
												children: ["Folder", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
													className: "field mt-1",
													value: akun.folderId ?? aff?.id ?? "",
													onChange: (event) => {
														fetch(`/api/akun-shopee/${akun.id}/folder`, {
															method: "PATCH",
															headers: { "content-type": "application/json" },
															body: JSON.stringify({ folderId: event.target.value || null })
														}).then(() => onAccounts());
													},
													children: [aff ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "",
														children: "Tanpa folder"
													}), folders.map((folder) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: folder.id,
														children: folder.nama
													}, folder.id))]
												})]
											}) : null,
											editAkun === akun.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
													value: tokenAkun,
													onChange: (event) => setTokenAkun(event.target.value),
													placeholder: "Token baru",
													rows: 3,
													className: "field token-mask"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "mt-2 flex gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														className: "padat bg-accent text-accent-ink",
														onClick: () => void simpanTokenAkun(akun.id),
														children: "Simpan"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														className: "padat border border-line",
														onClick: () => setEditAkun(null),
														children: "Batal"
													})]
												})]
											}) : canWrite ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-2 flex flex-wrap gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													className: "padat border border-line bg-surface",
													onClick: () => {
														setEditAkun(akun.id);
														setTokenAkun("");
													},
													children: "Ganti token"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													className: "padat border border-bad text-bad",
													onClick: () => void hapusAkun(akun.id),
													children: "Hapus"
												})]
											}) : null
										]
									}) : null
								]
							}, `shopee:${akun.id}`);
						}
						const item = row.koneksi;
						if (!item) return null;
						const mark = badge$1(item.status, item.errorTerakhir);
						const bukaIni = terbuka(item.id);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "row-card min-w-0 overflow-hidden p-4 transition-shadow hover:shadow-[0_8px_24px_rgba(44,33,27,0.08)]",
							onClick: () => bukaKartu(item.id),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex min-w-0 items-center gap-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--color-warn-bg)] text-accent",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Database, {
												size: 21,
												strokeWidth: 2,
												"aria-hidden": true
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "truncate font-bold",
												children: item.nama
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "mt-0.5 truncate text-xs text-muted",
												children: [
													item.jenis,
													" · Dicek ",
													when$1(item.dicekPada),
													" WIB"
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
											size: 18,
											className: `shrink-0 text-muted transition-transform ${bukaIni ? "rotate-180" : ""}`,
											"aria-hidden": true
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-3 flex items-center justify-between gap-2 border-t border-line pt-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `inline-flex items-center gap-1.5 rounded-full px-2.5 text-[12px] font-bold leading-7 ${mark.className}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-1.5 rounded-full bg-current" }), mark.text]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: !canWrite || busy === item.id,
										className: "padat shrink-0 gap-1.5 bg-accent px-3 text-accent-ink disabled:opacity-60",
										onClick: (event) => {
											event.stopPropagation();
											cek(item.id);
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, {
											size: 14,
											"aria-hidden": true
										}), busy === item.id ? "Mengecek" : "Cek status"]
									})]
								}),
								note[item.id] ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 rounded-xl bg-bad-bg px-3 py-2 text-sm text-bad",
									children: note[item.id]
								}) : null,
								gangguanPenyedia(item.errorTerakhir) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 rounded-xl bg-warn-bg px-3 py-2 text-sm text-warn",
									children: "Penyedia sedang gangguan, bukan masalah kunci; dicek ulang otomatis"
								}) : null,
								item.errorTerakhir === "SOURCE_AUTH_FAILED" || item.status === "kedaluwarsa" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-2 flex flex-wrap items-center gap-2",
									children: [item.errorTerakhir === "SOURCE_AUTH_FAILED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-bad",
										children: "Kunci ditolak; ganti kunci"
									}) : null, canWrite ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										className: "padat border border-line bg-surface",
										onClick: (event) => {
											event.stopPropagation();
											setSheet(item.caraKunci === "login" ? `masuk:${item.id}` : `kunci:${item.id}`);
										},
										children: "Ganti kunci"
									}) : null]
								}) : null,
								bukaIni ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-3",
									onClick: (event) => event.stopPropagation(),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-[13px] text-muted wrap-anywhere",
											children: item.host
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-mono text-[13px] text-muted",
											children: ["••••", item.kunciHint]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusDurasi, {
											baris: item.barisStatus,
											titik: item.titik14,
											uptime: item.uptime30
										}),
										canWrite ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IntervalPilih, {
											value: item.intervalCekMenit,
											onChange: (menit) => void ubahInterval(item.id, menit)
										}) : null,
										item.status === "error" && item.errorTerakhir ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-[13px] text-bad wrap-anywhere",
											children: item.errorTerakhir
										}) : null,
										canWrite ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-2 grid grid-cols-3 gap-1.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													className: "padat border border-line bg-surface",
													onClick: () => void geserKartu(item.id, "naik"),
													children: "Naik"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													className: "padat border border-line bg-surface",
													onClick: () => void geserKartu(item.id, "turun"),
													children: "Turun"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													className: "padat border border-line bg-surface",
													onClick: () => setSheet(item.caraKunci === "login" ? `masuk:${item.id}` : `kunci:${item.id}`),
													children: item.caraKunci === "login" ? "Masuk" : "Kunci"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													className: "padat border border-line bg-surface",
													onClick: () => setSheet(`pindah:${item.id}`),
													children: "Folder"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													className: "padat border border-line bg-surface",
													onClick: () => void setTulis(item),
													children: item.bolehTulis ? "Cabut tulis" : "Izinkan"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													className: "padat border border-bad text-bad",
													onClick: () => void hapus(item.id),
													children: "Hapus"
												})
											]
										}) : null
									]
								}) : null
							]
						}, `koneksi:${item.id}`);
					})]
				})
			}) : null,
			sheet ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TambahSheet, {
				folderId: sheet,
				folders,
				templates,
				onClose: () => setSheet(null),
				onSaved: async (item) => {
					await load(item ? { upsert: item } : void 0);
					setSheet(null);
				}
			}) : null,
			rename ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-[70] grid place-items-end bg-[#21170f]/50 backdrop-blur-sm min-[960px]:place-items-center min-[960px]:p-5",
				onClick: () => setRename(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "row-card w-full max-w-sm rounded-b-none rounded-t-[1.5rem] p-5 min-[960px]:rounded-[1.25rem]",
					onClick: (event) => event.stopPropagation(),
					onSubmit: (event) => {
						event.preventDefault();
						simpanNama();
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto mb-4 h-1 w-10 rounded-full bg-line min-[960px]:hidden" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-2xl font-bold",
							children: "Ganti nama folder"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: renameNama,
							onChange: (event) => setRenameNama(event.target.value),
							className: "field mt-3",
							maxLength: 40,
							required: true
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 grid grid-cols-2 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "tap border border-line",
								onClick: () => setRename(null),
								children: "Batal"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "tap bg-accent text-white",
								children: "Simpan"
							})]
						})
					]
				})
			}) : null,
			buatFolder ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-[70] grid place-items-end bg-[#21170f]/50 backdrop-blur-sm min-[960px]:place-items-center min-[960px]:p-5",
				onClick: () => setBuatFolder(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "row-card w-full max-w-sm rounded-b-none rounded-t-[1.5rem] p-5 min-[960px]:rounded-[1.25rem]",
					onClick: (event) => event.stopPropagation(),
					onSubmit: (event) => {
						event.preventDefault();
						simpanFolder();
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto mb-4 h-1 w-10 rounded-full bg-line min-[960px]:hidden" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-2xl font-bold",
							children: "Tambah folder"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: buatNama,
							onChange: (event) => setBuatNama(event.target.value),
							className: "field mt-3",
							maxLength: 40,
							required: true
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 grid grid-cols-2 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "tap border border-line",
								onClick: () => setBuatFolder(false),
								children: "Batal"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "tap bg-accent text-white",
								children: "Simpan"
							})]
						})
					]
				})
			}) : null,
			hapusFolderTarget ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-[70] grid place-items-end bg-[#21170f]/50 backdrop-blur-sm min-[960px]:place-items-center min-[960px]:p-5",
				onClick: () => setHapusFolderTarget(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "row-card w-full max-w-sm rounded-b-none rounded-t-[1.5rem] p-5 min-[960px]:rounded-[1.25rem]",
					onClick: (event) => event.stopPropagation(),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto mb-4 h-1 w-10 rounded-full bg-line min-[960px]:hidden" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "break-words text-2xl font-bold",
							children: [
								"Hapus folder \"",
								hapusFolderTarget.nama,
								"\"?"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm",
							children: "Koneksi di dalamnya akan pindah ke \"Tanpa folder\". Folder ini dihapus."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 grid grid-cols-2 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "tap border border-line",
								onClick: () => setHapusFolderTarget(null),
								children: "Batal"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "tap bg-bad text-white",
								onClick: () => void hapusFolder(hapusFolderTarget),
								children: "Hapus folder"
							})]
						})
					]
				})
			}) : null
		]
	});
}
function mapSaveError(body) {
	const err = body?.error;
	if (!err) return { form: "Gagal menyimpan" };
	if (err.code === "FORBIDDEN") return { form: err.message || "Kamu tidak punya akses" };
	if (err.code === "RATE_LIMITED") return { form: err.message || "Terlalu banyak permintaan. Coba lagi nanti." };
	const fields = { ...err.fields ?? {} };
	if (err.code === "KONEKSI_NAMA_DIPAKAI") fields.nama = fields.nama || err.message || "Nama koneksi sudah dipakai.";
	if (err.code === "FOLDER_TIDAK_ADA") fields.folderId = fields.folderId || err.message || "Folder tidak ditemukan.";
	if (err.code === "KONEKSI_HOST_DITOLAK") fields.baseUrl = fields.baseUrl || err.message || "Alamat API ditolak.";
	if (err.code === "KONEKSI_PATH_DITOLAK" && !fields.pathDiizinkan && !fields.pathCek) fields.pathDiizinkan = err.message || "Path tidak diizinkan untuk koneksi ini.";
	if (!Object.keys(fields).length) fields.form = err.message || "Gagal menyimpan";
	return fields;
}
function Field({ label, error, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "mt-3 grid min-w-0 gap-1 text-sm",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: label
			}),
			children,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm text-bad",
				children: error
			}) : null
		]
	});
}
function TambahSheet({ folderId, folders, templates, onClose, onSaved }) {
	const choices = templates.filter((item) => item.jenis !== "shopee");
	const [jenis, setJenis] = (0, import_react.useState)(() => choices.find((item) => item.aktif)?.jenis ?? "clickadu");
	const [nama, setNama] = (0, import_react.useState)("");
	const [baseUrl, setBaseUrl] = (0, import_react.useState)("");
	const [cara, setCara] = (0, import_react.useState)("header");
	const [namaParam, setNamaParam] = (0, import_react.useState)("");
	const [paths, setPaths] = (0, import_react.useState)("");
	const [pathCek, setPathCek] = (0, import_react.useState)("");
	const [kunci, setKunci] = (0, import_react.useState)("");
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [loginPath, setLoginPath] = (0, import_react.useState)("");
	const [folder, setFolder] = (0, import_react.useState)(folderId.startsWith("kunci:") || folderId.startsWith("masuk:") || folderId.startsWith("pindah:") || folderId === "tanpa" ? "" : folderId);
	const [fields, setFields] = (0, import_react.useState)({});
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [armed, setArmed] = (0, import_react.useState)(false);
	const shellRef = (0, import_react.useRef)(null);
	const ganti = folderId.startsWith("kunci:") ? folderId.slice(6) : "";
	const masuk = folderId.startsWith("masuk:") ? folderId.slice(6) : "";
	const pindah = folderId.startsWith("pindah:") ? folderId.slice(7) : "";
	const selected = choices.find((item) => item.jenis === jenis) ?? null;
	const lockedTpl = selected?.aktif ? selected.terkunci : null;
	const custom = jenis === "kustom";
	const loginMode = !ganti && !masuk && !pindah && (lockedTpl?.caraKunci === "login" || custom && cara === "login");
	function close() {
		setKunci("");
		setPassword("");
		setEmail("");
		onClose();
	}
	async function save() {
		if (busy) return;
		setBusy(true);
		setFields({});
		const pathList = paths.split(/[\n,]/).map((part) => part.trim()).filter(Boolean);
		const credId = ganti || masuk;
		try {
			const result = credId ? await api(`/api/koneksi/${credId}`, {
				method: "PATCH",
				body: JSON.stringify(masuk ? {
					email,
					password
				} : { kunci })
			}) : pindah ? await api(`/api/koneksi/${pindah}`, {
				method: "PATCH",
				body: JSON.stringify({ folderId: folder || null })
			}) : await api("/api/koneksi", {
				method: "POST",
				body: JSON.stringify({
					nama,
					jenis,
					folderId: folder || null,
					...loginMode ? {
						email,
						password
					} : { kunci },
					...custom ? {
						baseUrl,
						caraKunci: cara,
						namaParam: cara === "bearer" ? "Authorization" : namaParam,
						pathDiizinkan: pathList,
						...pathCek.trim() ? { pathCek: pathCek.trim() } : {},
						...cara === "login" ? { loginPath } : {}
					} : {}
				})
			});
			if (!result.ok) {
				setFields(mapSaveError(result.body));
				setBusy(false);
				return;
			}
			setKunci("");
			setPassword("");
			setEmail("");
			await onSaved(savedItem(result.body));
			return;
		} catch {
			setFields({ form: "Gagal menyimpan" });
			setBusy(false);
		}
	}
	(0, import_react.useEffect)(() => {
		const timer = window.setTimeout(() => setArmed(true), 450);
		const prev = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			window.clearTimeout(timer);
			document.body.style.overflow = prev;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const vv = window.visualViewport;
		const shell = shellRef.current;
		if (!vv || !shell) return;
		const sync = () => {
			const overlap = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
			shell.style.paddingBottom = overlap ? `${overlap}px` : "";
		};
		sync();
		vv.addEventListener("resize", sync);
		vv.addEventListener("scroll", sync);
		return () => {
			vv.removeEventListener("resize", sync);
			vv.removeEventListener("scroll", sync);
		};
	}, []);
	if (typeof document === "undefined") return null;
	const node = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: shellRef,
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "tambah-koneksi-judul",
		className: "fixed inset-0 z-[80] flex items-end justify-center bg-[#21170f]/55 backdrop-blur-sm min-[960px]:items-stretch min-[960px]:justify-end",
		onClick: (event) => {
			if (!armed || event.target !== event.currentTarget) return;
			close();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "flex max-h-[92dvh] w-full min-w-0 max-w-full flex-col rounded-t-[1.75rem] bg-surface shadow-2xl min-[960px]:h-full min-[960px]:max-h-none min-[960px]:max-w-md min-[960px]:rounded-none",
			onClick: (event) => event.stopPropagation(),
			onSubmit: (event) => {
				event.preventDefault();
				save();
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-5 pt-3 min-[960px]:pt-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto mb-3 h-1 w-10 rounded-full bg-line min-[960px]:hidden" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 border-b border-line pb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-bold uppercase tracking-[0.14em] text-accent",
							children: "Pengaturan sumber"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "tambah-koneksi-judul",
							className: "mt-1 min-w-0 truncate font-display text-2xl font-extrabold",
							children: masuk ? "Ganti masuk" : ganti ? "Ganti kunci" : pindah ? "Pindah ke folder" : "Tambah koneksi"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "tap shrink-0 border border-line bg-surface",
							onClick: close,
							children: "Tutup"
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-3",
					children: [
						fields.form ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "rounded-xl bg-bad-bg px-3 py-2 text-sm text-bad",
							children: fields.form
						}) : null,
						!ganti && !masuk && !pindah ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium",
									children: "1. Pilih template"
								}),
								choices.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 text-sm text-muted",
									children: "Template belum bisa dimuat."
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-2 grid grid-cols-2 gap-2",
									children: choices.map((item) => {
										const off = !item.aktif;
										const on = jenis === item.jenis;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: off,
											className: `tap min-w-0 border px-2 text-center whitespace-normal ${on ? "border-accent bg-accent text-white" : "border-line bg-surface"} disabled:bg-wait-bg disabled:text-wait disabled:opacity-100`,
											onClick: () => {
												if (!off) setJenis(item.jenis);
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block w-full",
												children: item.label
											}), off ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block w-full text-[13px] font-normal",
												children: "Tahap 2, belum aktif"
											}) : null]
										}, item.jenis);
									})
								}),
								fields.jenis ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm text-bad",
									children: fields.jenis
								}) : null
							]
						}) : null,
						!ganti && !masuk && !pindah ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-4 text-sm font-medium",
							children: "2. Isi koneksi"
						}) : null,
						!ganti && !masuk && !pindah ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Nama",
							error: fields.nama,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: nama,
								onChange: (event) => setNama(event.target.value),
								required: true,
								maxLength: 40,
								autoComplete: "off",
								className: "field"
							})
						}) : null,
						!ganti && !masuk && !pindah && lockedTpl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Alamat dasar",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: lockedTpl.baseUrl,
									readOnly: true,
									className: "field bg-bg font-mono"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Cara kirim kunci",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: `${lockedTpl.caraKunci} · ${lockedTpl.namaParam}`,
									readOnly: true,
									className: "field bg-bg font-mono"
								})
							}),
							lockedTpl.loginPath ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Path login",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: lockedTpl.loginPath,
									readOnly: true,
									className: "field bg-bg font-mono"
								})
							}) : null
						] }) : null,
						!ganti && !masuk && !pindah && custom ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Alamat dasar",
								error: fields.baseUrl,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: baseUrl,
									onChange: (event) => setBaseUrl(event.target.value),
									required: true,
									placeholder: "https://",
									autoComplete: "off",
									inputMode: "url",
									className: "field font-mono"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Cara kirim kunci",
								error: fields.caraKunci,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: cara,
									onChange: (event) => setCara(event.target.value),
									className: "field",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "header",
											children: "Header"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "bearer",
											children: "Bearer"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "query",
											children: "Query"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "login",
											children: "Login"
										})
									]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Nama param",
								error: fields.namaParam,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: cara === "bearer" ? "Authorization" : namaParam,
									onChange: (event) => setNamaParam(event.target.value),
									readOnly: cara === "bearer",
									required: cara !== "bearer",
									autoComplete: "off",
									placeholder: cara === "login" ? "X-Auth-Token" : "X-API-Key",
									className: "field font-mono"
								})
							}),
							cara === "login" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Path login",
								error: fields.loginPath,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: loginPath,
									onChange: (event) => setLoginPath(event.target.value),
									required: true,
									autoComplete: "off",
									placeholder: "/api/v1/auth",
									className: "field font-mono"
								})
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Path yang diizinkan (opsional)",
								error: fields.pathDiizinkan,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									value: paths,
									onChange: (event) => setPaths(event.target.value),
									placeholder: "Kosong = semua path di host ini",
									rows: 3,
									className: "field h-auto py-2 font-mono"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Path cek (opsional)",
								error: fields.pathCek,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: pathCek,
									onChange: (event) => setPathCek(event.target.value),
									autoComplete: "off",
									placeholder: "/balance.json",
									className: "field font-mono"
								})
							})
						] }) : null,
						loginMode || masuk ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Email",
							error: fields.email,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: email,
								onChange: (event) => setEmail(event.target.value),
								type: "email",
								required: true,
								autoComplete: "off",
								className: "field"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Kata sandi",
							error: fields.password,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: password,
								onChange: (event) => setPassword(event.target.value),
								type: "password",
								required: true,
								autoComplete: "new-password",
								className: "field"
							})
						})] }) : !pindah ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Kunci",
							error: fields.kunci,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: kunci,
								onChange: (event) => setKunci(event.target.value),
								type: "password",
								required: true,
								autoComplete: "off",
								autoCorrect: "off",
								spellCheck: false,
								className: "field"
							})
						}) : null,
						!ganti && !masuk ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Folder",
							error: fields.folderId,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: folder,
								onChange: (event) => setFolder(event.target.value),
								className: "field",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Tanpa folder"
								}), folders.map((folderRow) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: folderRow.id,
									children: folderRow.nama
								}, folderRow.id))]
							})
						}) : null
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-t border-line bg-surface px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						disabled: busy || !ganti && !masuk && !pindah && !custom && !lockedTpl,
						className: "tap w-full justify-center bg-accent text-white disabled:opacity-60",
						children: busy ? "Menyimpan…" : "Simpan"
					})
				})
			]
		})
	});
	return (0, import_react_dom.createPortal)(node, document.body);
}
function LogPanel() {
	const [items, setItems] = (0, import_react.useState)([]);
	const [error, setError] = (0, import_react.useState)("");
	const [loading, setLoading] = (0, import_react.useState)(true);
	async function load() {
		setLoading(true);
		const result = await api("/api/log-panggilan?limit=50");
		setLoading(false);
		if (!result.ok) {
			setError(result.body?.error?.message ?? "Gagal memuat log.");
			return;
		}
		setError("");
		setItems(result.body.items ?? []);
	}
	(0, import_react.useEffect)(() => {
		load();
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-w-0",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "mb-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] font-bold uppercase tracking-[0.16em] text-accent",
						children: "Riwayat sistem"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-1 text-[26px] font-extrabold",
						children: "Log aktivitas"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: "Pantau panggilan API dan waktu respons terbaru."
					})
				]
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid gap-3 min-[700px]:grid-cols-2",
				"aria-busy": "true",
				children: Array.from({ length: 4 }, (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "row-card h-28 animate-pulse bg-surface" }, i))
			}) : null,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 rounded-2xl bg-bad-bg px-3 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-bad",
					children: error
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "tap mt-2 border border-line bg-surface",
					onClick: () => void load(),
					children: "Coba lagi"
				})]
			}) : null,
			!loading && !error && items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "row-card grid justify-items-center px-5 py-10 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid size-14 place-items-center rounded-2xl bg-[var(--color-warn-bg)] text-accent",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, {
							size: 24,
							"aria-hidden": true
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-4 font-bold",
						children: "Belum ada aktivitas"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: "Panggilan API akan tampil di sini setelah koneksi mulai digunakan."
					})
				]
			}) : null,
			!loading && !error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid min-w-0 gap-3 min-[960px]:hidden",
				children: items.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "row-card min-w-0 overflow-hidden p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `grid size-10 shrink-0 place-items-center rounded-xl ${item.statusHttp && item.statusHttp < 400 ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, {
										size: 18,
										"aria-hidden": true
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate font-bold",
										children: item.koneksi.nama
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-muted",
										children: [when$1(item.waktu), " WIB"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `inline-flex min-h-[26px] items-center rounded-full px-2 text-[12px] font-bold ${item.statusHttp && item.statusHttp < 400 ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad"}`,
									children: item.statusHttp ?? "—"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 break-all rounded-xl bg-bg px-3 py-2 font-mono text-xs",
							children: item.hostPath
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[13px] text-muted",
								children: [item.durasiMs ?? "—", " ms"]
							}), item.kodeError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "ml-2 text-[13px] text-bad",
								children: item.kodeError
							}) : null]
						})
					]
				}, index))
			}) : null,
			!loading && !error ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "mt-4 hidden w-full text-left text-sm min-[960px]:table",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
					className: "text-muted",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Waktu" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Koneksi" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Host + path" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Status" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Durasi" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Kode" })
					]
				}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: items.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
					className: "border-t border-line",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
							className: "py-2",
							children: [when$1(item.waktu), " WIB"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: item.koneksi.nama }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "font-mono",
							children: item.hostPath
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: item.statusHttp ?? "—" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [item.durasiMs ?? "—", " ms"] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: item.kodeError ?? "" })
					]
				}, index)) })]
			}) : null
		]
	});
}
function GalatPanel({ onChange, galatBaru = 0, onTandai }) {
	const [items, setItems] = (0, import_react.useState)([]);
	const [aktif, setAktif] = (0, import_react.useState)([]);
	const [koneksiPilihan, setKoneksiPilihan] = (0, import_react.useState)([]);
	const [kodePilihan, setKodePilihan] = (0, import_react.useState)([]);
	const [koneksi, setKoneksi] = (0, import_react.useState)("");
	const [kode, setKode] = (0, import_react.useState)("");
	const [cari, setCari] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	const [loading, setLoading] = (0, import_react.useState)(true);
	async function load() {
		setLoading(true);
		try {
			const result = await api("/api/galat", void 0, 25e3);
			setLoading(false);
			if (!result.ok || !result.body || !Array.isArray(result.body.items)) {
				setError(result.body?.error?.message ?? "Gagal memuat eror.");
				return;
			}
			setError("");
			const list = result.body.items;
			setItems(list);
			setAktif(Array.isArray(result.body.masalahAktif) ? result.body.masalahAktif : []);
			const pilihan = /* @__PURE__ */ new Map();
			for (const item of list) {
				const id = item.refId || item.namaKoneksi || item.koneksi || "";
				const nama = item.namaKoneksi || item.koneksi || id;
				if (id) pilihan.set(id, nama);
			}
			if (pilihan.size) setKoneksiPilihan([...pilihan].map(([id, nama]) => ({
				id,
				nama
			})));
			setKodePilihan([...new Set(list.map((item) => item.kode).filter(Boolean))].sort());
			onChange?.();
		} catch {
			setLoading(false);
			setError("Gagal memuat eror.");
		}
	}
	(0, import_react.useEffect)(() => {
		load();
	}, []);
	const qGalat = cari.trim().toLowerCase();
	const tampil = items.filter((item) => {
		if (koneksi && item.refId !== koneksi && (item.namaKoneksi || item.koneksi) !== koneksi) return false;
		if (kode && item.kode !== kode) return false;
		if (!qGalat) return true;
		return `${item.namaKoneksi ?? ""} ${item.koneksi ?? ""} ${item.kode} ${item.pesan}`.toLowerCase().includes(qGalat);
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-w-0",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "mb-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] font-bold uppercase tracking-[0.16em] text-accent",
						children: "Pusat masalah"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-1 text-[26px] font-extrabold",
						children: "Eror dan peringatan"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: "Tinjau masalah API terbaru tanpa menampilkan isi kunci."
					})
				]
			}),
			galatBaru > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3 rounded-2xl border border-bad/15 bg-bad-bg p-3.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid size-10 shrink-0 place-items-center rounded-xl bg-white text-bad",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
							size: 19,
							"aria-hidden": true
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "min-w-0 flex-1 text-sm font-bold text-bad",
						children: [galatBaru, " eror baru belum dilihat"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "padat border border-line bg-surface",
						onClick: () => onTandai?.(),
						children: "Tandai"
					})
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-3 grid gap-2 min-[960px]:grid-cols-[1fr_1fr_auto]",
				onSubmit: (event) => {
					event.preventDefault();
					load();
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: koneksi,
						onChange: (event) => setKoneksi(event.target.value),
						className: "field",
						"aria-label": "Filter koneksi",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Semua koneksi"
						}), koneksiPilihan.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: item.id,
							children: item.nama
						}, item.id))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: kode,
						onChange: (event) => setKode(event.target.value),
						className: "field",
						"aria-label": "Filter kode",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Semua kode"
						}), kodePilihan.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: item,
							children: item
						}, item))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: "tap bg-accent text-accent-ink",
						disabled: loading,
						children: loading ? "Memuat…" : "Muat ulang"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				value: cari,
				onChange: (event) => setCari(event.target.value),
				placeholder: "Cari akun atau pesan",
				className: "field mt-2",
				"aria-label": "Cari eror"
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 rounded-xl bg-bad-bg px-3 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-bad",
					children: error
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "tap mt-2 border border-line bg-surface",
					onClick: () => void load(),
					children: "Muat ulang"
				})]
			}) : null,
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 grid gap-3",
				"aria-busy": "true",
				children: Array.from({ length: 3 }, (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "row-card h-20 animate-pulse" }, i))
			}) : null,
			!loading && !error && aktif.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "Masalah aktif"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 grid gap-4 min-[960px]:grid-cols-2",
					children: aktif.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "row-card min-w-0 p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold",
								children: item.namaKoneksi
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[13px] text-muted",
								children: [
									item.folder,
									" · ",
									item.sumber
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 font-mono text-[13px] text-warn",
								children: item.kode
							})
						]
					}, `${item.sumber}-${item.refId}`))
				})]
			}) : null,
			!loading && !error && tampil.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "row-card mt-4 grid justify-items-center px-5 py-9 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid size-14 place-items-center rounded-2xl bg-ok-bg text-ok",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, {
							size: 24,
							"aria-hidden": true
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-4 font-bold",
						children: "Semua terlihat aman"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: "Tidak ada eror yang cocok dengan saringan ini."
					})
				]
			}) : null,
			!loading && !error && tampil.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 grid min-w-0 gap-4 min-[960px]:hidden",
				children: tampil.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "row-card min-w-0 p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[13px] text-muted",
							children: [when$1(item.waktu), " WIB"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: item.namaKoneksi || item.koneksi
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[13px] text-muted",
							children: [
								item.folder,
								" · ",
								item.aksi
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "break-all font-mono text-[13px]",
							children: item.endpoint
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "inline-flex min-h-[26px] items-center rounded-full bg-bad-bg px-2 text-[13px] font-semibold text-bad",
								children: item.httpStatus ?? "—"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "ml-2 font-mono text-[13px]",
								children: item.kode
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm",
							children: item.pesan
						})
					]
				}, `${item.id ?? item.waktu}-${item.kode}-${index}`))
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 hidden max-w-full overflow-x-auto rounded-2xl bg-surface min-[960px]:block",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full min-w-[720px] text-left text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "text-muted",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "p-3",
								children: "Waktu"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Koneksi" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Folder" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Aksi" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Endpoint" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "HTTP" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Kode" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Pesan" })
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: tampil.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-t border-line",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								className: "p-3 whitespace-nowrap",
								children: [when$1(item.waktu), " WIB"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: item.namaKoneksi || item.koneksi }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: item.folder }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: item.aksi }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "font-mono text-[13px]",
								children: item.endpoint
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: item.httpStatus ?? "—" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "font-mono text-[13px]",
								children: item.kode
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: item.pesan })
						]
					}, `${item.id ?? item.waktu}-${item.kode}-${index}`)) })]
				})
			})] }) : null
		]
	});
}
function teksJadwal(aktif, jam, setiap) {
	if (!aktif) return "Jadwal tersimpan, tapi sedang mati.";
	const ulang = setiap === 7 ? "setiap 7 hari" : setiap === 3 ? "setiap 3 hari" : "setiap hari";
	const rentang = setiap === 1 ? "tanggal kemarin" : `${setiap} hari terakhir`;
	return `Aktif pukul ${String(jam).padStart(2, "0")}:00 WIB, ${ulang}. Menarik ${rentang}.`;
}
function TarikDataPanel({ accounts, akunSiap = false, akunGagal = false, onLabel, onTampilkan }) {
	const iklan = (0, import_react.useRef)(async () => {});
	const afil = (0, import_react.useRef)(async () => {});
	const shopee = (0, import_react.useRef)(async () => {});
	const bacaIklan = (0, import_react.useRef)(() => []);
	const bacaAfil = (0, import_react.useRef)(() => []);
	const bacaShopee = (0, import_react.useRef)(() => ({
		akun: [],
		laporan: ["pesanan", "klik"]
	}));
	const [sibuk, setSibuk] = (0, import_react.useState)(false);
	const [jadwalSibuk, setJadwalSibuk] = (0, import_react.useState)(false);
	const [jadwalPesan, setJadwalPesan] = (0, import_react.useState)("");
	const [jadwalAktif, setJadwalAktif] = (0, import_react.useState)(true);
	const [jadwalJam, setJadwalJam] = (0, import_react.useState)(6);
	const [jadwalSetiap, setJadwalSetiap] = (0, import_react.useState)(1);
	const [jadwalAda, setJadwalAda] = (0, import_react.useState)(false);
	const hari = kemarinWib();
	const [dari, setDari] = (0, import_react.useState)(hari);
	const [sampai, setSampai] = (0, import_react.useState)(hari);
	const [warna, setWarna] = (0, import_react.useState)(WARNA_AWAL);
	const [nama, setNama] = (0, import_react.useState)(NAMA_AWAL);
	const tanggal = {
		dari,
		sampai
	};
	(0, import_react.useEffect)(() => {
		setWarna(bacaWarna());
		setNama(bacaNama());
		jadwalTarikBaca().then((result) => {
			if (!result.ok || !result.item) return;
			setJadwalAda(true);
			setJadwalAktif(result.item.aktif);
			if (typeof result.item.jam === "number") setJadwalJam(result.item.jam);
			if (result.item.setiap === 3 || result.item.setiap === 7) setJadwalSetiap(result.item.setiap);
			setJadwalPesan(teksJadwal(result.item.aktif, result.item.jam ?? 6, result.item.setiap === 3 || result.item.setiap === 7 ? result.item.setiap : 1));
		});
	}, []);
	function ubahWarna(grup, next) {
		setWarna((now) => {
			const semua = {
				...now,
				[grup]: next
			};
			simpanWarna(semua);
			return semua;
		});
	}
	function ubahNama(grup, next) {
		setNama((now) => {
			const semua = {
				...now,
				[grup]: next
			};
			simpanNamaGrup(semua);
			return semua;
		});
	}
	async function semua() {
		setSibuk(true);
		try {
			await Promise.all([shopee.current(), (async () => {
				await iklan.current();
				await afil.current();
			})()]);
		} finally {
			setSibuk(false);
		}
	}
	async function simpanJadwal() {
		setJadwalSibuk(true);
		setJadwalPesan("");
		const shop = bacaShopee.current();
		const result = await jadwalTarikSimpan({ data: {
			aktif: jadwalAktif,
			jam: jadwalJam,
			setiap: jadwalSetiap,
			pengiklan: bacaIklan.current(),
			affiliate: bacaAfil.current(),
			shopee: shop.akun,
			laporan: shop.laporan
		} });
		setJadwalSibuk(false);
		if (!result.ok) {
			setJadwalPesan(result.error.message);
			return;
		}
		setJadwalAda(true);
		setJadwalPesan(teksJadwal(jadwalAktif, jadwalJam, jadwalSetiap));
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "min-w-0 flex-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RentangTanggal, {
							dari,
							sampai,
							onChange: (nextDari, nextSampai) => {
								setDari(nextDari);
								setSampai(nextSampai);
							}
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "padat shrink-0 bg-accent px-2 text-accent-ink disabled:opacity-60",
						disabled: sibuk || !dari || !sampai || dari > sampai,
						onClick: () => void semua(),
						children: sibuk ? "…" : "Tarik"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "padat shrink-0 border border-line bg-surface px-2",
						disabled: !dari || !sampai || dari > sampai,
						onClick: () => onTampilkan?.(dari, sampai),
						children: "Tampil"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "row-card grid gap-2 p-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold",
							children: "Jadwal tarik otomatis"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: jadwalAktif,
								onChange: (event) => setJadwalAktif(event.target.checked)
							}), "Aktif"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[13px] text-muted",
						children: "Centang dulu yang mau ditarik. Jadwal hanya menarik pilihan yang disimpan."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "text-[12px] text-muted",
							children: ["Jam WIB", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: jadwalJam,
								onChange: (event) => setJadwalJam(Number(event.target.value)),
								className: "field field-padat mt-1 w-full",
								"aria-label": "Jam jadwal",
								children: Array.from({ length: 24 }, (_, jam) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: jam,
									children: [String(jam).padStart(2, "0"), ":00"]
								}, jam))
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "text-[12px] text-muted",
							children: ["Ulang", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: jadwalSetiap,
								onChange: (event) => setJadwalSetiap(Number(event.target.value) === 7 ? 7 : Number(event.target.value) === 3 ? 3 : 1),
								className: "field field-padat mt-1 w-full",
								"aria-label": "Jangka jadwal",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: 1,
										children: "Harian"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: 3,
										children: "3 hari"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: 7,
										children: "7 hari"
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "padat w-full border border-line bg-surface",
						disabled: jadwalSibuk,
						onClick: () => void simpanJadwal(),
						children: jadwalSibuk ? "Menyimpan…" : jadwalAda ? "Perbarui jadwal" : "Simpan jadwal"
					}),
					jadwalPesan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[13px] text-muted",
						children: jadwalPesan
					}) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TarikIklanBar, {
				onSiap: (jalan) => {
					iklan.current = jalan;
				},
				onBaca: (baca) => {
					bacaIklan.current = baca;
				},
				onTampilkan,
				tanggal,
				nama: nama.pengiklan,
				onNama: (next) => ubahNama("pengiklan", next),
				warna: warna.pengiklan,
				onWarna: (next) => ubahWarna("pengiklan", next)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TarikAfiliasiBar, {
				onSiap: (jalan) => {
					afil.current = jalan;
				},
				onBaca: (baca) => {
					bacaAfil.current = baca;
				},
				onTampilkan,
				tanggal,
				nama: nama.affiliate,
				onNama: (next) => ubahNama("affiliate", next),
				warna: warna.affiliate,
				onWarna: (next) => ubahWarna("affiliate", next)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TarikSemuaBar, {
				accounts,
				akunSiap,
				akunGagal,
				onLabel,
				onSiap: (jalan) => {
					shopee.current = jalan;
				},
				onBaca: (baca) => {
					bacaShopee.current = baca;
				},
				onTampilkan,
				tanggal,
				nama: nama.shopee,
				onNama: (next) => ubahNama("shopee", next),
				warna: warna.shopee,
				onWarna: (next) => ubahWarna("shopee", next)
			})
		]
	});
}
function MenuDua({ label, sibuk, terbuka, onBuka, onPilih }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			className: "padat border border-line bg-surface",
			disabled: sibuk,
			onClick: onBuka,
			children: sibuk ? "…" : label
		}), terbuka ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "absolute left-0 z-20 mt-1 w-28 overflow-hidden rounded-lg border border-line bg-white shadow-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "block w-full px-3 py-2 text-left text-sm",
				onClick: () => onPilih("pesanan"),
				children: "Pesanan"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "block w-full border-t border-line px-3 py-2 text-left text-sm",
				onClick: () => onPilih("klik"),
				children: "Klik"
			})]
		}) : null]
	});
}
function DataIklan({ rentang }) {
	const hariAwal = kemarinWib();
	const [dariSemua, setDariSemua] = (0, import_react.useState)(hariAwal);
	const [sampaiSemua, setSampaiSemua] = (0, import_react.useState)(hariAwal);
	const [dariIklan, setDariIklan] = (0, import_react.useState)(hariAwal);
	const [sampaiIklan, setSampaiIklan] = (0, import_react.useState)(hariAwal);
	const [dariShopee, setDariShopee] = (0, import_react.useState)(hariAwal);
	const [sampaiShopee, setSampaiShopee] = (0, import_react.useState)(hariAwal);
	const [dariEco, setDariEco] = (0, import_react.useState)(hariAwal);
	const [sampaiEco, setSampaiEco] = (0, import_react.useState)(hariAwal);
	const [koneksi, setKoneksi] = (0, import_react.useState)("");
	const [options, setOptions] = (0, import_react.useState)([]);
	const [saldo, setSaldo] = (0, import_react.useState)([]);
	const [items, setItems] = (0, import_react.useState)([]);
	const [total, setTotal] = (0, import_react.useState)(null);
	const [afiliasi, setAfiliasi] = (0, import_react.useState)([]);
	const [eco, setEco] = (0, import_react.useState)([]);
	const [muatSaldo, setMuatSaldo] = (0, import_react.useState)(true);
	const [muatIklan, setMuatIklan] = (0, import_react.useState)(false);
	const [muatShopee, setMuatShopee] = (0, import_react.useState)(false);
	const [muatEco, setMuatEco] = (0, import_react.useState)(false);
	const [hapusPesan, setHapusPesan] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	const [cariAkun, setCariAkun] = (0, import_react.useState)("");
	const [sinkronSibuk, setSinkronSibuk] = (0, import_react.useState)(false);
	const [tarikSibuk, setTarikSibuk] = (0, import_react.useState)(false);
	const [tarikPesan, setTarikPesan] = (0, import_react.useState)("");
	const [menitSinkron, setMenitSinkron] = (0, import_react.useState)(0);
	const [unduhSibuk, setUnduhSibuk] = (0, import_react.useState)("");
	const [unduhPesan, setUnduhPesan] = (0, import_react.useState)("");
	const [menuAksi, setMenuAksi] = (0, import_react.useState)("");
	const [bagian, setBagian] = (0, import_react.useState)("");
	const [detail, setDetail] = (0, import_react.useState)(null);
	const [baris, setBaris] = (0, import_react.useState)([]);
	const [kursor, setKursor] = (0, import_react.useState)(null);
	const [muatBaris, setMuatBaris] = (0, import_react.useState)(false);
	const [barisPesan, setBarisPesan] = (0, import_react.useState)("");
	async function ambilSaldo() {
		const saldoRes = await iklanSaldo();
		setMuatSaldo(false);
		if (!saldoRes.ok) {
			setError(saldoRes.error.message);
			return;
		}
		setSaldo(saldoRes.items ?? []);
	}
	async function muatPengiklan(nextDari = dariIklan, nextSampai = sampaiIklan, nextKoneksi = koneksi) {
		setMuatIklan(true);
		const ringkas = await iklanRingkas({ data: {
			dari: nextDari,
			sampai: nextSampai,
			grupBy: "koneksi",
			koneksi: nextKoneksi || void 0
		} });
		setMuatIklan(false);
		if (!ringkas.ok) {
			setError(ringkas.error.message);
			setItems([]);
			setTotal(null);
			return;
		}
		setItems(ringkas.items ?? []);
		setTotal(ringkas.total);
	}
	async function muatAfiliasi(nextDari = dariShopee, nextSampai = sampaiShopee) {
		setMuatShopee(true);
		const afil = await dataRingkas({ data: {
			dari: nextDari,
			sampai: nextSampai
		} });
		setMuatShopee(false);
		if (!afil.ok) {
			setAfiliasi([]);
			return;
		}
		setAfiliasi((afil.perAkun ?? []).map((row) => ({
			accountId: row.accountId,
			label: row.label,
			klik: row.klik,
			pesanan: row.pesanan,
			komisiKotorIdr: row.komisiKotorIdr
		})));
	}
	async function muatPihak(nextDari = dariEco, nextSampai = sampaiEco) {
		setMuatEco(true);
		const pihak = await afiliasiRingkas({ data: {
			dari: nextDari,
			sampai: nextSampai
		} });
		setMuatEco(false);
		setEco(pihak.ok ? pihak.items ?? [] : []);
	}
	async function sinkron() {
		setSinkronSibuk(true);
		setError("");
		const result = await iklanSinkron();
		setSinkronSibuk(false);
		setMuatSaldo(false);
		if (!result.ok) {
			setError(result.error.message);
			return;
		}
		setSaldo(result.items ?? []);
	}
	async function tungguIklan(id) {
		for (let i = 0; i < 80; i += 1) {
			const view = await iklanTarikStatus({ data: id });
			if (!view.ok || view.status !== "antri" && view.status !== "jalan") return;
			await new Promise((resolve) => setTimeout(resolve, 2500));
		}
	}
	async function tarikSemuaCepat() {
		if (tarikSibuk || !dariSemua || !sampaiSemua || dariSemua > sampaiSemua) return;
		const dari = dariSemua;
		const sampai = sampaiSemua;
		setTarikSibuk(true);
		setTarikPesan("");
		setError("");
		const shop = tarikSemua({ data: {
			akun: "semua",
			dari,
			sampai,
			laporan: ["pesanan", "klik"]
		} });
		const iklan = await iklanTarik({ data: {
			sumber: "semua",
			dari,
			sampai
		} });
		if (!iklan.ok) {
			setTarikSibuk(false);
			setTarikPesan(iklan.error.message);
			return;
		}
		if (iklan.jobId) await tungguIklan(iklan.jobId);
		const eco = await afiliasiTarik({ data: {
			dari,
			sampai
		} });
		if (eco.ok && eco.jobId) await tungguIklan(eco.jobId);
		const shopRes = await shop;
		let pesan = "";
		if (!eco.ok) pesan = eco.error.message;
		if (!shopRes.ok) pesan = shopRes.error.message;
		else if (shopRes.status === "jalan" || shopRes.status === "antri") {
			const ids = shopRes.jobIds?.length ? shopRes.jobIds : shopRes.jobId ? [shopRes.jobId] : [];
			for (let i = 0; i < 80 && ids.length; i += 1) {
				const view = await tarikSemuaStatus({ data: ids.length > 1 ? { jobIds: ids } : ids[0] });
				if (!view.ok || view.status !== "jalan" && view.status !== "antri") break;
				await new Promise((resolve) => setTimeout(resolve, 2500));
			}
		}
		setTarikSibuk(false);
		setTarikPesan(pesan || "Tarikan selesai.");
		terapkanSemua(dari, sampai);
	}
	async function lihatBaris(jenis, akun = "", label = "Semua", lanjut = false) {
		if (!dariShopee || !sampaiShopee) return;
		if (!lanjut && detail?.jenis === jenis && detail.akun === akun) {
			setDetail(null);
			setBaris([]);
			setKursor(null);
			return;
		}
		setMuatBaris(true);
		setBarisPesan("");
		if (!lanjut) {
			setDetail({
				jenis,
				akun,
				label
			});
			setBaris([]);
		}
		const result = await barisLihat({ data: {
			jenis,
			dari: dariShopee,
			sampai: sampaiShopee,
			akun: akun || void 0,
			cursor: lanjut ? kursor ?? void 0 : void 0
		} });
		setMuatBaris(false);
		if (!result.ok) {
			setBarisPesan(result.error.message);
			return;
		}
		const items = result.items ?? [];
		setBaris((now) => lanjut ? [...now, ...items] : items);
		setKursor(result.nextCursor ?? null);
	}
	async function ubahMenit(next) {
		setMenitSinkron(next);
		const result = await modalSinkronSimpan({ data: { menit: next } });
		if (!result.ok) setError(result.error.message);
	}
	async function unduhExcel(jenis, akun, label) {
		if (!dariShopee || !sampaiShopee || unduhSibuk) return;
		const kunci = `${jenis}:${akun || "semua"}`;
		setUnduhSibuk(kunci);
		setUnduhPesan("");
		const nama = (label || "semua").replace(/[^\w.-]+/g, "-").slice(0, 40);
		try {
			const result = await api("/api/ekspor", {
				method: "POST",
				body: JSON.stringify({
					jenis,
					format: "xlsx",
					dari: dariShopee,
					sampai: sampaiShopee,
					akun: akun || void 0
				})
			});
			const body = result.body;
			if (!result.ok || !body?.url) {
				setUnduhPesan(body?.error?.message ?? "Unduhan gagal");
				return;
			}
			await simpanBerkas(body.url, `shopee-${nama}-${jenis}.xlsx`);
		} catch {
			setUnduhPesan("Unduhan gagal");
		} finally {
			setUnduhSibuk("");
		}
	}
	function terapkanSemua(nextDari, nextSampai) {
		setDariSemua(nextDari);
		setSampaiSemua(nextSampai);
		setDariIklan(nextDari);
		setSampaiIklan(nextSampai);
		setDariShopee(nextDari);
		setSampaiShopee(nextSampai);
		setDariEco(nextDari);
		setSampaiEco(nextSampai);
	}
	async function hapusTanggal() {
		if (!dariSemua || !sampaiSemua || dariSemua > sampaiSemua) return;
		const sasaran = bagian === "shopee" || bagian === "pengiklan" || bagian === "affiliate" ? bagian : "semua";
		const nama = sasaran === "shopee" ? "Affiliate Shopee" : sasaran === "pengiklan" ? "pengiklan" : sasaran === "affiliate" ? "Ecomobi" : "semua laporan";
		const teks = dariSemua === sampaiSemua ? dariSemua : `${dariSemua} sampai ${sampaiSemua}`;
		if (!window.confirm(`Hapus data ${nama} tanggal ${teks}? Angka di statistik tanggal itu hilang.`)) return;
		setHapusPesan("");
		const result = await hapusDataTanggal({ data: {
			dari: dariSemua,
			sampai: sampaiSemua,
			bagian: sasaran
		} });
		if (!result.ok) {
			setHapusPesan(result.error.message);
			return;
		}
		setHapusPesan(`Data ${nama} tanggal ${teks} sudah dihapus.`);
		muatPengiklan(dariIklan, sampaiIklan, koneksi);
		muatAfiliasi(dariShopee, sampaiShopee);
		muatPihak(dariEco, sampaiEco);
	}
	(0, import_react.useEffect)(() => {
		const hari = rentang?.dari || kemarinWib();
		const akhir = rentang?.sampai || hari;
		setDariSemua(hari);
		setSampaiSemua(akhir);
		setDariIklan(hari);
		setSampaiIklan(akhir);
		setDariShopee(hari);
		setSampaiShopee(akhir);
		setDariEco(hari);
		setSampaiEco(akhir);
		api("/api/koneksi").then((result) => {
			if (result.ok) setOptions(result.body.items ?? []);
		});
		ambilSaldo();
		muatPengiklan(hari, akhir, "");
		muatAfiliasi(hari, akhir);
		muatPihak(hari, akhir);
		bersihkanRetensi().catch(() => void 0);
		modalSinkronBaca().then((result) => {
			if (result.ok) setMenitSinkron(result.menit);
		});
	}, [rentang?.n]);
	(0, import_react.useEffect)(() => {
		if (!dariIklan || !sampaiIklan || dariIklan > sampaiIklan) return;
		muatPengiklan(dariIklan, sampaiIklan, koneksi);
	}, [
		dariIklan,
		sampaiIklan,
		koneksi
	]);
	(0, import_react.useEffect)(() => {
		if (!dariShopee || !sampaiShopee || dariShopee > sampaiShopee) return;
		muatAfiliasi(dariShopee, sampaiShopee);
	}, [dariShopee, sampaiShopee]);
	(0, import_react.useEffect)(() => {
		if (!dariEco || !sampaiEco || dariEco > sampaiEco) return;
		muatPihak(dariEco, sampaiEco);
	}, [dariEco, sampaiEco]);
	(0, import_react.useEffect)(() => {
		if (!menitSinkron) return;
		const id = window.setInterval(() => {
			sinkron();
		}, menitSinkron * 6e4);
		return () => window.clearInterval(id);
	}, [menitSinkron]);
	const warna = bacaWarna();
	const namaGrup = bacaNama();
	const biaya = total ? uang(total.biaya, total.kodeMataUang) : null;
	const qAkun = cariAkun.trim().toLowerCase();
	const saldoTampil = saldo.filter((item) => !qAkun || item.koneksi.toLowerCase().includes(qAkun));
	const opsiLaporan = options.filter((item) => !qAkun || item.nama.toLowerCase().includes(qAkun));
	const pakaiTampil = items.filter((item) => !qAkun || item.grup.toLowerCase().includes(qAkun));
	const afilTampil = afiliasi.filter((item) => !qAkun || item.label.toLowerCase().includes(qAkun));
	const KOLOM_PESANAN = [
		"tanggal",
		"akun",
		"orderId",
		"nama",
		"qty",
		"harga",
		"total",
		"komisiBersih",
		"status",
		"tagLink1"
	];
	const KOLOM_KLIK = [
		"tanggal",
		"waktu",
		"akun",
		"clickId",
		"tagLink1",
		"tagLink2",
		"tagLink3"
	];
	const JUDUL_KOLOM = {
		tanggal: "Tanggal",
		akun: "Akun",
		orderId: "Order",
		nama: "Nama",
		qty: "Qty",
		harga: "Harga",
		total: "Total",
		komisiBersih: "Komisi bersih",
		status: "Status",
		tagLink1: "Tag 1",
		waktu: "Waktu",
		clickId: "Click id",
		tagLink2: "Tag 2",
		tagLink3: "Tag 3"
	};
	const ANGKA_KOLOM = /* @__PURE__ */ new Set([
		"qty",
		"harga",
		"total",
		"komisiBersih"
	]);
	function teksSel(kunci, row) {
		const raw = row[kunci];
		if (raw == null || raw === "") return "";
		if (kunci === "waktu") return formatWibPenuh(String(raw));
		if (ANGKA_KOLOM.has(kunci)) {
			const n = Number(raw);
			if (!Number.isFinite(n)) return String(raw);
			return kunci === "qty" ? angkaId(n) : uang(n).text;
		}
		return String(raw);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "mb-3 min-w-0 max-w-full",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "min-w-0 flex-[1.4]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RentangTanggal, {
							dari: dariSemua,
							sampai: sampaiSemua,
							onChange: terapkanSemua
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "padat shrink-0 border border-bad text-bad",
						disabled: !dariSemua || !sampaiSemua || dariSemua > sampaiSemua,
						onClick: () => void hapusTanggal(),
						children: "Hapus"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: cariAkun,
						onChange: (event) => setCariAkun(event.target.value),
						placeholder: "Cari akun",
						className: "field field-padat min-w-0 flex-1",
						"aria-label": "Cari akun"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-[11px] text-muted",
				children: "Data disimpan 14 hari terakhir."
			}),
			hapusPesan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-[13px] text-muted",
				children: hapusPesan
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-2 flex flex-wrap gap-1.5",
				role: "toolbar",
				"aria-label": "Bagian statistik",
				children: [
					["saldo", "Saldo"],
					["pengiklan", namaGrup.pengiklan],
					["shopee", namaGrup.shopee],
					["affiliate", namaGrup.affiliate]
				].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: `padat ${bagian === id ? "bg-accent text-accent-ink" : "border border-line bg-surface"}`,
					"aria-pressed": bagian === id,
					onClick: () => setBagian((now) => now === id ? "" : id),
					children: label
				}, id))
			}),
			bagian === "saldo" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "padat border border-line bg-surface",
							disabled: sinkronSibuk,
							onClick: () => void sinkron(),
							children: sinkronSibuk ? "Menyinkron…" : "Sinkron"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: menitSinkron,
							onChange: (event) => void ubahMenit(Number(event.target.value)),
							className: "pilih-padat",
							"aria-label": "Durasi sinkron otomatis",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 0,
									children: "Otomatis mati"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 15,
									children: "Tiap 15 menit"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 30,
									children: "Tiap 30 menit"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 60,
									children: "Tiap 1 jam"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 180,
									children: "Tiap 3 jam"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 360,
									children: "Tiap 6 jam"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 720,
									children: "Tiap 12 jam"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 1440,
									children: "Tiap 24 jam"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "padat bg-accent text-accent-ink disabled:opacity-60",
							disabled: tarikSibuk || !dariSemua || dariSemua > sampaiSemua,
							onClick: () => void tarikSemuaCepat(),
							children: tarikSibuk ? "Menarik…" : "Tarik semua"
						})
					]
				}),
				tarikPesan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-[13px] text-muted",
					children: tarikPesan
				}) : null,
				error ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 rounded-xl bg-bad-bg px-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-bad",
						children: error
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "padat mt-2 border border-line bg-surface",
						onClick: () => void ambilSaldo(),
						children: "Coba lagi"
					})]
				}) : null,
				muatSaldo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2 grid grid-cols-2 gap-2",
					"aria-busy": "true",
					children: Array.from({ length: 4 }, (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-16 animate-pulse rounded-xl bg-surface" }, i))
				}) : null,
				!muatSaldo && saldo.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: "Belum ada saldo."
				}) : null,
				!muatSaldo && qAkun && saldo.length > 0 && saldoTampil.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: "Tidak ada yang cocok."
				}) : null,
				!muatSaldo && saldoTampil.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2 grid grid-cols-2 gap-2",
					children: saldoTampil.map((item) => {
						const shown = uang(item.saldo, item.kodeMataUang);
						const asumsi = item.asumsi || item.jenis === "adsterra";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "row-card min-w-0 px-3 py-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate text-[13px] text-muted",
									children: item.koneksi
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `nums truncate text-base font-semibold ${shown.neg ? "text-warn" : ""}`,
									children: shown.text
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "truncate text-[11px] text-muted",
									children: [item.ditarikAt ? when$1(item.ditarikAt) : "—", asumsi ? " · asumsi" : ""]
								}),
								item.galat ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate text-[11px] text-bad",
									children: item.galat
								}) : null
							]
						}, item.koneksi);
					})
				}) : null
			] }) : null,
			bagian === "pengiklan" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "mt-3 rounded-xl border-2 p-3",
				style: {
					borderColor: warna.pengiklan,
					background: `${warna.pengiklan}14`
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RentangTanggal, {
							dari: dariIklan,
							sampai: sampaiIklan,
							onChange: (nextDari, nextSampai) => {
								setDariIklan(nextDari);
								setSampaiIklan(nextSampai);
							}
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: koneksi,
						onChange: (event) => setKoneksi(event.target.value),
						className: "field field-padat mt-2 min-w-0",
						"aria-label": "Koneksi",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Semua koneksi"
						}), opsiLaporan.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: item.id,
							children: item.nama
						}, item.id))]
					}),
					muatIklan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: "Memuat data tersimpan…"
					}) : null,
					!muatIklan && biaya ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-[13px] text-muted",
						children: [
							"Total ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: biaya.neg ? "font-semibold text-warn" : "font-semibold text-ink",
								children: biaya.text
							}),
							" · ",
							angkaId(total?.tayangan ?? 0),
							" tayangan · ",
							angkaId(total?.klik ?? 0),
							" klik"
						]
					}) : null,
					!muatIklan && pakaiTampil.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: "Belum ada pemakaian tersimpan di tanggal ini."
					}) : null,
					pakaiTampil.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 grid gap-2",
						children: pakaiTampil.map((item) => {
							const cost = uang(Number(item.biaya), item.kode);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: "row-card flex items-center justify-between gap-2 bg-white px-3 py-2 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate font-semibold",
										children: item.grup
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[13px] text-muted",
										children: [
											angkaId(Number(item.tayangan)),
											" tayangan · ",
											angkaId(Number(item.klik)),
											" klik"
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `nums shrink-0 font-semibold ${cost.neg ? "text-warn" : ""}`,
									children: cost.text
								})]
							}, item.grup);
						})
					}) : null
				] })
			}) : null,
			bagian === "shopee" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "mt-3 rounded-xl border-2 p-3",
				style: {
					borderColor: warna.shopee,
					background: `${warna.shopee}14`
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RentangTanggal, {
							dari: dariShopee,
							sampai: sampaiShopee,
							onChange: (nextDari, nextSampai) => {
								setDariShopee(nextDari);
								setSampaiShopee(nextSampai);
							}
						})
					}),
					muatShopee ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: "Memuat data tersimpan…"
					}) : null,
					!muatShopee && afilTampil.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: "Belum ada ringkasan di tanggal ini."
					}) : null,
					afilTampil.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 grid gap-2",
						children: afilTampil.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "row-card grid gap-1 bg-white px-3 py-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate font-semibold",
										children: item.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[13px] text-muted",
										children: [
											angkaId(item.pesanan),
											" pesanan · ",
											item.klik == null ? "—" : angkaId(item.klik),
											" klik"
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "nums shrink-0 font-semibold",
									children: uang(item.komisiKotorIdr).text
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuDua, {
									label: "Detail",
									terbuka: menuAksi === `detail:${item.accountId}`,
									onBuka: () => setMenuAksi((now) => now === `detail:${item.accountId}` ? "" : `detail:${item.accountId}`),
									onPilih: (jenis) => {
										setMenuAksi("");
										lihatBaris(jenis, item.accountId, item.label);
									}
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuDua, {
									label: "Excel",
									sibuk: unduhSibuk.endsWith(`:${item.accountId}`),
									terbuka: menuAksi === `excel:${item.accountId}`,
									onBuka: () => setMenuAksi((now) => now === `excel:${item.accountId}` ? "" : `excel:${item.accountId}`),
									onPilih: (jenis) => {
										setMenuAksi("");
										unduhExcel(jenis, item.accountId, item.label);
									}
								})]
							})]
						}, item.accountId))
					}) : null,
					afilTampil.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 flex flex-wrap items-center gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-semibold",
								children: "Semua"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuDua, {
								label: "Detail",
								terbuka: menuAksi === "detail:",
								onBuka: () => setMenuAksi((now) => now === "detail:" ? "" : "detail:"),
								onPilih: (jenis) => {
									setMenuAksi("");
									lihatBaris(jenis);
								}
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuDua, {
								label: "Excel",
								sibuk: unduhSibuk.endsWith(":semua"),
								terbuka: menuAksi === "excel:",
								onBuka: () => setMenuAksi((now) => now === "excel:" ? "" : "excel:"),
								onPilih: (jenis) => {
									setMenuAksi("");
									unduhExcel(jenis);
								}
							})
						]
					}) : null,
					unduhPesan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-bad",
						children: unduhPesan
					}) : null
				] })
			}) : null,
			bagian === "affiliate" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "mt-3 rounded-xl border-2 p-3",
				style: {
					borderColor: warna.affiliate,
					background: `${warna.affiliate}14`
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RentangTanggal, {
							dari: dariEco,
							sampai: sampaiEco,
							onChange: (nextDari, nextSampai) => {
								setDariEco(nextDari);
								setSampaiEco(nextSampai);
							}
						})
					}),
					muatEco ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: "Memuat data tersimpan…"
					}) : null,
					!muatEco && eco.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: "Belum ada data tersimpan di tanggal ini."
					}) : null,
					eco.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 grid gap-2",
						children: eco.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "row-card flex items-center justify-between gap-2 bg-white px-3 py-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate font-semibold",
									children: item.nama
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[13px] text-muted",
									children: [angkaId(item.pesanan), " pesanan"]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "nums shrink-0 font-semibold",
								children: uang(item.pendapatan, item.kode).text
							})]
						}, item.nama))
					}) : null
				] })
			}) : null,
			detail && typeof document !== "undefined" ? (0, import_react_dom.createPortal)(/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed inset-0 z-50 flex flex-col bg-bg",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 border-b border-line bg-surface px-3 py-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "padat border border-line bg-surface",
							onClick: () => {
								setDetail(null);
								setBaris([]);
								setKursor(null);
							},
							children: "Kembali"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "truncate text-sm font-semibold",
								children: [
									detail.jenis === "pesanan" ? "Pesanan" : "Klik",
									" · ",
									detail.label
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "truncate text-[12px] text-muted",
								children: [
									dariShopee,
									" – ",
									sampaiShopee,
									" · ",
									angkaId(baris.length),
									" baris"
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "padat bg-accent text-accent-ink",
							disabled: Boolean(unduhSibuk),
							onClick: () => void unduhExcel(detail.jenis, detail.akun || void 0, detail.label),
							children: unduhSibuk ? "…" : "Excel"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-h-0 flex-1 overflow-auto",
					children: [
						muatBaris && baris.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "p-3 text-sm text-muted",
							children: "Membuka lembar…"
						}) : null,
						barisPesan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "p-3 text-sm text-bad",
							children: barisPesan
						}) : null,
						!muatBaris && baris.length === 0 && !barisPesan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "p-3 text-sm text-muted",
							children: "Tidak ada baris di tanggal ini."
						}) : null,
						baris.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "border-collapse text-[12px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "sticky top-0 z-10 bg-[var(--color-warn-bg)]",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "border border-line px-2 py-1 text-left font-semibold text-muted",
									children: "#"
								}), (detail.jenis === "pesanan" ? KOLOM_PESANAN : KOLOM_KLIK).map((kunci) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "whitespace-nowrap border border-line px-2 py-1 text-left font-semibold",
									children: JUDUL_KOLOM[kunci]
								}, kunci))] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: baris.map((row, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: index % 2 ? "bg-[var(--color-warn-bg)]/50" : "bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "border border-line px-2 py-1 text-muted",
									children: index + 1
								}), (detail.jenis === "pesanan" ? KOLOM_PESANAN : KOLOM_KLIK).map((kunci) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: `whitespace-nowrap border border-line px-2 py-1 ${ANGKA_KOLOM.has(kunci) ? "text-right nums" : ""}`,
									children: teksSel(kunci, row)
								}, kunci))]
							}, index)) })]
						}) : null,
						kursor ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "padat border border-line bg-white",
								disabled: muatBaris,
								onClick: () => void lihatBaris(detail.jenis, detail.akun, detail.label, true),
								children: muatBaris ? "Memuat…" : "Muat baris berikut"
							})
						}) : null
					]
				})]
			}), document.body) : null
		]
	});
}
function shopeeLine(detail) {
	if (!detail) return "";
	if (detail.shopeeCode == null && !detail.shopeeMsg) return "";
	const code = detail.shopeeCode == null ? "" : String(detail.shopeeCode);
	const msg = detail.shopeeMsg.trim();
	return `Shopee: ${code}${msg ? ` ${msg}` : ""}`.replace(/\s+/g, " ").trim();
}
function isFail(value) {
	return value.ok === false;
}
function readyMessage(code, message) {
	if (code === "CONFIG_MISSING" || code === "DB_NOT_CONNECTED") return "Layanan belum siap";
	if (code === "FORBIDDEN") return "Kamu tidak punya akses";
	if (code === "RATE_LIMITED") return message.includes("Batas 20") || message.includes("Boleh cek") ? message : "Batas 20 cek per jam tercapai. Coba lagi nanti.";
	return message;
}
function when(value) {
	return formatWibPenuh(value);
}
var badge = {
	valid: "bg-ok-bg text-ok",
	kedaluwarsa: "bg-bad-bg text-bad",
	belum_dicek: "bg-wait-bg text-wait",
	error: "bg-bad-bg text-bad",
	dihapus: "bg-gone-bg text-gone"
};
function statusLabel(status) {
	return status === "kedaluwarsa" ? "perlu token baru" : status;
}
function LoginCard({ onReady }) {
	const [mode, setMode] = (0, import_react.useState)("masuk");
	const [error, setError] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	async function onSubmit(event) {
		event.preventDefault();
		if (busy) return;
		setBusy(true);
		setError("");
		const form = new FormData(event.currentTarget);
		const email = String(form.get("email") ?? "");
		const password = String(form.get("password") ?? "");
		const name = String(form.get("name") ?? "");
		const setupCode = String(form.get("setupCode") ?? "");
		const response = await fetch(mode === "daftar" ? "/api/daftar" : "/api/login", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify(mode === "daftar" ? {
				email,
				password,
				name,
				setupCode
			} : {
				email,
				password
			})
		});
		const body = await response.json().catch(() => null);
		if (response.status === 503 || body?.error?.code === "CONFIG_MISSING") setError("Layanan belum siap");
		else if (response.status === 403 || body?.error?.code === "FORBIDDEN") setError("Kamu tidak punya akses");
		else if (response.status === 429) setError("Terlalu banyak percobaan. Coba lagi nanti.");
		else if (!response.ok) setError(mode === "daftar" ? "Daftar gagal" : "Login gagal");
		else onReady(body?.user?.role ?? "admin");
		setBusy(false);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		onSubmit,
		className: "row-card w-full max-w-sm p-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-display text-2xl font-semibold",
				children: "Masuk admin"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: "Hanya pemilik yang mengelola koneksi API."
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-bad",
				children: error
			}) : null,
			mode === "daftar" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				name: "name",
				placeholder: "Nama",
				required: true,
				className: "field mt-4"
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				name: "email",
				type: "email",
				placeholder: "Email",
				required: true,
				autoComplete: "username",
				className: "field mt-3"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				name: "password",
				type: "password",
				placeholder: "Kata sandi",
				required: true,
				minLength: 8,
				autoComplete: mode === "daftar" ? "new-password" : "current-password",
				className: "field mt-3"
			}),
			mode === "daftar" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "mt-3 block text-sm font-semibold",
				children: ["Kode setup", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					name: "setupCode",
					type: "password",
					required: true,
					autoComplete: "off",
					className: "field mt-1 text-[16px]"
				})]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				disabled: busy,
				className: "tap mt-4 w-full bg-accent text-accent-ink disabled:opacity-60",
				children: busy ? "Memproses…" : mode === "daftar" ? "Buat akun" : "Masuk"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "tap mt-3 w-full justify-center bg-transparent text-sm font-semibold text-accent",
				onClick: () => setMode(mode === "masuk" ? "daftar" : "masuk"),
				children: mode === "masuk" ? "Belum punya akses? Daftar" : "Sudah punya akses? Masuk"
			})
		]
	});
}
function AkunPanel({ saringan, folders = [], bolehPindah = true, onPindah, sembunyiDaftar = false, bebas = false } = {}) {
	const [items, setItems] = (0, import_react.useState)([]);
	const [error, setError] = (0, import_react.useState)("");
	const [fields, setFields] = (0, import_react.useState)({});
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [checkingId, setCheckingId] = (0, import_react.useState)(null);
	const [cekNote, setCekNote] = (0, import_react.useState)(null);
	const [shopeeNote, setShopeeNote] = (0, import_react.useState)("");
	const [label, setLabel] = (0, import_react.useState)("");
	const [token, setToken] = (0, import_react.useState)("");
	const [editId, setEditId] = (0, import_react.useState)(null);
	const [confirmId, setConfirmId] = (0, import_react.useState)(null);
	const [bukaForm, setBukaForm] = (0, import_react.useState)(false);
	const [loaded, setLoaded] = (0, import_react.useState)(false);
	const notReady = error === "Layanan belum siap";
	async function load() {
		const result = await akunList();
		if (isFail(result)) {
			setError(readyMessage(result.error.code, result.error.message));
			setItems([]);
			setLoaded(true);
			return;
		}
		setError("");
		setItems(result.items);
		setLoaded(true);
	}
	(0, import_react.useEffect)(() => {
		load();
	}, []);
	async function submit(event) {
		event.preventDefault();
		if (busy) return;
		setBusy(true);
		setFields({});
		setError("");
		setShopeeNote("");
		const result = editId ? await akunUpdate({ data: {
			id: editId,
			label,
			token: token || void 0
		} }) : await akunCreate({ data: {
			label,
			token,
			bebas
		} });
		setToken("");
		if (isFail(result)) {
			setError(readyMessage(result.error.code, result.error.message));
			setFields(result.error.fields ?? {});
			setShopeeNote(shopeeLine(result.error.detail));
		} else {
			const baruId = "item" in result && result.item && typeof result.item.id === "string" ? result.item.id : "";
			if (!editId && baruId && saringan?.mode === "folder" && saringan.id && saringan.id !== "semua" && saringan.id !== "tanpa") await fetch(`/api/akun-shopee/${baruId}/folder`, {
				method: "PATCH",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ folderId: saringan.id })
			});
			setLabel("");
			setEditId(null);
			setBukaForm(false);
			await load();
			onPindah?.();
		}
		setBusy(false);
	}
	async function cek(id) {
		if (busy) return;
		setBusy(true);
		setCheckingId(id);
		setError("");
		setShopeeNote("");
		setCekNote(null);
		try {
			let failed = null;
			try {
				const result = await akunCek({ data: id });
				if (isFail(result)) failed = result;
			} catch {
				failed = {
					ok: false,
					error: {
						code: "INTERNAL",
						message: "Terjadi kesalahan, coba lagi."
					}
				};
			}
			try {
				await load();
				onPindah?.();
			} catch {}
			if (failed) {
				const message = readyMessage(failed.error.code, failed.error.message);
				const line = shopeeLine(failed.error.detail);
				setError(message);
				setShopeeNote(line);
				setCekNote({
					id,
					message,
					line
				});
			}
		} finally {
			setCheckingId(null);
			setBusy(false);
		}
	}
	async function hapus(id) {
		if (busy) return;
		setBusy(true);
		const result = await akunDelete({ data: id });
		if (isFail(result)) setError(readyMessage(result.error.code, result.error.message));
		else {
			setConfirmId(null);
			await load();
			onPindah?.();
		}
		setBusy(false);
	}
	async function pindah(id, folderId) {
		if (busy) return;
		setBusy(true);
		setError("");
		const response = await fetch(`/api/akun-shopee/${id}/folder`, {
			method: "PATCH",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ folderId })
		});
		const body = await response.json().catch(() => null);
		if (!response.ok) setError(body?.error?.message ?? "Gagal memindahkan akun.");
		else {
			await load();
			onPindah?.();
		}
		setBusy(false);
	}
	const affiliate = folders.find((folder) => folder.nama.toLowerCase() === "affiliate");
	const form = !saringan || saringan.mode === "semua" || saringan.form;
	const terlihat = items.filter((item) => {
		if (!saringan || saringan.mode === "semua") return true;
		if (saringan.ikutNull && !item.folderId) return true;
		return Boolean(saringan.id) && item.folderId === saringan.id;
	}).slice().sort((a, b) => (a.urutan ?? 0) - (b.urutan ?? 0) || a.label.localeCompare(b.label, "id"));
	if (!form && (sembunyiDaftar || terlihat.length === 0) && !error) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: Boolean(bukaForm || editId) ? "mb-3 w-full basis-full space-y-3" : "contents",
		children: [
			notReady ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-line bg-surface p-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-display text-xl",
					children: "Layanan belum siap"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-muted",
					children: "Sambungan data belum diisi di Secrets. Akun tidak bisa disimpan dulu."
				})]
			}) : null,
			error && !notReady ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-bad",
				children: error
			}), shopeeNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-[13px] text-bad",
				children: shopeeNote
			}) : null] }) : null,
			form && !(bukaForm || editId) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "padat border border-line bg-surface",
				onClick: () => setBukaForm(true),
				children: "+ Akun"
			}) : null,
			form && (bukaForm || editId) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: submit,
				className: "row-card p-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold",
							children: editId ? "Ganti token" : bebas ? "Tambah cookie situs" : "Tambah akun"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "text-sm font-semibold text-muted",
							onClick: () => {
								setBukaForm(false);
								setEditId(null);
								setLabel("");
								setToken("");
								setError("");
								setFields({});
							},
							children: "Tutup"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: label,
						onChange: (e) => {
							setLabel(e.target.value);
							setError("");
						},
						placeholder: "Nama, contoh Investing.com",
						required: true,
						className: "field field-padat mt-2"
					}),
					fields.label ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-[13px] text-bad",
						children: fields.label
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						value: token,
						onChange: (e) => {
							setToken(e.target.value);
							setError("");
							setFields({});
						},
						placeholder: bebas ? "Tempel cookie di sini" : "Token Shopee",
						required: !editId,
						autoComplete: "off",
						spellCheck: false,
						rows: 2,
						className: "field token-mask mt-2"
					}),
					fields.token ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-[13px] text-bad",
						children: fields.token
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						disabled: busy,
						className: "padat mt-2 bg-accent text-accent-ink disabled:opacity-60",
						children: busy ? "Menyimpan…" : editId ? "Simpan" : "Tambah"
					})
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `space-y-3 ${sembunyiDaftar ? "hidden" : ""}`,
				children: [
					!loaded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-24 animate-pulse rounded-2xl bg-surface" }) : null,
					loaded && form && terlihat.length === 0 && !error && !sembunyiDaftar ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: "Belum ada akun."
					}) : null,
					terlihat.map((item) => {
						const nilaiFolder = item.folderId ?? affiliate?.id ?? "";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "row-card p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-semibold",
										children: item.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `rounded-full px-2 py-0.5 text-[13px] font-semibold ${badge[item.tokenStatus] ?? "bg-wait-bg"}`,
										children: statusLabel(item.tokenStatus)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-1 text-sm text-muted",
									children: ["Token ••••", item.tokenHint ?? ""]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[13px] text-muted",
									children: [
										"Cek: ",
										when(item.tokenCheckedAt),
										" · Tarik: ",
										when(item.lastPullAt)
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusDurasi, {
									baris: item.barisStatus,
									titik: item.titik14,
									uptime: item.uptime30
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IntervalPilih, {
									value: item.intervalCekMenit,
									onChange: (menit) => {
										fetch(`/api/akun/${item.id}/interval`, {
											method: "POST",
											headers: { "content-type": "application/json" },
											body: JSON.stringify({ menit })
										}).then(() => load());
									}
								}),
								cekNote?.id === item.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-bad",
										children: cekNote.message
									}), cekNote.line ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-[13px] text-bad",
										children: cekNote.line
									}) : null]
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-3 flex flex-wrap gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busy,
											className: "tap bg-ink text-surface disabled:opacity-60",
											onClick: () => cek(item.id),
											children: checkingId === item.id ? "Mengecek…" : "Cek token"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											className: "tap border border-line",
											onClick: () => {
												setEditId(item.id);
												setLabel(item.label);
												setToken("");
											},
											children: "Ganti token"
										}),
										confirmId === item.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busy,
											className: "tap bg-bad text-white",
											onClick: () => hapus(item.id),
											children: "Ya, hapus"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											className: "tap border border-line",
											onClick: () => setConfirmId(null),
											children: "Batal"
										})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											className: "tap border border-bad text-bad",
											onClick: () => setConfirmId(item.id),
											children: "Hapus"
										})
									]
								}),
								bolehPindah && folders.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "mt-3 block min-w-0 text-[13px] text-muted",
									children: ["Folder", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										className: "field mt-1",
										value: nilaiFolder,
										disabled: busy,
										onChange: (event) => {
											const next = event.target.value;
											pindah(item.id, next ? next : null);
										},
										children: [affiliate ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Tanpa folder"
										}), folders.map((folder) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: folder.id,
											children: folder.nama
										}, folder.id))]
									})]
								}) : null
							]
						}, item.id);
					})
				]
			})
		]
	});
}
function KunciMcp() {
	const [kunci, setKunci] = (0, import_react.useState)("");
	const [url, setUrl] = (0, import_react.useState)("");
	const [lihat, setLihat] = (0, import_react.useState)(false);
	const [pesan, setPesan] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	const [sibuk, setSibuk] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		kunciMcpBaca().then((result) => {
			if (isFail(result)) {
				setError(result.error.message);
				return;
			}
			setKunci(result.kunci);
			setUrl(`${window.location.origin}${result.url}`);
		});
	}, []);
	async function salin(teks, label) {
		try {
			await navigator.clipboard.writeText(teks);
			setPesan(`${label} disalin.`);
			setError("");
		} catch {
			setError("Gagal menyalin. Pilih teksnya lalu salin manual.");
		}
	}
	async function baru() {
		if (sibuk || !window.confirm("Kunci lama tidak bisa dipakai lagi. Grok Bot harus dipasang ulang.")) return;
		setSibuk(true);
		setError("");
		setPesan("");
		const result = await kunciMcpBaru();
		setSibuk(false);
		if (isFail(result)) {
			setError(result.error.message);
			return;
		}
		setKunci(result.kunci);
		setLihat(true);
		setPesan("Kunci baru siap. Salin ke Grok Bot.");
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "row-card mb-4 p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-display text-xl",
				children: "Kunci Grok Bot"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: "Tempel URL dan kunci ini di sambungan MCP Grok Bot. Header-nya Bearer."
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-bad",
				children: error
			}) : null,
			pesan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-ok",
				children: pesan
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				className: "mt-3 block text-xs font-semibold text-muted",
				children: "URL"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				readOnly: true,
				value: url,
				className: "field mt-1 text-[16px]"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				className: "mt-3 block text-xs font-semibold text-muted",
				children: "Kunci"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				readOnly: true,
				value: kunci,
				type: lihat ? "text" : "password",
				className: "field mt-1 text-[16px]"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex flex-wrap gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "tap border border-line bg-white",
						disabled: !url,
						onClick: () => void salin(url, "URL"),
						children: "Salin URL"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "tap border border-line bg-white",
						disabled: !kunci,
						onClick: () => void salin(kunci, "Kunci"),
						children: "Salin kunci"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "tap border border-line bg-white",
						disabled: !kunci,
						onClick: () => setLihat((nyala) => !nyala),
						children: lihat ? "Sembunyi" : "Lihat"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "tap border border-bad text-bad",
						disabled: sibuk || !kunci,
						onClick: () => void baru(),
						children: sibuk ? "…" : "Buat ulang"
					})
				]
			})
		]
	});
}
function OwnerAdminForm() {
	const [error, setError] = (0, import_react.useState)("");
	const [done, setDone] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	async function onSubmit(event) {
		event.preventDefault();
		if (busy) return;
		setBusy(true);
		setError("");
		setDone("");
		const form = event.currentTarget;
		const data = new FormData(form);
		const result = await buatAdmin({ data: {
			name: String(data.get("name") ?? ""),
			email: String(data.get("email") ?? ""),
			password: String(data.get("password") ?? "")
		} });
		if (isFail(result)) setError(readyMessage(result.error.code, result.error.message));
		else {
			form.reset();
			setDone("Admin ditambahkan.");
		}
		setBusy(false);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		onSubmit,
		className: "row-card mb-4 p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-display text-xl",
				children: "Tambah admin"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: "Hanya owner. Daftar publik sudah ditutup."
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-bad",
				children: error
			}) : null,
			done ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-ok",
				children: done
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				name: "name",
				placeholder: "Nama",
				required: true,
				className: "field mt-3 text-[16px]"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				name: "email",
				type: "email",
				placeholder: "Email",
				required: true,
				autoComplete: "off",
				className: "field mt-3 text-[16px]"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				name: "password",
				type: "password",
				placeholder: "Kata sandi",
				required: true,
				minLength: 8,
				autoComplete: "new-password",
				className: "field mt-3 text-[16px]"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				disabled: busy,
				className: "tap mt-3 w-full bg-accent text-accent-ink disabled:opacity-60",
				children: busy ? "Memproses…" : "Buat admin"
			})
		]
	});
}
function Workspace({ onLeave, role, who }) {
	const [tab, setTab] = (0, import_react.useState)("koneksi");
	const [accounts, setAccounts] = (0, import_react.useState)([]);
	const [akunSiap, setAkunSiap] = (0, import_react.useState)(false);
	const [akunGagal, setAkunGagal] = (0, import_react.useState)(false);
	const [galatBaru, setGalatBaru] = (0, import_react.useState)(0);
	const [paksa, setPaksa] = (0, import_react.useState)(null);
	const [rentang, setRentang] = (0, import_react.useState)(null);
	const [tarikTerbuka, setTarikTerbuka] = (0, import_react.useState)(false);
	async function muatGalat() {
		try {
			const response = await fetch("/api/galat", {
				cache: "no-store",
				headers: {
					"cache-control": "no-cache",
					pragma: "no-cache"
				}
			});
			const body = await response.json().catch(() => null);
			if (!response.ok || !body) return;
			setGalatBaru(typeof body.jumlahBelumDilihat === "number" ? body.jumlahBelumDilihat : 0);
		} catch {}
	}
	async function tandaiGalat() {
		if ((await fetch("/api/galat/tandai-dilihat", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({})
		})).ok) await muatGalat();
	}
	(0, import_react.useEffect)(() => {
		akunList().then((result) => {
			if (isFail(result)) setAkunGagal(true);
			else {
				setAccounts(result.items);
				setAkunGagal(false);
			}
			setAkunSiap(true);
		});
	}, [tab]);
	(0, import_react.useEffect)(() => {
		muatGalat();
	}, [tab]);
	const leave = () => {
		fetch("/api/logout", { method: "POST" }).finally(onLeave);
	};
	const tabs = [
		{
			key: "koneksi",
			label: "Koneksi",
			Icon: Link2,
			badge: 0
		},
		{
			key: "tarik",
			label: "Tarik data",
			Icon: Download,
			badge: 0
		},
		{
			key: "data",
			label: "Statistik",
			Icon: ChartColumn,
			badge: 0
		},
		{
			key: "log",
			label: "Log",
			Icon: ScrollText,
			badge: 0
		},
		{
			key: "galat",
			label: "Eror",
			Icon: TriangleAlert,
			badge: galatBaru
		},
		{
			key: "pengaturan",
			label: "Pengaturan",
			Icon: Settings,
			badge: 0
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen max-w-full bg-bg text-ink min-[960px]:grid min-[960px]:grid-cols-[260px_1fr]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "desktop-sidebar hidden min-[960px]:sticky min-[960px]:top-0 min-[960px]:flex min-[960px]:h-screen min-[960px]:flex-col min-[960px]:border-r min-[960px]:border-line min-[960px]:px-5 min-[960px]:py-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "brand-mark",
							children: "AC"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-base font-extrabold leading-tight",
							children: "API Center"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-muted",
							children: "Sidiq Workspace"
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: "mt-6 grid gap-1",
						children: tabs.map(({ key, label, Icon, badge }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: `desktop-nav-button tap min-w-0 flex-1 justify-start gap-3 text-left ${tab === key ? "is-active" : ""}`,
								onClick: () => setTab(key),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
									size: 18,
									strokeWidth: 2,
									"aria-hidden": true
								}), label]
							}), badge > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "tap shrink-0 bg-bad px-2 text-white",
								"aria-label": `${badge} eror, saring daftar`,
								onClick: () => {
									setPaksa("galat");
									setTab("koneksi");
								},
								children: badge > 99 ? "99+" : badge
							}) : null]
						}, key))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-auto",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm text-muted",
							children: [role || "admin", who ? ` · ${who}` : ""]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "tap mt-3 w-full border border-bad text-bad",
							onClick: leave,
							children: "Keluar"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "mobile-app-header min-[960px]:hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex min-w-0 items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "brand-mark",
							children: "AC"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-muted",
								children: "API Center Sidiq"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-bold",
								children: tabs.find((item) => item.key === tab)?.label
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "max-w-[42%] truncate rounded-lg bg-[var(--color-warn-bg)] px-2.5 py-1 text-xs font-semibold text-accent",
						children: [role === "owner" ? "Owner" : "Admin", who ? ` · ${who}` : ""]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pb-nav mx-auto w-full min-w-0 max-w-[1040px] overflow-x-clip px-3.5 pt-3.5 min-[480px]:px-5 min-[960px]:px-8 min-[960px]:pt-8",
					children: [
						tab === "koneksi" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KoneksiHome, {
							role,
							accounts,
							akunSiap,
							akunGagal,
							shopee: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AkunPanel, {}),
							galatBaru,
							onOpenGalat: () => setTab("galat"),
							onGalatDilihat: () => void tandaiGalat(),
							paksaSaring: paksa,
							onPaksaSelesai: () => setPaksa(null),
							onAccounts: () => {
								akunList().then((result) => {
									if (!isFail(result)) {
										setAccounts(result.items);
										setAkunGagal(false);
									} else setAkunGagal(true);
								});
							}
						}) : null,
						tab === "tarik" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
								className: "mb-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-bold uppercase tracking-[0.16em] text-accent",
										children: "Sinkronisasi data"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
										className: "mt-1 text-[26px] font-extrabold",
										children: "Tarik data"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-sm text-muted",
										children: "Satukan laporan dari seluruh koneksi dalam satu proses."
									})
								]
							}), role === "owner" || role === "admin" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "hero-card mb-5 p-5 min-[960px]:hidden",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "grid size-11 place-items-center rounded-2xl bg-white/15",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
												size: 21,
												"aria-hidden": true
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "mt-5 text-xl font-extrabold",
											children: "Data terbaru, tanpa langkah rumit"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 text-sm text-white/75",
											children: "Pilih akun, laporan, dan rentang tanggal. Proses berjalan aman di server."
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											className: "tap mt-5 w-full gap-2 bg-white text-accent",
											onClick: () => setTarikTerbuka(true),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
												size: 17,
												"aria-hidden": true
											}), "Tarik sekarang"]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "row-card mb-4 grid grid-cols-3 divide-x divide-line p-4 text-center min-[960px]:hidden",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-lg font-extrabold",
											children: accounts.length
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-muted",
											children: "Akun"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-lg font-extrabold",
											children: "2"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-muted",
											children: "Jenis laporan"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-lg font-extrabold",
											children: "XLSX"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-muted",
											children: "Ekspor"
										})] })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									role: "dialog",
									"aria-modal": "true",
									"aria-label": "Tarik data sekarang",
									className: `${tarikTerbuka ? "fixed flex" : "hidden"} inset-0 z-[70] items-end justify-center min-[960px]:static min-[960px]:z-auto min-[960px]:block`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-label": "Tutup tarik data",
										className: "absolute inset-0 h-full w-full bg-[#21170f]/55 backdrop-blur-sm min-[960px]:hidden",
										onClick: () => setTarikTerbuka(false)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-[1.75rem] bg-bg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl min-[960px]:max-h-none min-[960px]:overflow-visible min-[960px]:rounded-none min-[960px]:bg-transparent min-[960px]:p-0 min-[960px]:shadow-none",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto mb-3 h-1 w-10 rounded-full bg-line min-[960px]:hidden" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mb-4 flex items-center justify-between min-[960px]:hidden",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-bold uppercase tracking-[0.14em] text-accent",
													children: "Sinkronisasi"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
													className: "text-xl font-extrabold",
													children: "Tarik sekarang"
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													className: "tap border border-line bg-white",
													onClick: () => setTarikTerbuka(false),
													children: "Tutup"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TarikDataPanel, {
												accounts,
												akunSiap,
												akunGagal,
												onTampilkan: (dari, sampai) => {
													setRentang({
														dari,
														sampai,
														n: Date.now()
													});
													setTarikTerbuka(false);
													setTab("data");
												},
												onLabel: async (id, label) => {
													const result = await akunUpdate({ data: {
														id,
														label
													} });
													if (!result.ok) return result.error.message;
													setAccounts((now) => now.map((item) => item.id === id ? {
														...item,
														label
													} : item));
													return "";
												}
											})
										]
									})]
								})
							] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-3 text-sm text-muted",
								children: "Hanya owner atau admin yang bisa menarik data."
							})]
						}) : null,
						tab === "data" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
								className: "mb-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-bold uppercase tracking-[0.16em] text-accent",
										children: "Analitik"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
										className: "mt-1 text-[26px] font-extrabold",
										children: "Statistik"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-sm text-muted",
										children: "Pantau performa dan hasil data yang telah tersimpan."
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataIklan, { rentang })]
						}) : null,
						tab === "log" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogPanel, {}) : null,
						tab === "galat" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GalatPanel, {
							galatBaru,
							onTandai: () => void tandaiGalat(),
							onChange: () => void muatGalat()
						}) : null,
						tab === "pengaturan" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
								className: "mb-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-bold uppercase tracking-[0.16em] text-accent",
										children: "Workspace"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
										className: "mt-1 text-[26px] font-extrabold",
										children: "Pengaturan"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-sm text-muted",
										children: "Kelola akses dan preferensi akun Anda."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "row-card flex items-center gap-3 p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "brand-mark",
										children: "AC"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "truncate font-bold",
											children: who || "Pengguna"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-muted",
											children: [role === "owner" ? "Owner" : "Admin", " · API Center Sidiq"]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "rounded-full bg-ok-bg px-2.5 py-1 text-xs font-bold text-ok",
										children: "Aktif"
									})
								]
							}),
							role === "owner" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KunciMcp, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OwnerAdminForm, {})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-4 text-sm text-muted",
								children: "Hanya owner yang bisa menambah admin."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "tap mt-4 w-full border border-bad text-bad min-[960px]:hidden",
								onClick: leave,
								children: "Keluar"
							})
						] }) : null
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "bottom-nav fixed inset-x-0 bottom-0 z-30 border-t border-line bg-nav/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl min-[960px]:hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid h-[4.25rem] grid-cols-6",
					children: tabs.map(({ key, label, Icon, badge }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative flex h-full flex-col items-center justify-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: `bottom-nav-item flex h-full w-full flex-col items-center justify-center gap-1 px-0.5 text-[9px] font-semibold leading-3 min-[380px]:text-[10px] ${tab === key ? "is-active" : ""}`,
							onClick: () => setTab(key),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
								size: 18,
								strokeWidth: tab === key ? 2.4 : 2,
								"aria-hidden": true
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "max-w-full text-center leading-none",
								children: key === "tarik" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									"Tarik",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
									"data"
								] }) : label
							})]
						}), badge > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "absolute right-0.5 top-0.5 z-10 grid min-h-5 min-w-5 place-items-center rounded-full bg-bad px-1 text-[10px] font-bold text-white",
							"aria-label": `${badge} eror, saring daftar`,
							onClick: () => {
								setPaksa("galat");
								setTab("koneksi");
							},
							children: badge > 99 ? "99+" : badge
						}) : null]
					}, key))
				})
			})
		]
	});
}
function NotReady() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "grid min-h-screen place-items-center px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "row-card w-full max-w-sm p-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-3xl",
					children: "API Center Sidiq"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 font-display text-xl",
					children: "Layanan belum siap"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-muted",
					children: "Sambungan data belum lengkap. Akun dan penarikan menunggu secret diisi."
				})
			]
		})
	});
}
function CenterPage({ initial }) {
	const [phase, setPhase] = (0, import_react.useState)(initial.phase);
	const [role, setRole] = (0, import_react.useState)(initial.role);
	const [who, setWho] = (0, import_react.useState)(initial.who);
	if (phase === "unready") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotReady, {});
	if (phase === "login") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "grid min-h-screen place-items-center overflow-x-clip px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "mb-4 text-center font-display text-3xl",
				children: "API Center Sidiq"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoginCard, { onReady: (nextRole) => {
				setRole(nextRole);
				setPhase("app");
			} })]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "min-h-screen max-w-full overflow-x-clip",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Workspace, {
			role,
			who,
			onLeave: () => setPhase("login")
		})
	});
}
//#endregion
export { CenterPage as t };
