import { n as q } from "./db.server-aRWF3eRQ.mjs";
import { s as tabelCsv } from "./shopee-pull-D-Qu--5G.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/berkas-tarik.server-DwAIaxNP.js
async function simpanBerkas(accountId, hari, jenis, bagian, csv) {
	const teks = csv.replace(/^\uFEFF/, "").trim();
	await q(`insert into tarik_berkas (account_id, tanggal, jenis, bagian, isi)
     values ($1::uuid, $2::date, $3, $4, $5)
     on conflict (account_id, tanggal, jenis, bagian)
     do update set isi = excluded.isi, disimpan_at = now()`, [
		accountId,
		hari,
		jenis,
		bagian,
		teks
	], 8e3);
}
function pecahBerkas(csv) {
	return tabelCsv(csv);
}
function hitungIsi(jenis, csv, kumpulan) {
	const tabel = pecahBerkas(csv);
	if (tabel.length <= 1) return 0;
	const kepala = (tabel[0] ?? []).map((sel) => sel.toLowerCase());
	if (jenis === "klik") return tabel.length - 1;
	const idx = kepala.findIndex((sel) => /order/.test(sel) && /id|sn|no/.test(sel));
	const kolom = idx >= 0 ? idx : 0;
	const unik = kumpulan ?? /* @__PURE__ */ new Set();
	const awal = unik.size;
	for (const row of tabel.slice(1)) {
		const id = row[kolom]?.trim();
		if (id) unik.add(id);
	}
	return unik.size - awal;
}
async function bacaBerkas(akun, dari, sampai, jenis) {
	return q(`select b.account_id::text as "accountId", a.label, b.tanggal::text as tanggal, b.isi
     from tarik_berkas b
     join affiliate_accounts a on a.id = b.account_id
     where b.jenis = $1
       and b.tanggal between $2::date and $3::date
       and ($4::uuid[] is null or b.account_id = any($4::uuid[]))
     order by a.label, b.tanggal, b.bagian`, [
		jenis,
		dari,
		sampai,
		akun.length ? akun : null
	], 2e4);
}
async function hitungBerkasAkun(akun, dari, sampai, jenis) {
	const rows = await bacaBerkas(akun, dari, sampai, jenis);
	const peta = /* @__PURE__ */ new Map();
	for (const row of rows) {
		const ada = peta.get(row.accountId) ?? {
			label: row.label,
			unik: /* @__PURE__ */ new Set(),
			n: 0
		};
		if (jenis === "pesanan") ada.n += hitungIsi(jenis, row.isi, ada.unik);
		else ada.n += hitungIsi(jenis, row.isi);
		peta.set(row.accountId, ada);
	}
	return [...peta.entries()].map(([id, item]) => ({
		id,
		label: item.label,
		jumlah: item.n
	}));
}
async function hitungCekAkun(akun, dari, sampai) {
	const { ringkasPesananCek, ringkasKlikCek } = await import("./shopee-pull-D-Qu--5G.mjs").then((n) => n.o).then((n) => n.s);
	const [pesanan, klik] = await Promise.all([bacaBerkas(akun, dari, sampai, "pesanan"), bacaBerkas(akun, dari, sampai, "klik")]);
	const peta = /* @__PURE__ */ new Map();
	const pastikan = (id, label) => {
		const ada = peta.get(id) ?? {
			label,
			pesanan: 0,
			klik: 0,
			komisi: 0,
			tag: /* @__PURE__ */ new Map()
		};
		peta.set(id, ada);
		return ada;
	};
	const slot = (ada, nama) => {
		const adaTag = ada.tag.get(nama) ?? {
			pesanan: 0,
			klik: 0,
			komisi: 0
		};
		ada.tag.set(nama, adaTag);
		return adaTag;
	};
	for (const row of pesanan) {
		const ada = pastikan(row.accountId, row.label);
		const ringkas = ringkasPesananCek(row.isi);
		if (!ringkas) {
			ada.pesanan += hitungIsi("pesanan", row.isi);
			continue;
		}
		ada.pesanan += ringkas.pesanan;
		ada.komisi += ringkas.komisi;
		for (const [nama, angka] of ringkas.tag) {
			const bagian = slot(ada, nama);
			bagian.pesanan += angka.pesanan;
			bagian.komisi += angka.komisi;
		}
	}
	for (const row of klik) {
		const ada = pastikan(row.accountId, row.label);
		const ringkas = ringkasKlikCek(row.isi);
		if (!ringkas.klik) {
			ada.klik += hitungIsi("klik", row.isi);
			continue;
		}
		ada.klik += ringkas.klik;
		for (const [nama, jumlah] of ringkas.tag) slot(ada, nama).klik += jumlah;
	}
	return [...peta.entries()].map(([id, item]) => ({
		id,
		label: item.label,
		pesanan: item.pesanan,
		klik: item.klik,
		komisi: item.komisi,
		tag: [...item.tag.entries()].map(([nama, angka]) => ({
			nama,
			...angka
		})).sort((a, b) => a.nama.localeCompare(b.nama, "id"))
	}));
}
//#endregion
export { bacaBerkas, hitungBerkasAkun, hitungCekAkun, pecahBerkas, simpanBerkas };
