import { t as AppError } from "./admin-middleware-aM2o2XAu.mjs";
import { a as sisipGalat, d as kodeAman, f as kodeDomain, l as aksiDari, n as q, p as pesanGalat, u as endpointAman } from "./db.server-aRWF3eRQ.mjs";
import { r as visibleOwner } from "./access.server-lKlV_TwL.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/galat.server-DxBOYRPh.js
var SUMBER = `
select l.waktu as waktu,
       l.nama_koneksi as koneksi,
       l.koneksi_id::text as koneksi_id,
       coalesce(f.nama, case when a.id is not null then 'Affiliate' else 'Tanpa folder' end) as folder,
       l.asal as aksi,
       l.metode as metode,
       l.path as path,
       l.status_http as status_http,
       l.kode_error as kode
from log_panggilan_api l
left join koneksi_api k on k.id = l.koneksi_id
left join folder_koneksi f on f.id = k.folder_id
left join affiliate_accounts a on a.id = l.koneksi_id
where l.asal is distinct from 'daftar'
  and l.waktu > now() - interval '90 days'
  and (l.kode_error is not null or coalesce(l.status_http, 0) >= 400)
  and ($1::text is null or l.owner_id = $1 or k.owner_id = $1 or a.owner_user_id = $1)
union all
select coalesce(j.finished_at, j.started_at) as waktu,
       coalesce(elem->>'label', 'Shopee') as koneksi,
       elem->>'accountId' as koneksi_id,
       'Affiliate' as folder,
       'tarik' as aksi,
       split_part(coalesce(elem->'detail'->>'endpoint', 'GET /tarik'), ' ', 1) as metode,
       coalesce(elem->'detail'->>'endpoint', 'GET /tarik') as path,
       case when coalesce(elem->'detail'->>'httpStatus', '') ~ '^[0-9]{3}$'
            then (elem->'detail'->>'httpStatus')::int else null end as status_http,
       elem->>'errorCode' as kode
from pull_jobs j
cross join lateral jsonb_array_elements(case when jsonb_typeof(j.hasil) = 'array' then j.hasil else '[]'::jsonb end) elem
where coalesce(j.finished_at, j.started_at) > now() - interval '90 days'
  and ($1::text is null or j.owner_user_id = $1)
union all
select coalesce(j.finished_at, j.started_at) as waktu,
       coalesce(nullif(elem->>'koneksi', ''), 'Iklan') as koneksi,
       k.id::text as koneksi_id,
       coalesce(f.nama, 'Tanpa folder') as folder,
       'tarik' as aksi,
       'GET' as metode,
       '/tarik' as path,
       null as status_http,
       elem->>'errorCode' as kode
from pull_jobs_iklan j
cross join lateral jsonb_array_elements(case when jsonb_typeof(j.hasil) = 'array' then j.hasil else '[]'::jsonb end) elem
left join koneksi_api k on lower(k.nama) = lower(elem->>'koneksi') and ($1::text is null or k.owner_id = $1)
left join folder_koneksi f on f.id = k.folder_id
where coalesce(j.finished_at, j.started_at) > now() - interval '90 days'
  and ($1::text is null or j.owner_id = $1)
union all
select r.dicek_at as waktu,
       coalesce(k.nama, a.label, '—') as koneksi,
       r.ref_id::text as koneksi_id,
       coalesce(f.nama, case when a.id is not null then 'Affiliate' else 'Tanpa folder' end) as folder,
       r.asal as aksi,
       'GET' as metode,
       case when r.asal = 'tarik' then '/tarik' else '/cek' end as path,
       null as status_http,
       r.kode_error as kode
from riwayat_status r
left join koneksi_api k on r.jenis = 'koneksi' and k.id = r.ref_id
left join folder_koneksi f on f.id = k.folder_id
left join affiliate_accounts a on r.jenis = 'shopee' and a.id = r.ref_id
where r.status in ('error', 'kedaluwarsa')
  and r.kode_error is not null
  and r.dicek_at > now() - interval '90 days'
  and ($1::text is null or k.owner_id = $1 or a.owner_user_id = $1)
  and not exists (
    select 1 from log_panggilan_api l
    where l.koneksi_id = r.ref_id
      and l.kode_error is not null
      and l.waktu between r.dicek_at - interval '3 minutes' and r.dicek_at + interval '3 minutes'
  )
`;
function hari(value, field) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new AppError(400, "VALIDATION_ERROR", "Tanggal tidak valid", { [field]: "YYYY-MM-DD" });
	return /* @__PURE__ */ new Date(`${value}T00:00:00+07:00`);
}
function httpAman(value) {
	if (value == null || value === "") return null;
	const n = Number(value);
	if (!Number.isInteger(n) || n < 100 || n > 599) return null;
	return n;
}
function susunItem(row) {
	const kode = kodeAman(row.kode);
	const http = httpAman(row.status_http);
	const path = row.path ?? "";
	const generik = path === "/tarik" || path === "/cek";
	if ((path.startsWith("GET /") || path.startsWith("POST /") || generik) && kode && /^(SOURCE_|HTTP_)/.test(kode)) return null;
	if (generik && !kodeDomain(kode)) return null;
	if (!kode && (http == null || http < 400)) return null;
	const waktu = row.waktu instanceof Date ? row.waktu : new Date(row.waktu);
	if (Number.isNaN(waktu.getTime())) return null;
	const kodeTampil = kode ?? `HTTP_${http}`;
	const aksi = aksiDari(row.aksi ?? "", path);
	return {
		waktu: waktu.toISOString(),
		koneksi: (row.koneksi ?? "—").replace(/[\r\n]/g, " ").trim().slice(0, 80) || "—",
		koneksiId: row.koneksi_id,
		folder: (row.folder ?? "Tanpa folder").replace(/[\r\n]/g, " ").trim().slice(0, 40) || "Tanpa folder",
		aksi,
		endpoint: endpointAman(row.metode ?? "GET", path || "/"),
		statusHttp: http && http > 0 ? http : null,
		kode: kodeTampil,
		pesan: pesanGalat(kodeTampil)
	};
}
function rapikan(items) {
	const sorted = items.slice().sort((a, b) => a.waktu < b.waktu ? 1 : a.waktu > b.waktu ? -1 : 0);
	const kept = [];
	for (const item of sorted) {
		const dup = kept.find((prev) => {
			if (!(prev.kode === item.kode && (prev.koneksiId && prev.koneksiId === item.koneksiId || prev.koneksi === item.koneksi))) return false;
			return Math.abs(new Date(prev.waktu).getTime() - new Date(item.waktu).getTime()) < 6e5;
		});
		if (!dup) {
			kept.push({ ...item });
			continue;
		}
		const generik = (value) => value.endsWith(" /cek") || value.endsWith(" /tarik");
		if (generik(dup.endpoint) && !generik(item.endpoint)) {
			dup.endpoint = item.endpoint;
			dup.statusHttp = item.statusHttp ?? dup.statusHttp;
		}
	}
	return kept;
}
async function dibacaPada() {
	const rows = await q(`select nilai from pengaturan where kunci = 'galat_dilihat_pada'`);
	if (!rows[0]) return null;
	const date = new Date(rows[0].nilai);
	return Number.isNaN(date.getTime()) ? null : date;
}
async function daftarGalat(user, filter) {
	const owner = visibleOwner(user);
	const daftar = rapikan((await q(SUMBER, [owner])).map(susunItem).filter((row) => row != null));
	const batas24 = Date.now() - 864e5;
	const total24 = daftar.filter((item) => new Date(item.waktu).getTime() >= batas24).length;
	const dilihat = await dibacaPada();
	const sejak = dilihat ? dilihat.getTime() : batas24;
	const belumDilihat = daftar.filter((item) => new Date(item.waktu).getTime() > sejak).length;
	if (filter.ringkas) return {
		total24,
		belumDilihat,
		items: [],
		total: 0,
		dipotong: false,
		koneksiPilihan: [],
		kodePilihan: []
	};
	const kodeFilter = filter.kode ? kodeAman(filter.kode) : null;
	if (filter.kode && !kodeFilter) throw new AppError(400, "VALIDATION_ERROR", "Kode tidak valid", { kode: "Kode eror" });
	const dari = filter.dari ? hari(filter.dari, "dari").getTime() : null;
	const sampai = filter.sampai ? hari(filter.sampai, "sampai").getTime() + 864e5 : null;
	const koneksi = filter.koneksi?.trim().toLowerCase() ?? "";
	const cocok = daftar.filter((item) => {
		if (koneksi && item.koneksiId !== filter.koneksi && item.koneksi.toLowerCase() !== koneksi) return false;
		if (kodeFilter && item.kode !== kodeFilter) return false;
		const waktu = new Date(item.waktu).getTime();
		if (dari != null && waktu < dari) return false;
		if (sampai != null && waktu >= sampai) return false;
		return true;
	});
	const koneksiPilihan = [...new Map(daftar.map((item) => [item.koneksiId ?? item.koneksi, {
		id: item.koneksiId ?? item.koneksi,
		nama: item.koneksi
	}])).values()];
	const kodePilihan = [...new Set(daftar.map((item) => item.kode))].sort();
	return {
		items: cocok.slice(0, 200),
		total: cocok.length,
		total24,
		belumDilihat,
		dipotong: cocok.length > 200,
		koneksiPilihan,
		kodePilihan
	};
}
async function catatGalat(input) {
	try {
		await sisipGalat(q, input);
	} catch {}
}
async function tandaiGalatSampai(sampai) {
	let batas = null;
	if (sampai) {
		const date = new Date(sampai);
		if (Number.isNaN(date.getTime())) throw new AppError(400, "VALIDATION_ERROR", "Waktu tidak valid", { sampai: "ISO" });
		batas = date.toISOString();
	}
	const rows = await q(`update galat_api set dilihat_pada = now()
     where dilihat_pada is null and ($1::timestamptz is null or waktu <= $1)
     returning id`, [batas]);
	await q(`insert into pengaturan (kunci, nilai) values ('galat_dilihat_pada', $1)
     on conflict (kunci) do update set nilai = excluded.nilai`, [(/* @__PURE__ */ new Date()).toISOString()]);
	return {
		ok: true,
		n: rows.length
	};
}
function saatFilter(value, field, akhir) {
	if (!value) return null;
	if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
		const date = /* @__PURE__ */ new Date(`${value}T00:00:00+07:00`);
		if (akhir) date.setTime(date.getTime() + 864e5);
		return date;
	}
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) throw new AppError(400, "VALIDATION_ERROR", "Waktu tidak valid", { [field]: "ISO" });
	return date;
}
async function bacaGalat(_user, filter) {
	await q(`delete from galat_api where waktu < now() - interval '90 days'`);
	const kodeFilter = filter.kode ? kodeAman(filter.kode) : null;
	if (filter.kode && !kodeFilter) throw new AppError(400, "VALIDATION_ERROR", "Kode tidak valid", { kode: "Kode eror" });
	const dari = saatFilter(filter.dari, "dari", false);
	const sampai = saatFilter(filter.sampai, "sampai", /^\d{4}-\d{2}-\d{2}$/.test(filter.sampai ?? ""));
	const ref = (filter.ref || filter.koneksi || "").trim();
	const offset = Math.max(Number(filter.cursor ?? 0) || 0, 0);
	const params = [
		ref || null,
		kodeFilter,
		dari,
		sampai,
		Boolean(filter.belumDilihat),
		offset
	];
	const dariTabel = `
    from galat_api g
    left join koneksi_api k on g.sumber = 'koneksi' and k.id = g.ref_id
    left join folder_koneksi fk on fk.id = k.folder_id
    left join affiliate_accounts a on g.sumber = 'shopee' and a.id = g.ref_id
    left join folder_koneksi fa on fa.id = a.folder_id
    
    where (\$1::text is null or g.ref_id::text = \$1 or lower(coalesce(k.nama, a.label, '')) = lower(\$1))
      and (\$2::text is null or g.kode = \$2)
      and (\$3::timestamptz is null or g.waktu >= \$3)
      and (\$4::timestamptz is null or g.waktu < \$4)
      and (\$5::boolean is false or g.dilihat_pada is null)`;
	const rows = await q(`select g.id::text as id, g.waktu, g.sumber, g.ref_id::text as ref_id, g.aksi, g.endpoint, g.http_status, g.kode, g.pesan, g.dilihat_pada,
            coalesce(k.nama, a.label, '—') as nama,
            coalesce(fk.nama, fa.nama,
              case when a.id is not null and exists (select 1 from folder_koneksi where lower(nama) = 'affiliate') then 'Affiliate'
                   else 'Tanpa folder' end) as folder
     ${dariTabel}
     order by g.waktu desc, g.id desc
     offset $6 limit 51`, params);
	const hitung = await q(`select count(*) filter (where g.waktu > now() - interval '24 hours'
              and coalesce(g.kode, '') <> 'SOURCE_UNAVAILABLE'
              and coalesce(g.kode, '') not like 'SOURCE_HTTP_5%')::int as jam,
            count(*) filter (where g.dilihat_pada is null
              and coalesce(g.kode, '') <> 'SOURCE_UNAVAILABLE'
              and coalesce(g.kode, '') not like 'SOURCE_HTTP_5%')::int as belum
     ${dariTabel}`, params.slice(0, 5));
	const page = rows.slice(0, 50);
	const aktif = await q(`select 'koneksi' as sumber, k.id::text as id, k.nama, f.nama as folder, coalesce(k.error_terakhir, k.status) as kode
     from koneksi_api k
     left join folder_koneksi f on f.id = k.folder_id
     where k.status in ('kedaluwarsa', 'error')
       and coalesce(k.error_terakhir, '') <> 'SOURCE_UNAVAILABLE'
       and coalesce(k.error_terakhir, '') not like 'SOURCE_HTTP_5%'
     union all
     select 'shopee', a.id::text, a.label,
            coalesce(f.nama, case when exists (select 1 from folder_koneksi where lower(nama) = 'affiliate') then 'Affiliate' else 'Tanpa folder' end),
            coalesce(a.last_error_code, 'TOKEN_EXPIRED')
     from affiliate_accounts a
     left join folder_koneksi f on f.id = a.folder_id
     where a.deleted_at is null and a.token_status = 'kedaluwarsa'`);
	return {
		items: page.map((row) => ({
			id: row.id,
			waktu: new Date(row.waktu).toISOString(),
			sumber: row.sumber,
			refId: row.ref_id,
			namaKoneksi: (row.nama ?? "—").slice(0, 80),
			folder: row.folder ?? "Tanpa folder",
			aksi: row.aksi,
			endpoint: row.endpoint ?? "/",
			httpStatus: row.http_status,
			kode: row.kode ?? "",
			pesan: (row.pesan ?? "").slice(0, 200),
			dilihat: Boolean(row.dilihat_pada)
		})),
		nextCursor: rows.length > 50 ? String(offset + 50) : null,
		jumlah24Jam: hitung[0]?.jam ?? 0,
		jumlahBelumDilihat: hitung[0]?.belum ?? 0,
		masalahAktif: aktif.map((row) => ({
			sumber: row.sumber,
			refId: row.id,
			namaKoneksi: row.nama,
			folder: row.folder ?? "Tanpa folder",
			kode: kodeAman(row.kode) ?? row.kode ?? "ERROR"
		}))
	};
}
async function tandaiGalatDilihat() {
	return {
		ok: true,
		n: (await tandaiGalatSampai(null)).n
	};
}
//#endregion
export { bacaGalat, catatGalat, daftarGalat, tandaiGalatDilihat, tandaiGalatSampai };
