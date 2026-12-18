import { r as __exportAll } from "../_runtime.mjs";
import { c as __exportAll$1 } from "./ssr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/shopee-pull-D-Qu--5G.js
var shopee_pull_D_Qu__5G_exports = /* @__PURE__ */ __exportAll({
	a: () => pesananExportQuery,
	c: () => tabelCsv,
	i: () => konkurensiShopee,
	l: () => tabelExcel,
	n: () => PULL_HENTI,
	o: () => rollupJobStatus,
	r: () => clickExportQuery,
	s: () => shopee_pull_exports,
	t: () => PULL_BATAS_MS
});
var shopee_pull_exports = /* @__PURE__ */ __exportAll$1({
	BACKOFF_429_MS: () => BACKOFF_429_MS,
	CLICK_PATH: () => CLICK_PATH,
	COBA_429: () => 2,
	JEDA_HALAMAN_MS: () => 300,
	JEDA_MAKS_MS: () => JEDA_MAKS_MS,
	KLIK_CURIGA: () => 50,
	KLIK_OFFSET_MAKS: () => KLIK_OFFSET_MAKS,
	KONKUREN_SHOPEE: () => 3,
	PULL_BATAS_MS: () => PULL_BATAS_MS,
	PULL_HENTI: () => PULL_HENTI,
	REPORT_PAGE_SIZE: () => 500,
	REPORT_PATH: () => REPORT_PATH,
	SHOPEE_PAGE_SIZE: () => 500,
	clickExportQuery: () => clickExportQuery,
	konkurensiShopee: () => konkurensiShopee,
	pesananExportQuery: () => pesananExportQuery,
	ringkasKlikCek: () => ringkasKlikCek,
	ringkasPesananCek: () => ringkasPesananCek,
	rollupJobStatus: () => rollupJobStatus,
	tabelCsv: () => tabelCsv,
	tabelExcel: () => tabelExcel
});
function konkurensiShopee() {
	const raw = Number(process.env.KONKUREN_SHOPEE ?? 3);
	if (raw === 1 || raw === 2 || raw === 3) return raw;
	return 3;
}
var PULL_BATAS_MS = 12e5;
function bounds(day) {
	return {
		start: Math.floor((/* @__PURE__ */ new Date(`${day}T00:00:00+07:00`)).getTime() / 1e3),
		end: Math.floor((/* @__PURE__ */ new Date(`${day}T23:59:59+07:00`)).getTime() / 1e3)
	};
}
function clickExportQuery(day) {
	const span = bounds(day);
	return {
		click_time_s: span.start,
		click_time_e: span.end
	};
}
function pesananExportQuery(day) {
	const span = bounds(day);
	return {
		purchase_time_s: span.start,
		purchase_time_e: span.end,
		version: 1
	};
}
function kunciKolomCsv(header) {
	return header.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
}
function pecahCsv(text, pemisah = ",") {
	const src = text.charCodeAt(0) === 65279 ? text.slice(1) : text.replace(/^\uFEFF/, "");
	const baris = [];
	let row = [];
	let cur = "";
	let kutip = false;
	for (let i = 0; i < src.length; i++) {
		const ch = src[i] ?? "";
		if (kutip) {
			if (ch === "\"") {
				if (src[i + 1] === "\"") {
					cur += "\"";
					i += 1;
				} else kutip = false;
			} else cur += ch;
		} else if (ch === "\"") kutip = true;
		else if (ch === pemisah) {
			row.push(cur);
			cur = "";
		} else if (ch === "\n") {
			row.push(cur);
			if (row.some((cell) => cell.trim())) baris.push(row);
			row = [];
			cur = "";
		} else if (ch !== "\r") cur += ch;
	}
	if (cur.length || row.length) {
		row.push(cur);
		if (row.some((cell) => cell.trim())) baris.push(row);
	}
	return baris;
}
function indeksNama(header, nama) {
	for (const cari of nama) {
		const i = header.indexOf(cari);
		if (i >= 0) return i;
	}
	return -1;
}
function jenisKolom(nama) {
	if (/persen|percent|rate|persentase/.test(nama)) return "persen";
	if (/status/.test(nama)) return "status";
	if (/waktu|time|date|tanggal/.test(nama)) return "waktu";
	if (/commission|komisi|harga|price|amount|nilai|fee|pembelian|refund|pengembalian|value/.test(nama)) return "uang";
	if (/(^|[^a-z])id$|idpesanan|orderid|ordersn|itemid|modelid|shopid|checkout|clickid|idklik/.test(nama) || nama.endsWith("id")) return "id";
	return "teks";
}
function bentukSel(sel) {
	const s = sel.trim();
	if (!s || s === "-") return "kosong";
	if (s.includes("%")) return "persen";
	if (/^(pending|tertunda|completed|selesai|cancelled|canceled|dibatalkan|unpaid|paid|invalid|valid)$/i.test(s)) return "status";
	if (/^\d{4}[-/]\d{2}[-/]\d{2}/.test(s) || /^\d{2}[-/]\d{2}[-/]\d{4}/.test(s)) return "waktu";
	if (/^-?\d[\d.,]*$/.test(s)) return "uang";
	return "teks";
}
function skorBaris(tipe, cells) {
	let skor = 0;
	for (let i = 0; i < tipe.length; i++) {
		const bentuk = bentukSel(cells[i] ?? "");
		const kolom = tipe[i] ?? "teks";
		if (bentuk === "kosong") skor += 1;
		else if (kolom === "uang" && bentuk === "persen") skor -= 8;
		else if (kolom === "persen" && bentuk === "persen") skor += 4;
		else if (kolom === "status" && bentuk === "status") skor += 4;
		else if (kolom === "uang" && bentuk === "uang") skor += 3;
		else if (kolom === "id" && bentuk === "uang") skor += 2;
		else if (kolom === "waktu" && bentuk === "waktu") skor += 3;
		else if (kolom === "teks") skor += 1;
		else skor -= 1;
	}
	return skor;
}
function gabungTeks(cells, di, lebih, n) {
	const baris = [
		...cells.slice(0, di),
		cells.slice(di, di + lebih + 1).map((sel) => sel.trim()).join(", "),
		...cells.slice(di + lebih + 1)
	];
	return baris.length === n ? baris : null;
}
function persenDiUang(tipe, cells) {
	for (let i = 0; i < tipe.length; i++) if (tipe[i] === "uang" && (cells[i] ?? "").includes("%")) return true;
	return false;
}
function rapikanBaris(tipe, cells) {
	const n = tipe.length;
	if (cells.length === n) return cells;
	if (cells.length < n) return [...cells, ...Array(n - cells.length).fill("")];
	const lebih = cells.length - n;
	const batasUang = tipe.findIndex((kolom) => kolom === "uang" || kolom === "persen");
	const teks = tipe.flatMap((kolom, i) => kolom === "teks" && (batasUang < 0 || i < batasUang) ? [i] : []);
	const urut = (teks.length ? teks : [0]).reverse();
	const cepat = gabungTeks(cells, urut[0] ?? 0, lebih, n);
	if (cepat && !persenDiUang(tipe, cepat)) return cepat;
	let terbaik = cepat ?? cells.slice(0, n);
	let nilai = cepat ? skorBaris(tipe, cepat) : -1e3;
	for (let k = 1; k < urut.length && k < 4; k++) {
		const baris = gabungTeks(cells, urut[k] ?? 0, lebih, n);
		if (!baris) continue;
		const skor = skorBaris(tipe, baris);
		if (skor > nilai) {
			nilai = skor;
			terbaik = baris;
		}
	}
	return terbaik;
}
/** Parse CSV lalu rapikan baris yang koma di nama barang menggeser kolom. */
function tabelCsv(csv) {
	const kepala = csv.slice(0, csv.indexOf("\n") < 0 ? csv.length : csv.indexOf("\n"));
	const koma = (kepala.match(/,/g) ?? []).length;
	const titikKoma = (kepala.match(/;/g) ?? []).length;
	const tabel = pecahCsv(csv, titikKoma > koma ? ";" : ",");
	if (tabel.length < 2) return tabel;
	const tipe = tabel[0].map((sel) => jenisKolom(kunciKolomCsv(sel)));
	return [tabel[0], ...tabel.slice(1).map((row) => rapikanBaris(tipe, row))];
}
var ARTI_HEADER = {
	affiliatenetcommission: "Komisi Bersih",
	affiliatenetcommissionrp: "Komisi Bersih",
	komisibersih: "Komisi Bersih",
	komisibersihaffiliate: "Komisi Bersih",
	komisibersihaffiliaterp: "Komisi Bersih",
	affiliateitemcommission: "Komisi Barang",
	affiliateitemcommissionrp: "Komisi Barang",
	affiliateordercommission: "Komisi Pesanan",
	affiliateordercommissionrp: "Komisi Pesanan",
	affiliateitemstatus: "Status Komisi",
	affiliatecommissionstatus: "Status Komisi",
	orderid: "ID Pesanan",
	ordersn: "ID Pesanan",
	idpesanan: "ID Pesanan",
	orderstatus: "Status Pesanan",
	statuspesanan: "Status Pesanan",
	itemname: "Nama Barang",
	productname: "Nama Barang",
	namabarang: "Nama Barang",
	shopname: "Nama Toko",
	namatoko: "Nama Toko",
	purchasevalue: "Nilai Pembelian",
	nilaipembelian: "Nilai Pembelian",
	nilaipembelianrp: "Nilai Pembelian",
	clickid: "ID Klik",
	idklik: "ID Klik",
	clicktime: "Waktu Klik",
	waktuklik: "Waktu Klik",
	subid1: "Tag link 1",
	subid2: "Tag link 2",
	subid3: "Tag link 3",
	subid4: "Tag link 4",
	subid5: "Tag link 5"
};
function tulisAngka(raw) {
	let s = raw.trim().replace(/rp/gi, "").replace(/\s/g, "");
	if (!s || s === "-") return raw.trim();
	const persen = s.endsWith("%");
	if (persen) s = s.slice(0, -1);
	const negatif = s.startsWith("-");
	if (negatif) s = s.slice(1);
	const koma = s.lastIndexOf(",");
	const titik = s.lastIndexOf(".");
	if (koma >= 0 && titik >= 0) s = koma > titik ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
	else if (koma >= 0) {
		const pecah = s.split(",");
		const ekor = pecah[pecah.length - 1] ?? "";
		s = pecah.length === 2 && ekor.length !== 3 ? `${pecah[0]}.${ekor}` : pecah.join("");
	} else if (titik >= 0) {
		const pecah = s.split(".");
		s = pecah.length > 2 ? pecah.join("") : `${pecah[0]}.${pecah[1] ?? ""}`;
	}
	const n = Number(s);
	if (!Number.isFinite(n)) return raw.trim();
	const abs = Math.abs(n);
	const [utuh, pecah = ""] = (persen ? abs.toFixed(2) : abs.toFixed(4).replace(/\.?0+$/, "")).split(".");
	const ribuan = (utuh || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
	const teks = `${negatif ? "-" : ""}${pecah ? `${ribuan},${pecah}` : ribuan}`;
	return persen ? `${teks}%` : teks;
}
function tulisStatus(raw) {
	const kunci = kunciKolomCsv(raw);
	if (kunci === "pending" || kunci === "unpaid") return "Tertunda";
	if (kunci === "completed" || kunci === "paid") return "Selesai";
	if (kunci === "cancelled" || kunci === "canceled") return "Dibatalkan";
	return raw.trim();
}
/** Tabel untuk Excel: kolom rata, judul Indonesia, angka memakai koma desimal. */
function tabelExcel(csv) {
	const tabel = tabelCsv(csv);
	if (!tabel.length) return [];
	const tipe = tabel[0].map((sel) => jenisKolom(kunciKolomCsv(sel)));
	return [tabel[0].map((sel) => ARTI_HEADER[kunciKolomCsv(sel)] ?? sel.trim()), ...tabel.slice(1).map((row) => row.map((sel, i) => {
		const kolom = tipe[i] ?? "teks";
		if (kolom === "uang" && sel.includes("%")) return "";
		if (kolom === "uang" || kolom === "persen") return tulisAngka(sel);
		if (kolom === "status") return tulisStatus(sel);
		return sel.trim();
	}))];
}
function rupiahCsv(raw) {
	let s = raw.trim().replace(/rp/gi, "").replace(/\s/g, "");
	if (!s || s === "-" || s.includes("%")) return 0;
	const negatif = s.startsWith("-");
	if (negatif) s = s.slice(1);
	const koma = s.lastIndexOf(",");
	const titik = s.lastIndexOf(".");
	if (koma >= 0 && titik >= 0) s = koma > titik ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
	else if (koma >= 0) {
		const pecah = s.split(",");
		const ekor = pecah[pecah.length - 1] ?? "";
		s = pecah.length === 2 && ekor.length !== 3 ? `${pecah[0]}.${ekor}` : pecah.join("");
	} else if (titik >= 0) {
		const pecah = s.split(".");
		s = pecah.length > 2 ? pecah.join("") : `${pecah[0]}.${pecah[1] ?? ""}`;
	}
	const n = Number(s);
	if (!Number.isFinite(n)) return 0;
	const hasil = Math.round(n);
	return negatif ? -hasil : hasil;
}
var NAMA_BERSIH = [
	"affiliatenetcommission",
	"affiliatenetcommissionrp",
	"komisibersihaffiliaterp",
	"komisibersihaffiliate",
	"komisibersih"
];
var NAMA_PESANAN = [
	"idpesanan",
	"orderid",
	"ordersn",
	"nomorpesanan"
];
/** Hitung pesanan dan komisi bersih tanpa menyusun ulang seluruh baris. */
function ringkasPesananCek(csv) {
	const tabel = tabelCsv(csv);
	if (!tabel.length) return null;
	const header = tabel[0].map(kunciKolomCsv);
	const iOrder = indeksNama(header, NAMA_PESANAN);
	if (iOrder < 0) return null;
	const iBersih = indeksNama(header, NAMA_BERSIH);
	const iSub = indeksNama(header, ["subid1", "taglink1"]);
	const unik = /* @__PURE__ */ new Set();
	const tag = /* @__PURE__ */ new Map();
	let pesanan = 0;
	let komisi = 0;
	for (let i = 1; i < tabel.length; i++) {
		const cells = tabel[i] ?? [];
		const orderId = (cells[iOrder] ?? "").trim();
		if (!orderId || NAMA_PESANAN.includes(kunciKolomCsv(orderId))) continue;
		const bersih = iBersih >= 0 ? rupiahCsv(cells[iBersih] ?? "") : 0;
		const nama = iSub >= 0 ? (cells[iSub] ?? "").trim() : "";
		const baru = !unik.has(orderId);
		if (baru) {
			unik.add(orderId);
			pesanan += 1;
		}
		komisi += bersih;
		const slot = tag.get(nama) ?? {
			pesanan: 0,
			komisi: 0
		};
		if (baru) slot.pesanan += 1;
		slot.komisi += bersih;
		tag.set(nama, slot);
	}
	return {
		pesanan,
		komisi,
		tag
	};
}
/** Hitung klik dari nama kolom, tanpa menyimpan tiap baris. */
function ringkasKlikCek(csv) {
	const tabel = tabelCsv(csv);
	const tag = /* @__PURE__ */ new Map();
	if (tabel.length < 2) return {
		klik: 0,
		tag
	};
	const header = tabel[0].map(kunciKolomCsv);
	const iId = indeksNama(header, [
		"clickid",
		"idklik",
		"clicksid",
		"klikid"
	]);
	const iSub = indeksNama(header, ["subid1", "taglink1"]);
	const iGabung = indeksNama(header, ["subid", "subids"]);
	const unik = iId >= 0 ? /* @__PURE__ */ new Set() : null;
	let klik = 0;
	for (let i = 1; i < tabel.length; i++) {
		const cells = tabel[i] ?? [];
		if (unik) {
			const id = (cells[iId] ?? "").trim();
			if (!id || unik.has(id) || kunciKolomCsv(id) === "clickid") continue;
			unik.add(id);
		} else if (!cells.some((sel) => sel.trim())) continue;
		klik += 1;
		const nama = iSub >= 0 ? (cells[iSub] ?? "").trim() : iGabung >= 0 ? ((cells[iGabung] ?? "").split("-")[0] ?? "").trim() : "";
		tag.set(nama, (tag.get(nama) ?? 0) + 1);
	}
	return {
		klik,
		tag
	};
}
function rollupJobStatus(codes) {
	if (!codes.length) return "gagal";
	let hard = 0;
	let bad = 0;
	for (const code of codes) {
		if (!code) continue;
		bad += 1;
		if (code !== "SHOPEE_EMPTY_SUSPECT" && code !== "DASHBOARD_UNAVAILABLE" && code !== "CLICK_REPORT_UNAVAILABLE") hard += 1;
	}
	if (hard === codes.length) return "gagal";
	if (bad) return "sebagian";
	return "selesai";
}
var PULL_HENTI = "PULL_HENTI";
//#endregion
export { rollupJobStatus as a, tabelExcel as c, pesananExportQuery as i, clickExportQuery as n, shopee_pull_D_Qu__5G_exports as o, konkurensiShopee as r, tabelCsv as s, PULL_BATAS_MS as t };
