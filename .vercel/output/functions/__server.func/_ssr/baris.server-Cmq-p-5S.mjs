import { o as assertDateRange, t as AppError } from "./admin-middleware-aM2o2XAu.mjs";
import { n as q } from "./db.server-aRWF3eRQ.mjs";
import { n as bersihRaw } from "./bersih-DnWA2aPd.mjs";
import { createHash, randomBytes } from "node:crypto";
//#region node_modules/.nitro/vite/services/ssr/assets/baris.server-Cmq-p-5S.js
function potong(rows, size) {
	const out = [];
	for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
	return out;
}
function jsonSel(value) {
	return JSON.stringify(bersihRaw(value) ?? {});
}
async function simpanBarisGalaksion(koneksiId, rows) {
	const unik = /* @__PURE__ */ new Map();
	for (const row of rows) {
		if (!row.kampanyeId || !row.zonaId) continue;
		unik.set(`${row.tanggal}|${row.kampanyeId}|${row.zonaId}`, row);
	}
	const { tx } = await import("./db.server-aRWF3eRQ.mjs").then((n) => n.t);
	const list = [...unik.values()];
	if (!list.length) return;
	await tx(async (query) => {
		await query(`select set_config('lock_timeout', '2s', true)`);
		await query(`select set_config('statement_timeout', '15s', true)`);
		for (const slice of potong(list, 500)) await query(`insert into tarik_baris_galaksion
          (koneksi_id, tanggal, kampanye_id, zona_id, tayangan, klik, konversi, biaya, raw)
         select $1::uuid, u.tanggal, u.kampanye_id, u.zona_id, u.tayangan, u.klik, u.konversi, u.biaya, u.raw
         from unnest(
           $2::date[], $3::text[], $4::text[], $5::bigint[], $6::bigint[], $7::bigint[], $8::numeric[], $9::jsonb[]
         ) as u(tanggal, kampanye_id, zona_id, tayangan, klik, konversi, biaya, raw)
         on conflict (koneksi_id, tanggal, kampanye_id, zona_id) do update set
           tayangan = excluded.tayangan,
           klik = excluded.klik,
           konversi = excluded.konversi,
           biaya = excluded.biaya,
           raw = excluded.raw`, [
			koneksiId,
			slice.map((row) => row.tanggal),
			slice.map((row) => row.kampanyeId),
			slice.map((row) => row.zonaId),
			slice.map((row) => row.tayangan),
			slice.map((row) => row.klik),
			slice.map((row) => row.konversi),
			slice.map((row) => row.spend),
			slice.map((row) => jsonSel(row.raw))
		]);
	}, {
		kunciMs: 2e3,
		pernyataanMs: 15e3
	});
}
async function klikMentah(dari, sampai) {
	const rows = await q(`select account_id::text as account_id, tanggal::text as tanggal, count(*)::int as n
     from tarik_baris_klik
     where tanggal between $1::date and $2::date
     group by account_id, tanggal`, [dari, sampai], 3e3);
	const map = /* @__PURE__ */ new Map();
	for (const row of rows) map.set(`${row.account_id}|${row.tanggal.slice(0, 10)}`, Number(row.n) || 0);
	return map;
}
function saringTanggal(dari, sampai) {
	assertDateRange(dari, sampai);
}
function akunSql(alias, param) {
	return `($${param}::text is null or ${alias}.id::text = $${param} or lower(${alias}.label) = lower($${param}) or ${alias}.id::text = any(string_to_array($${param}, ',')))`;
}
async function bacaKlik(saring) {
	saringTanggal(saring.dari, saring.sampai);
	const limit = Math.min(Math.max(saring.limit ?? 100, 1), 200);
	const params = [
		saring.dari,
		saring.sampai,
		saring.akun || null,
		saring.tag || null
	];
	let cursor = "";
	if (saring.cursor) {
		params.push(saring.cursor);
		cursor = ` and k.click_id > $${params.length}`;
	}
	params.push(limit + 1);
	const rows = await q(`select a.label as akun, k.tanggal::text as tanggal, k.waktu, k.click_id as "clickId",
       k.tag_link1 as "tagLink1", k.tag_link2 as "tagLink2", k.tag_link3 as "tagLink3",
       k.tag_link4 as "tagLink4", k.tag_link5 as "tagLink5"
     from tarik_baris_klik k
     join affiliate_accounts a on a.id = k.account_id
     where k.tanggal between $1::date and $2::date
       and ${akunSql("a", "3")}
       and ($4::text is null or k.tag_link1 = $4 or k.tag_link2 = $4 or k.tag_link3 = $4 or k.tag_link4 = $4 or k.tag_link5 = $4)
       ${cursor}
     order by k.click_id
     limit $${params.length}`, params, 8e3);
	const lebih = rows.length > limit;
	const items = lebih ? rows.slice(0, limit) : rows;
	const last = items[items.length - 1];
	return {
		items,
		nextCursor: lebih ? last?.clickId ?? null : null
	};
}
async function bacaPesanan(saring) {
	saringTanggal(saring.dari, saring.sampai);
	const limit = Math.min(Math.max(saring.limit ?? 40, 1), 80);
	const params = [
		saring.dari,
		saring.sampai,
		saring.akun || null
	];
	let cursor = "";
	if (saring.cursor) {
		params.push(saring.cursor);
		cursor = ` and (p.order_id || '|' || p.item_id || '|' || p.model_id) > $${params.length}`;
	}
	params.push(limit + 1);
	const rows = await q(`select a.label as akun, p.tanggal::text as tanggal, p.waktu_pesan as waktu, p.order_id as "orderId",
       p.item_id as "itemId", p.model_id as "modelId", p.nama, p.qty, p.harga, p.total,
       p.komisi, p.komisi_bersih as "komisiBersih", p.komisi_barang as "komisiBarang",
       p.status, p.order_status as "orderStatus",
       p.tag_link1 as "tagLink1", p.tag_link2 as "tagLink2", p.tag_link3 as "tagLink3",
       p.tag_link4 as "tagLink4", p.tag_link5 as "tagLink5"
     from tarik_baris_pesanan p
     join affiliate_accounts a on a.id = p.account_id
     where p.tanggal between $1::date and $2::date
       and ${akunSql("a", "3")}
       ${cursor}
     order by p.order_id, p.item_id, p.model_id
     limit $${params.length}`, params, 8e3);
	const lebih = rows.length > limit;
	const items = lebih ? rows.slice(0, limit) : rows;
	const last = items[items.length - 1];
	return {
		items,
		nextCursor: lebih && last?.orderId ? `${last.orderId}|${last.itemId ?? ""}|${last.modelId ?? ""}` : null
	};
}
async function bacaGalaksion(saring) {
	saringTanggal(saring.dari, saring.sampai);
	const limit = Math.min(Math.max(saring.limit ?? 100, 1), 500);
	const params = [
		saring.dari,
		saring.sampai,
		saring.koneksi || saring.akun || null,
		saring.zona || null
	];
	let cursor = "";
	if (saring.cursor) {
		const [kampanye, zona, tanggal] = saring.cursor.split("|");
		params.push(tanggal ?? "", kampanye ?? "", zona ?? "");
		const n = params.length;
		cursor = ` and (g.tanggal, g.kampanye_id, g.zona_id) > ($${n - 2}::date, $${n - 1}, $${n})`;
	}
	params.push(limit + 1);
	const rows = await q(`select k.nama as koneksi, g.tanggal::text as tanggal, g.kampanye_id as "kampanyeId", g.zona_id as "zonaId",
       g.tayangan, g.klik, g.konversi, g.biaya
     from tarik_baris_galaksion g
     join koneksi_api k on k.id = g.koneksi_id
     where g.tanggal between $1::date and $2::date
       and ($3::text is null or k.id::text = $3 or lower(k.nama) = lower($3))
       and ($4::text is null or g.zona_id = $4)
       ${cursor}
     order by g.tanggal, g.kampanye_id, g.zona_id
     limit $${params.length}`, params, 8e3);
	const lebih = rows.length > limit;
	const items = lebih ? rows.slice(0, limit) : rows;
	const last = items[items.length - 1];
	return {
		items,
		nextCursor: lebih && last ? `${last.kampanyeId}|${last.zonaId}|${last.tanggal}` : null
	};
}
async function ringkasanTag(saring) {
	saringTanggal(saring.dari, saring.sampai);
	const params = [
		saring.dari,
		saring.sampai,
		saring.akun || null
	];
	return { items: await q(`select tag, sum(klik)::int as klik, sum(pesanan)::int as pesanan, sum(komisi)::bigint as "komisiBersih", sum(pembelian)::bigint as pembelian
     from (
       select coalesce(k.tag_link1, '') as tag, count(*)::int as klik, 0 as pesanan, 0::bigint as komisi, 0::bigint as pembelian
       from tarik_baris_klik k
       join affiliate_accounts a on a.id = k.account_id
       where k.tanggal between $1::date and $2::date and ${akunSql("a", "3")}
       group by 1
       union all
       select coalesce(p.tag_link1, '') as tag, 0, count(distinct p.order_id)::int, coalesce(sum(p.komisi_bersih), 0), coalesce(sum(p.total), 0)
       from tarik_baris_pesanan p
       join affiliate_accounts a on a.id = p.account_id
       where p.tanggal between $1::date and $2::date and ${akunSql("a", "3")}
       group by 1
     ) x
     group by tag
     order by klik desc, pesanan desc`, params, 8e3) };
}
function hashToken(token) {
	return createHash("sha256").update(token).digest("hex");
}
async function buatTautan(ownerId, filter) {
	saringTanggal(filter.dari, filter.sampai);
	if (![
		"pesanan",
		"klik",
		"galaksion",
		"iklan"
	].includes(filter.jenis)) throw new AppError(400, "VALIDATION_ERROR", "Jenis unduhan tidak valid", { jenis: "pesanan, klik, galaksion, atau iklan" });
	if (filter.format !== "csv" && filter.format !== "xlsx") throw new AppError(400, "VALIDATION_ERROR", "Format tidak valid", { format: "csv atau xlsx" });
	const token = randomBytes(24).toString("hex");
	const rows = await q(`insert into unduh_tautan (token_hash, jenis, format, filter, owner_id, hangus_at)
     values ($1, $2, $3, $4::jsonb, $5, now() + interval '15 minutes')
     returning hangus_at`, [
		hashToken(token),
		filter.jenis,
		filter.format,
		JSON.stringify(filter),
		ownerId
	]);
	return {
		token,
		hangusAt: new Date(rows[0].hangus_at).toISOString()
	};
}
async function bacaTautan(token) {
	if (!token || token.length < 16 || token.length > 80) return null;
	const row = (await q(`select jenis, format, filter, owner_id from unduh_tautan
     where token_hash = $1 and hangus_at > now()`, [hashToken(token)], 3e3))[0];
	if (!row) return null;
	return {
		...typeof row.filter === "string" ? JSON.parse(row.filter) : row.filter,
		jenis: row.jenis,
		format: row.format,
		ownerId: row.owner_id
	};
}
var HALAMAN = 5e3;
function akunCepat(kolom, alias) {
	return `(
    $3::text is null
    or ${kolom} = any((
      select coalesce(array_agg(v::uuid), '{}'::uuid[])
      from unnest(string_to_array($3, ',')) as v
      where v ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    ))
    or ${alias}.id::text = $3
    or lower(${alias}.label) = lower($3)
  )`;
}
async function halamanPesanan(filter, setelah) {
	const params = [
		filter.dari,
		filter.sampai,
		filter.akun || null,
		filter.status || null,
		filter.tag || null
	];
	let cursor = "";
	if (setelah) {
		const [orderId, itemId, modelId] = setelah.split("|");
		params.push(orderId ?? "", itemId ?? "", modelId ?? "");
		const n = params.length;
		cursor = ` and (p.order_id, p.item_id, p.model_id) > ($${n - 2}, $${n - 1}, $${n})`;
	}
	params.push(HALAMAN);
	return q(`select a.label as akun, p.tanggal::text as tanggal, p.waktu_pesan as waktu, p.order_id as "orderId",
       p.item_id as "itemId", p.model_id as "modelId", p.nama, p.qty, p.harga, p.total,
       p.komisi, p.komisi_bersih as "komisiBersih", p.komisi_barang as "komisiBarang",
       p.status, p.order_status as "orderStatus",
       p.tag_link1 as "tagLink1", p.tag_link2 as "tagLink2", p.tag_link3 as "tagLink3",
       p.tag_link4 as "tagLink4", p.tag_link5 as "tagLink5"
     from tarik_baris_pesanan p
     join affiliate_accounts a on a.id = p.account_id
     where p.tanggal between $1::date and $2::date
       and ${akunCepat("p.account_id", "a")}
       and ($4::text is null or p.status = $4 or p.order_status = $4)
       and ($5::text is null or p.tag_link1 = $5 or p.tag_link2 = $5 or p.tag_link3 = $5 or p.tag_link4 = $5 or p.tag_link5 = $5)
       ${cursor}
     order by p.order_id, p.item_id, p.model_id
     limit $${params.length}`, params, 2e4);
}
async function halamanKlik(filter, setelah) {
	const params = [
		filter.dari,
		filter.sampai,
		filter.akun || null,
		filter.tag || null
	];
	let cursor = "";
	if (setelah) {
		params.push(setelah);
		cursor = ` and k.click_id > $${params.length}`;
	}
	params.push(HALAMAN);
	return q(`select a.label as akun, k.tanggal::text as tanggal, k.waktu, k.click_id as "clickId",
       k.tag_link1 as "tagLink1", k.tag_link2 as "tagLink2", k.tag_link3 as "tagLink3",
       k.tag_link4 as "tagLink4", k.tag_link5 as "tagLink5"
     from tarik_baris_klik k
     join affiliate_accounts a on a.id = k.account_id
     where k.tanggal between $1::date and $2::date
       and ${akunCepat("k.account_id", "a")}
       and ($4::text is null or k.tag_link1 = $4 or k.tag_link2 = $4 or k.tag_link3 = $4 or k.tag_link4 = $4 or k.tag_link5 = $4)
       ${cursor}
     order by k.click_id
     limit $${params.length}`, params, 2e4);
}
async function halamanIklan(filter, setelah) {
	const jenis = (filter.koneksi || "").split(",").map((item) => item.trim()).filter(Boolean);
	const params = [
		filter.dari,
		filter.sampai,
		jenis.length ? jenis : null,
		filter.akun || null
	];
	let cursor = "";
	if (setelah) {
		const [tanggal, koneksi, kampanye, zona, negara] = setelah.split("|");
		params.push(tanggal ?? "", koneksi ?? "", kampanye ?? "", zona ?? "", negara ?? "");
		const n = params.length;
		cursor = ` and (s.tanggal, k.nama, s.kampanye_id, s.zona_id, s.negara) > ($${n - 4}::date, $${n - 3}, $${n - 2}, $${n - 1}, $${n})`;
	}
	params.push(HALAMAN);
	return q(`select k.nama as koneksi, s.tanggal::text as tanggal,
       coalesce(nullif(m.nama, ''), s.kampanye_id) as kampanye,
       s.kampanye_id as "kampanyeId", s.zona_id as "zonaId", s.negara,
       s.tayangan::float8 as tayangan, s.klik::float8 as klik, s.konversi::float8 as konversi, s.spend::float8 as biaya,
       coalesce(s.cpm, case when s.tayangan > 0 then s.spend / s.tayangan * 1000 else null end)::float8 as cpm
     from ads_daily_stats s
     join koneksi_api k on k.id = s.koneksi_id
     left join ads_campaign_meta m on m.koneksi_id = s.koneksi_id and m.kampanye_id = s.kampanye_id
     where s.tanggal between $1::date and $2::date
       and ($3::text[] is null or s.jenis = any($3::text[]))
       and ($4::text is null or k.id::text = $4 or lower(k.nama) = lower($4))
       and (
         s.zona_id <> ''
         or not exists (
           select 1 from ads_daily_stats z
           where z.koneksi_id = s.koneksi_id and z.tanggal = s.tanggal and z.zona_id <> ''
         )
       )
       ${cursor}
     order by s.tanggal, k.nama, s.kampanye_id, s.zona_id, s.negara
     limit $${params.length}`, params, 12e3);
}
async function halamanGalaksion(filter, setelah) {
	const params = [
		filter.dari,
		filter.sampai,
		filter.koneksi || filter.akun || null,
		filter.zona || null
	];
	let cursor = "";
	if (setelah) {
		const [kampanye, zona, tanggal] = setelah.split("|");
		params.push(tanggal ?? "", kampanye ?? "", zona ?? "");
		const n = params.length;
		cursor = ` and (g.tanggal, g.kampanye_id, g.zona_id) > ($${n - 2}::date, $${n - 1}, $${n})`;
	}
	params.push(HALAMAN);
	return q(`select k.nama as koneksi, g.tanggal::text as tanggal, g.kampanye_id as "kampanyeId", g.zona_id as "zonaId",
       g.tayangan::float8 as tayangan, g.klik::float8 as klik, g.konversi::float8 as konversi, g.biaya::float8 as biaya
     from tarik_baris_galaksion g
     join koneksi_api k on k.id = g.koneksi_id
     where g.tanggal between $1::date and $2::date
       and ($3::text is null or k.id::text = $3 or lower(k.nama) = lower($3))
       and ($4::text is null or g.zona_id = $4)
       ${cursor}
     order by g.tanggal, g.kampanye_id, g.zona_id
     limit $${params.length}`, params, 12e3);
}
//#endregion
export { bacaGalaksion, bacaKlik, bacaPesanan, bacaTautan, buatTautan, halamanGalaksion, halamanIklan, halamanKlik, halamanPesanan, klikMentah, ringkasanTag, simpanBarisGalaksion };
