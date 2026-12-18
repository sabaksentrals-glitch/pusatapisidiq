import { n as q } from "./db.server-aRWF3eRQ.mjs";
import { a as pilihJatuhTempo } from "./durasi-DLSYsWD1.mjs";
import { t as bacaPengaturanCek } from "./riwayat.server-CoD5r-BD.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/cek-otomatis.server-CdnxwFu1.js
function jeda(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
async function jalankanCekOtomatis(opts) {
	const atur = await bacaPengaturanCek();
	if (!opts.paksa && !atur.aktif) return {
		dilewati: true,
		dicek: 0,
		hasil: []
	};
	const koneksi = await q(`select id, nama, dicek_pada, interval_cek_menit, jenis, path_cek from koneksi_api order by nama`);
	const antrian = [...(await q(`select id, label, token_checked_at, interval_cek_menit
     from affiliate_accounts where deleted_at is null order by label`)).map((row) => ({
		jenis: "shopee",
		id: row.id,
		nama: row.label,
		dicekPada: row.token_checked_at ? new Date(row.token_checked_at) : null,
		intervalMenit: row.interval_cek_menit
	})), ...koneksi.filter((row) => row.jenis === "clickadu" || Boolean(row.path_cek)).map((row) => ({
		jenis: "koneksi",
		id: row.id,
		nama: row.nama,
		dicekPada: row.dicek_pada ? new Date(row.dicek_pada) : null,
		intervalMenit: row.interval_cek_menit
	}))];
	const due = pilihJatuhTempo(antrian, atur.menit, opts.paksa);
	const hasil = [];
	const cekSatu = async (row) => {
		try {
			if (row.jenis === "koneksi") {
				const { checkKoneksiAuto } = await import("./service.server-cdZw0Gyi.mjs");
				const checked = await checkKoneksiAuto(row.id);
				return {
					jenis: row.jenis,
					id: row.id,
					nama: row.nama,
					status: checked.status,
					asal: "otomatis",
					kode: checked.kode
				};
			}
			const { checkTokenAuto } = await import("./service.server-BWmM5cEq.mjs");
			const checked = await checkTokenAuto(row.id);
			return {
				jenis: row.jenis,
				id: row.id,
				nama: row.nama,
				status: checked.status,
				asal: "otomatis",
				kode: checked.kode
			};
		} catch (err) {
			const kode = err && typeof err === "object" && "code" in err ? String(err.code ?? "ERROR") : "ERROR";
			return {
				jenis: row.jenis,
				id: row.id,
				nama: row.nama,
				status: "error",
				asal: "otomatis",
				kode
			};
		}
	};
	if (opts.cepat) {
		const lebar = 6;
		for (let i = 0; i < due.length; i += lebar) hasil.push(...await Promise.all(due.slice(i, i + lebar).map((row) => cekSatu(row))));
	} else for (const [index, row] of due.entries()) {
		if (index > 0) await jeda(2e3);
		hasil.push(await cekSatu(row));
	}
	try {
		const { sinkronModalJikaJatuh } = await import("./ads.server-DeTNm5PO.mjs");
		await sinkronModalJikaJatuh();
	} catch (err) {
		console.error(`sinkron modal: ${err instanceof Error ? err.message : "gagal"}`);
	}
	return {
		dilewati: false,
		dicek: hasil.length,
		hasil
	};
}
//#endregion
export { jalankanCekOtomatis };
