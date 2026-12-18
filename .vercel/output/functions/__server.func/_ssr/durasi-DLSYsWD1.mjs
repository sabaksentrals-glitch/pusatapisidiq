//#region node_modules/.nitro/vite/services/ssr/assets/durasi-DLSYsWD1.js
var INTERVAL_CEK = [
	15,
	30,
	60,
	120,
	360,
	720,
	1440
];
function menitValid(value) {
	return INTERVAL_CEK.includes(value);
}
function pad2(n) {
	return String(n).padStart(2, "0");
}
/** WIB tetap (UTC+7, tanpa DST). Sama di server dan peramban, tanpa Intl. */
function pecahWib(value) {
	if (value == null || value === "") return null;
	const ms = value instanceof Date ? value.getTime() : typeof value === "number" ? value : Date.parse(value);
	if (!Number.isFinite(ms)) return null;
	const wib = new Date(ms + 252e5);
	return {
		dd: pad2(wib.getUTCDate()),
		mm: pad2(wib.getUTCMonth() + 1),
		yy: String(wib.getUTCFullYear()),
		hh: pad2(wib.getUTCHours()),
		mi: pad2(wib.getUTCMinutes()),
		ss: pad2(wib.getUTCSeconds())
	};
}
function formatWib(value) {
	const p = pecahWib(value);
	if (!p) return "—";
	return `${p.dd}/${p.mm}/${p.yy} ${p.hh}.${p.mi}`;
}
function formatWibPenuh(value) {
	const p = pecahWib(value);
	if (!p) return "—";
	return `${p.dd}/${p.mm}/${p.yy}, ${p.hh}.${p.mi}.${p.ss}`;
}
function wibDayKey(value) {
	const p = pecahWib(value);
	if (!p) return "";
	return `${p.yy}-${p.mm}-${p.dd}`;
}
function hariKunci(now, count) {
	const [year, month, day] = wibDayKey(now).split("-").map(Number);
	const keys = [];
	for (let i = count - 1; i >= 0; i -= 1) {
		const date = new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1));
		date.setUTCDate(date.getUTCDate() - i);
		const yy = date.getUTCFullYear();
		const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
		const dd = String(date.getUTCDate()).padStart(2, "0");
		keys.push(`${yy}-${mm}-${dd}`);
	}
	return keys;
}
function gangguanPenyedia(kode) {
	return kode === "SOURCE_UNAVAILABLE" || /^SOURCE_HTTP_5\d\d$/.test(kode ?? "");
}
function teksDurasi(input) {
	const now = input.now ?? /* @__PURE__ */ new Date();
	if (input.status === "valid" && input.aktifSejak && !Number.isNaN(input.aktifSejak.getTime())) {
		const ms = Math.max(0, now.getTime() - input.aktifSejak.getTime());
		const hari = Math.floor(ms / 864e5);
		const sejak = formatWib(input.aktifSejak);
		if (hari >= 1) return {
			baris: `Aktif ${hari} hari (sejak ${sejak})`,
			aktifHari: hari
		};
		return {
			baris: `Aktif ${Math.floor(ms / 36e5)} jam (sejak ${sejak})`,
			aktifHari: 0
		};
	}
	if ((input.status === "error" || input.status === "kedaluwarsa") && !gangguanPenyedia(input.kode)) return {
		baris: `Mati sejak ${input.dicekPada && !Number.isNaN(input.dicekPada.getTime()) ? formatWib(input.dicekPada) : "—"}${input.kode ? ` · ${input.kode}` : ""}`,
		aktifHari: null
	};
	return {
		baris: "",
		aktifHari: null
	};
}
/** Agregat harian (satu baris per tanggal) menjadi titik 14 hari dan uptime 30 hari. */
function ringkasHarian(days, now = /* @__PURE__ */ new Date()) {
	const keys = hariKunci(now, 14);
	const byDay = /* @__PURE__ */ new Map();
	let total = 0;
	let valid = 0;
	for (const day of days) {
		if (!day.hari || day.total <= 0) continue;
		const prev = byDay.get(day.hari) ?? {
			total: 0,
			valid: 0
		};
		prev.total += day.total;
		prev.valid += Math.max(0, day.valid);
		byDay.set(day.hari, prev);
		total += day.total;
		valid += Math.max(0, day.valid);
	}
	return {
		titik14: keys.map((key) => {
			const bag = byDay.get(key);
			if (!bag || bag.total <= 0) return "abu";
			return bag.valid === bag.total ? "hijau" : "merah";
		}),
		uptime30: total === 0 ? null : Math.round(100 * valid / total)
	};
}
function jatuhTempo(dicekPada, intervalMenit, now = /* @__PURE__ */ new Date()) {
	if (!dicekPada || Number.isNaN(dicekPada.getTime())) return true;
	return dicekPada.getTime() + intervalMenit * 6e4 <= now.getTime();
}
function pilihJatuhTempo(rows, globalMenit, paksa, now = /* @__PURE__ */ new Date()) {
	if (paksa) return rows.slice();
	return rows.filter((row) => jatuhTempo(row.dicekPada, row.intervalMenit ?? globalMenit, now));
}
//#endregion
export { pilihJatuhTempo as a, pecahWib as i, formatWibPenuh as n, ringkasHarian as o, menitValid as r, teksDurasi as s, formatWib as t };
