import { r as csvSel, t as amanSel } from "./bersih-DnWA2aPd.mjs";
import { n as formatWibPenuh } from "./durasi-DLSYsWD1.mjs";
import { buatTautan, halamanGalaksion, halamanIklan, halamanKlik, halamanPesanan } from "./baris.server-Cmq-p-5S.mjs";
import { c as tabelExcel } from "./shopee-pull-D-Qu--5G.mjs";
import { deflateRawSync } from "node:zlib";
//#region node_modules/.nitro/vite/services/ssr/assets/ekspor.server-B2hO5JJY.js
var KOLOM = {
	pesanan: [
		{
			judul: "Akun",
			kunci: "akun"
		},
		{
			judul: "Tanggal",
			kunci: "tanggal"
		},
		{
			judul: "Waktu",
			kunci: "waktu",
			waktu: true
		},
		{
			judul: "Order",
			kunci: "orderId"
		},
		{
			judul: "Item",
			kunci: "itemId"
		},
		{
			judul: "Model",
			kunci: "modelId"
		},
		{
			judul: "Nama",
			kunci: "nama"
		},
		{
			judul: "Qty",
			kunci: "qty",
			angka: true
		},
		{
			judul: "Harga",
			kunci: "harga",
			angka: true
		},
		{
			judul: "Total",
			kunci: "total",
			angka: true
		},
		{
			judul: "Komisi",
			kunci: "komisi",
			angka: true
		},
		{
			judul: "Komisi bersih",
			kunci: "komisiBersih",
			angka: true
		},
		{
			judul: "Komisi barang",
			kunci: "komisiBarang",
			angka: true
		},
		{
			judul: "Status",
			kunci: "status"
		},
		{
			judul: "Status mentah",
			kunci: "orderStatus"
		},
		{
			judul: "Tag link 1",
			kunci: "tagLink1"
		},
		{
			judul: "Tag link 2",
			kunci: "tagLink2"
		},
		{
			judul: "Tag link 3",
			kunci: "tagLink3"
		},
		{
			judul: "Tag link 4",
			kunci: "tagLink4"
		},
		{
			judul: "Tag link 5",
			kunci: "tagLink5"
		}
	],
	klik: [
		{
			judul: "Akun",
			kunci: "akun"
		},
		{
			judul: "Tanggal",
			kunci: "tanggal"
		},
		{
			judul: "Waktu",
			kunci: "waktu",
			waktu: true
		},
		{
			judul: "Click id",
			kunci: "clickId"
		},
		{
			judul: "Tag link 1",
			kunci: "tagLink1"
		},
		{
			judul: "Tag link 2",
			kunci: "tagLink2"
		},
		{
			judul: "Tag link 3",
			kunci: "tagLink3"
		},
		{
			judul: "Tag link 4",
			kunci: "tagLink4"
		},
		{
			judul: "Tag link 5",
			kunci: "tagLink5"
		}
	],
	galaksion: [
		{
			judul: "Koneksi",
			kunci: "koneksi"
		},
		{
			judul: "Tanggal",
			kunci: "tanggal"
		},
		{
			judul: "Kampanye",
			kunci: "kampanyeId"
		},
		{
			judul: "Zona",
			kunci: "zonaId"
		},
		{
			judul: "Tayangan",
			kunci: "tayangan",
			angka: true
		},
		{
			judul: "Klik",
			kunci: "klik",
			angka: true
		},
		{
			judul: "Konversi",
			kunci: "konversi",
			angka: true
		},
		{
			judul: "Biaya",
			kunci: "biaya",
			angka: true
		}
	],
	iklan: [
		{
			judul: "Pengiklan",
			kunci: "koneksi"
		},
		{
			judul: "Tanggal",
			kunci: "tanggal"
		},
		{
			judul: "Kampanye",
			kunci: "kampanye"
		},
		{
			judul: "Id kampanye",
			kunci: "kampanyeId"
		},
		{
			judul: "Zona",
			kunci: "zonaId"
		},
		{
			judul: "Negara",
			kunci: "negara"
		},
		{
			judul: "View",
			kunci: "tayangan",
			angka: true
		},
		{
			judul: "Klik",
			kunci: "klik",
			angka: true
		},
		{
			judul: "Konversi",
			kunci: "konversi",
			angka: true
		},
		{
			judul: "Modal",
			kunci: "biaya",
			angka: true
		},
		{
			judul: "CPM",
			kunci: "cpm",
			angka: true
		}
	]
};
function nilai(kolom, row) {
	const raw = row[kolom.kunci];
	if (kolom.waktu) return raw ? formatWibPenuh(raw) : "";
	if (kolom.angka) {
		if (raw == null || raw === "") return "";
		const n = Number(raw);
		return Number.isFinite(n) ? n : "";
	}
	return raw ?? "";
}
async function tiapHalaman(filter, onPage) {
	let setelah = null;
	for (;;) {
		const rows = filter.jenis === "pesanan" ? await halamanPesanan(filter, setelah) : filter.jenis === "klik" ? await halamanKlik(filter, setelah) : filter.jenis === "iklan" ? await halamanIklan(filter, setelah) : await halamanGalaksion(filter, setelah);
		if (!rows.length) return;
		await onPage(rows);
		if (rows.length < 5e3) return;
		const last = rows[rows.length - 1];
		if (filter.jenis === "klik") setelah = String(last.clickId ?? "");
		else if (filter.jenis === "iklan") setelah = `${last.tanggal}|${last.koneksi}|${last.kampanyeId}|${last.zonaId}|${last.negara}`;
		else if (filter.jenis === "galaksion") setelah = `${last.kampanyeId}|${last.zonaId}|${last.tanggal}`;
		else setelah = `${last.orderId}|${last.itemId}|${last.modelId}`;
		if (!setelah || setelah === "||" || setelah === "|") return;
	}
}
function csvBaris(kolom, row) {
	return `${kolom.map((kol) => {
		if (!row) return csvSel(kol.judul);
		return csvSel(nilai(kol, row), Boolean(kol.angka));
	}).join(",")}\n`;
}
async function aliranCsv(filter) {
	const kolom = KOLOM[filter.jenis];
	const encoder = new TextEncoder();
	return new ReadableStream({ async start(controller) {
		try {
			controller.enqueue(encoder.encode(`\uFEFF${csvBaris(kolom, null)}`));
			await tiapHalaman(filter, async (rows) => {
				let chunk = "";
				for (const row of rows) chunk += csvBaris(kolom, row);
				controller.enqueue(encoder.encode(chunk));
			});
			controller.close();
		} catch (err) {
			controller.error(err);
		}
	} });
}
var CRC_TABLE = (() => {
	const table = /* @__PURE__ */ new Uint32Array(256);
	for (let n = 0; n < 256; n += 1) {
		let c = n;
		for (let k = 0; k < 8; k += 1) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
		table[n] = c >>> 0;
	}
	return table;
})();
function crcUpdate(crc, buf) {
	let c = crc;
	for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 255] ^ c >>> 8;
	return c >>> 0;
}
function u16(n) {
	const b = Buffer.alloc(2);
	b.writeUInt16LE(n & 65535);
	return b;
}
function u32(n) {
	const b = Buffer.alloc(4);
	b.writeUInt32LE(n >>> 0);
	return b;
}
function xml(text) {
	const ent = (name) => `&${name};`;
	return text.replaceAll("&", ent("amp")).replaceAll("<", ent("lt")).replaceAll(">", ent("gt")).replaceAll("\"", ent("quot")).replaceAll("'", ent("apos"));
}
function kolomHuruf(index) {
	let n = index + 1;
	let out = "";
	while (n > 0) {
		const m = (n - 1) % 26;
		out = String.fromCharCode(65 + m) + out;
		n = Math.floor((n - 1) / 26);
	}
	return out;
}
function selXml(index, baris, value, angka) {
	const ref = `${kolomHuruf(index)}${baris}`;
	if (angka && typeof value === "number" && Number.isFinite(value)) return `<c r="${ref}"><v>${value}</v></c>`;
	return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(amanSel(value == null ? "" : String(value)))}</t></is></c>`;
}
function lokal(name, crc, size, kompres, method) {
	const nama = Buffer.from(name);
	return Buffer.concat([
		u32(67324752),
		u16(20),
		u16(0),
		u16(method),
		u16(0),
		u16(0),
		u32(crc),
		u32(kompres),
		u32(size),
		u16(nama.length),
		u16(0),
		nama
	]);
}
function pusat(entri) {
	const nama = Buffer.from(entri.name);
	return Buffer.concat([
		u32(33639248),
		u16(20),
		u16(20),
		u16(0),
		u16(entri.method),
		u16(0),
		u16(0),
		u32(entri.crc),
		u32(entri.kompres),
		u32(entri.size),
		u16(nama.length),
		u16(0),
		u16(0),
		u16(0),
		u16(0),
		u32(0),
		u32(entri.offset),
		nama
	]);
}
async function aliranXlsx(filter) {
	const kolom = KOLOM[filter.jenis];
	const kecil = berkasKecil();
	return new ReadableStream({ async start(controller) {
		try {
			const daftar = [];
			let offset = 0;
			const tulisUtuh = (name, isi) => {
				const data = Buffer.from(isi);
				const crc = crcUpdate(4294967295, data) ^ 4294967295;
				const head = lokal(name, crc, data.length, data.length, 0);
				controller.enqueue(head);
				controller.enqueue(data);
				daftar.push({
					name,
					crc,
					size: data.length,
					kompres: data.length,
					offset,
					method: 0
				});
				offset += head.length + data.length;
			};
			for (const [name, isi] of kecil) tulisUtuh(name, isi);
			const namaSheet = "xl/worksheets/sheet1.xml";
			const potongan = [];
			const taruh = (text) => {
				potongan.push(Buffer.from(text));
			};
			taruh(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>`);
			let nomor = 1;
			taruh(`<row r="${nomor}">${kolom.map((kol, i) => selXml(i, nomor, kol.judul, false)).join("")}</row>`);
			nomor += 1;
			await tiapHalaman(filter, async (rows) => {
				let chunk = "";
				for (const row of rows) {
					chunk += `<row r="${nomor}">${kolom.map((kol, i) => selXml(i, nomor, nilai(kol, row), Boolean(kol.angka))).join("")}</row>`;
					nomor += 1;
				}
				taruh(chunk);
			});
			taruh(`</sheetData></worksheet>`);
			const mentah = Buffer.concat(potongan);
			const padat = deflateRawSync(mentah, { level: 1 });
			const crcSheet = crcUpdate(4294967295, mentah) ^ 4294967295;
			const head = lokal(namaSheet, crcSheet, mentah.length, padat.length, 8);
			controller.enqueue(head);
			controller.enqueue(padat);
			daftar.push({
				name: namaSheet,
				crc: crcSheet,
				size: mentah.length,
				kompres: padat.length,
				offset,
				method: 8
			});
			offset += head.length + padat.length;
			const cdAwal = offset;
			let cd = Buffer.alloc(0);
			for (const entri of daftar) cd = Buffer.concat([cd, pusat(entri)]);
			controller.enqueue(cd);
			const eocd = Buffer.concat([
				u32(101010256),
				u16(0),
				u16(0),
				u16(daftar.length),
				u16(daftar.length),
				u32(cd.length),
				u32(cdAwal),
				u16(0)
			]);
			controller.enqueue(eocd);
			controller.close();
		} catch (err) {
			controller.error(err);
		}
	} });
}
function berkasKecil() {
	return [
		["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`],
		["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`],
		["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets>
</workbook>`],
		["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`]
	];
}
function urlUnduh(request, token) {
	const path = `/api/unduh?t=${encodeURIComponent(token)}`;
	if (!request) return path;
	const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
	if (!host || /localhost|127\.0\.0\.1|vercel\.app/i.test(host)) return path;
	return `${request.headers.get("x-forwarded-proto") ?? "https"}://${host}${path}`;
}
async function siapkanUnduh(ownerId, filter, request) {
	const tautan = await buatTautan(ownerId, filter);
	return {
		url: urlUnduh(request, tautan.token),
		hangusAt: tautan.hangusAt,
		jenis: filter.jenis,
		format: filter.format
	};
}
function namaBerkas(filter) {
	return `${filter.jenis}-${filter.dari}-${filter.sampai}.${filter.format}`;
}
async function badanUnduh(filter) {
	if (filter.jenis === "pesanan" || filter.jenis === "klik") {
		const { bacaBerkas, pecahBerkas } = await import("./berkas-tarik.server-DwAIaxNP.mjs");
		const simpan = await bacaBerkas(filter.akun?.split(",").map((item) => item.trim()).filter(Boolean) ?? [], filter.dari, filter.sampai, filter.jenis);
		if (simpan.length) return balasUnduh(aliranXlsxMentah(susunBerkas(simpan, pecahBerkas)), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", `${filter.jenis}-${filter.dari}-${filter.sampai}.xlsx`);
	}
	return balasUnduh(filter.format === "xlsx" ? await aliranXlsx(filter) : await aliranCsv(filter), filter.format === "xlsx" ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "text/csv; charset=utf-8", namaBerkas(filter));
}
function susunBerkas(simpan, _pecah) {
	const keluar = [];
	let kepala = null;
	for (const file of simpan) {
		const tabel = tabelExcel(file.isi);
		if (!tabel.length) continue;
		const judul = tabel[0] ?? [];
		if (!kepala) {
			kepala = [
				"Akun",
				"Tanggal",
				...judul
			];
			keluar.push(kepala);
		}
		for (const row of tabel.slice(1)) {
			if (!row.some((sel) => sel.trim())) continue;
			keluar.push([
				file.label,
				file.tanggal.slice(0, 10),
				...row
			]);
		}
	}
	return keluar;
}
function aliranXlsxMentah(baris) {
	const kecil = berkasKecil();
	return new ReadableStream({ start(controller) {
		try {
			const daftar = [];
			let offset = 0;
			const tulisUtuh = (name, isi) => {
				const data = Buffer.from(isi);
				const crc = crcUpdate(4294967295, data) ^ 4294967295;
				const head = lokal(name, crc, data.length, data.length, 0);
				controller.enqueue(head);
				controller.enqueue(data);
				daftar.push({
					name,
					crc,
					size: data.length,
					kompres: data.length,
					offset,
					method: 0
				});
				offset += head.length + data.length;
			};
			for (const [name, isi] of kecil) tulisUtuh(name, isi);
			const namaSheet = "xl/worksheets/sheet1.xml";
			const potongan = [];
			let nomor = 1;
			potongan.push(Buffer.from(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>`));
			for (const row of baris) {
				potongan.push(Buffer.from(`<row r="${nomor}">${row.map((sel, i) => selXml(i, nomor, sel, false)).join("")}</row>`));
				nomor += 1;
			}
			potongan.push(Buffer.from(`</sheetData></worksheet>`));
			const mentah = Buffer.concat(potongan);
			const padat = deflateRawSync(mentah, { level: 1 });
			const crcSheet = crcUpdate(4294967295, mentah) ^ 4294967295;
			const head = lokal(namaSheet, crcSheet, mentah.length, padat.length, 8);
			controller.enqueue(head);
			controller.enqueue(padat);
			daftar.push({
				name: namaSheet,
				crc: crcSheet,
				size: mentah.length,
				kompres: padat.length,
				offset,
				method: 8
			});
			offset += head.length + padat.length;
			const cdAwal = offset;
			let cd = Buffer.alloc(0);
			for (const entri of daftar) cd = Buffer.concat([cd, pusat(entri)]);
			controller.enqueue(cd);
			controller.enqueue(Buffer.concat([
				u32(101010256),
				u16(0),
				u16(0),
				u16(daftar.length),
				u16(daftar.length),
				u32(cd.length),
				u32(cdAwal),
				u16(0)
			]));
			controller.close();
		} catch (err) {
			controller.error(err);
		}
	} });
}
function balasUnduh(stream, tipe, nama) {
	return new Response(stream, {
		status: 200,
		headers: {
			"content-type": tipe,
			"content-disposition": `attachment; filename="${nama}"`,
			"cache-control": "no-store",
			"x-content-type-options": "nosniff"
		}
	});
}
//#endregion
export { badanUnduh, siapkanUnduh };
