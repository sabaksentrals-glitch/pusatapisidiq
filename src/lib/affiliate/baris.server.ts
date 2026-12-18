import { createHash, randomBytes } from "node:crypto";
import { AppError, assertDateRange } from "./config.server";
import { q } from "./db.server";
import { bersihRaw } from "./bersih";
import type { BarisKlik } from "./shopee-pull";
import type { BarisZonaGalaksion } from "@/lib/koneksi/galaksion.server";

type SqlQuery = (text: string, params?: unknown[]) => Promise<unknown>;

export type BarisPesanan = {
  orderId: string;
  waktu: Date | null;
  tanggal: string;
  statusPesanan: string | null;
  orderStatusMentah: string | null;
  namaProduk: string;
  jumlah: number;
  harga: number;
  total: number;
  komisi: number;
  komisiBersih: number;
  komisiBarang: number;
  tagLink: Array<string | null>;
  itemId?: string;
  modelId?: string;
  raw?: unknown;
};

function potong<T>(rows: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}

function jsonSel(value: unknown): string {
  return JSON.stringify(bersihRaw(value) ?? {});
}

/** Upsert barang. Komisi bersih sudah di baris pertama checkout (6i/6m), tidak dijumlahkan ulang. */
export async function tulisBarisPesanan(query: SqlQuery, accountId: string, rows: BarisPesanan[]): Promise<void> {
  const unik = new Map<string, BarisPesanan>();
  for (const row of rows) {
    const itemId = (row.itemId || "i0").slice(0, 80);
    const modelId = (row.modelId || "").slice(0, 80);
    unik.set(`${row.orderId}\0${itemId}\0${modelId}`, { ...row, itemId, modelId });
  }
  for (const slice of potong([...unik.values()], 500)) {
    if (!slice.length) continue;
    await query(
      `insert into tarik_baris_pesanan
        (account_id, order_id, item_id, model_id, tanggal, waktu_pesan, nama, qty, harga, total,
         komisi, komisi_bersih, komisi_barang, status, order_status,
         tag_link1, tag_link2, tag_link3, tag_link4, tag_link5, raw)
       select $1::uuid, u.order_id, u.item_id, u.model_id, u.tanggal, u.waktu_pesan, u.nama, u.qty, u.harga, u.total,
         u.komisi, u.komisi_bersih, u.komisi_barang, u.status, u.order_status,
         u.tag_link1, u.tag_link2, u.tag_link3, u.tag_link4, u.tag_link5, u.raw
       from unnest(
         $2::text[], $3::text[], $4::text[], $5::date[], $6::timestamptz[], $7::text[], $8::int[], $9::bigint[], $10::bigint[],
         $11::bigint[], $12::bigint[], $13::bigint[], $14::text[], $15::text[],
         $16::text[], $17::text[], $18::text[], $19::text[], $20::text[], $21::jsonb[]
       ) as u(order_id, item_id, model_id, tanggal, waktu_pesan, nama, qty, harga, total,
         komisi, komisi_bersih, komisi_barang, status, order_status,
         tag_link1, tag_link2, tag_link3, tag_link4, tag_link5, raw)
       on conflict (account_id, order_id, item_id, model_id) do update set
         tanggal = excluded.tanggal,
         waktu_pesan = excluded.waktu_pesan,
         nama = excluded.nama,
         qty = excluded.qty,
         harga = excluded.harga,
         total = excluded.total,
         komisi = excluded.komisi,
         komisi_bersih = excluded.komisi_bersih,
         komisi_barang = excluded.komisi_barang,
         status = excluded.status,
         order_status = excluded.order_status,
         tag_link1 = excluded.tag_link1,
         tag_link2 = excluded.tag_link2,
         tag_link3 = excluded.tag_link3,
         tag_link4 = excluded.tag_link4,
         tag_link5 = excluded.tag_link5,
         raw = excluded.raw`,
      [
        accountId,
        slice.map((row) => row.orderId),
        slice.map((row) => row.itemId),
        slice.map((row) => row.modelId),
        slice.map((row) => row.tanggal),
        slice.map((row) => (row.waktu ? row.waktu.toISOString() : null)),
        slice.map((row) => row.namaProduk),
        slice.map((row) => row.jumlah),
        slice.map((row) => row.harga),
        slice.map((row) => row.total),
        slice.map((row) => row.komisi),
        slice.map((row) => row.komisiBersih),
        slice.map((row) => row.komisiBarang),
        slice.map((row) => row.statusPesanan),
        slice.map((row) => row.orderStatusMentah),
        slice.map((row) => row.tagLink[0] ?? null),
        slice.map((row) => row.tagLink[1] ?? null),
        slice.map((row) => row.tagLink[2] ?? null),
        slice.map((row) => row.tagLink[3] ?? null),
        slice.map((row) => row.tagLink[4] ?? null),
        slice.map((row) => jsonSel(row.raw)),
      ],
    );
  }
}

export async function tulisBarisKlik(query: SqlQuery, accountId: string, rows: BarisKlik[]): Promise<void> {
  const unik = new Map<string, BarisKlik>();
  for (const row of rows) if (row.clickId) unik.set(row.clickId, row);
  for (const slice of potong([...unik.values()], 2000)) {
    if (!slice.length) continue;
    await query(
      `insert into tarik_baris_klik
        (account_id, click_id, tanggal, waktu, tag_link1, tag_link2, tag_link3, tag_link4, tag_link5, raw)
       select $1::uuid, u.click_id, u.tanggal, u.waktu, u.tag_link1, u.tag_link2, u.tag_link3, u.tag_link4, u.tag_link5, u.raw
       from unnest(
         $2::text[], $3::date[], $4::timestamptz[], $5::text[], $6::text[], $7::text[], $8::text[], $9::text[], $10::jsonb[]
       ) as u(click_id, tanggal, waktu, tag_link1, tag_link2, tag_link3, tag_link4, tag_link5, raw)
       on conflict (account_id, click_id) do update set
         tanggal = excluded.tanggal,
         waktu = excluded.waktu,
         tag_link1 = excluded.tag_link1,
         tag_link2 = excluded.tag_link2,
         tag_link3 = excluded.tag_link3,
         tag_link4 = excluded.tag_link4,
         tag_link5 = excluded.tag_link5,
         raw = excluded.raw`,
      [
        accountId,
        slice.map((row) => row.clickId),
        slice.map((row) => row.tanggal),
        slice.map((row) => (row.waktu ? row.waktu.toISOString() : null)),
        slice.map((row) => row.tagLink[0] ?? null),
        slice.map((row) => row.tagLink[1] ?? null),
        slice.map((row) => row.tagLink[2] ?? null),
        slice.map((row) => row.tagLink[3] ?? null),
        slice.map((row) => row.tagLink[4] ?? null),
        slice.map((row) => jsonSel(row.raw)),
      ],
    );
  }
}

export async function simpanBarisGalaksion(koneksiId: string, rows: BarisZonaGalaksion[]): Promise<void> {
  const unik = new Map<string, BarisZonaGalaksion>();
  for (const row of rows) {
    if (!row.kampanyeId || !row.zonaId) continue;
    unik.set(`${row.tanggal}|${row.kampanyeId}|${row.zonaId}`, row);
  }
  const { tx } = await import("./db.server");
  const list = [...unik.values()];
  if (!list.length) return;
  await tx(async (query) => {
    await query(`select set_config('lock_timeout', '2s', true)`);
    await query(`select set_config('statement_timeout', '15s', true)`);
    for (const slice of potong(list, 500)) {
      await query(
        `insert into tarik_baris_galaksion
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
           raw = excluded.raw`,
        [
          koneksiId,
          slice.map((row) => row.tanggal),
          slice.map((row) => row.kampanyeId),
          slice.map((row) => row.zonaId),
          slice.map((row) => row.tayangan),
          slice.map((row) => row.klik),
          slice.map((row) => row.konversi),
          slice.map((row) => row.spend),
          slice.map((row) => jsonSel(row.raw)),
        ],
      );
    }
  }, { kunciMs: 2_000, pernyataanMs: 15_000 });
}

/** Timpa ringkasan pesanan dari baris mentah bila ada. Tidak menghapus hari tanpa baris. */
export async function rekapBarisPesanan(accountId: string, dari: string, sampai: string): Promise<void> {
  await q(
    `insert into affiliate_daily_summary
      (account_id, tanggal, klik, pesanan, komisi_kotor_idr, produk_terjual, total_pembelian_idr, pembeli_baru, ditarik_at)
     select $1::uuid, tanggal, null, count(distinct order_id)::int,
       coalesce(sum(komisi_bersih), 0), coalesce(sum(qty), 0)::int, coalesce(sum(total), 0), 0, now()
     from tarik_baris_pesanan
     where account_id = $1::uuid and tanggal between $2::date and $3::date
     group by tanggal
     on conflict (account_id, tanggal) do update set
       pesanan = excluded.pesanan,
       komisi_kotor_idr = excluded.komisi_kotor_idr,
       produk_terjual = excluded.produk_terjual,
       total_pembelian_idr = excluded.total_pembelian_idr,
       ditarik_at = now()`,
    [accountId, dari, sampai],
    4_000,
  );
}

/** Tulis jumlah klik yang sudah diketahui (total_count atau jumlah baris CSV). */
export async function setKlikAngka(accountId: string, tanggal: string, klik: number): Promise<void> {
  const n = Math.max(0, Math.round(klik));
  await q(
    `insert into affiliate_daily_summary
      (account_id, tanggal, klik, pesanan, komisi_kotor_idr, produk_terjual, total_pembelian_idr, pembeli_baru, ditarik_at)
     values ($1::uuid, $2::date, $3, 0, 0, 0, 0, 0, now())
     on conflict (account_id, tanggal) do update set
       klik = excluded.klik,
       ditarik_at = now()`,
    [accountId, tanggal, n],
    3_000,
  );
}

/** Klik ringkasan = jumlah baris tersimpan, bukan page_size 1. */
export async function setKlikDariBaris(accountId: string, tanggal: string): Promise<void> {
  await q(
    `insert into affiliate_daily_summary
      (account_id, tanggal, klik, pesanan, komisi_kotor_idr, produk_terjual, total_pembelian_idr, pembeli_baru, ditarik_at)
     values (
       $1::uuid, $2::date,
       (select count(*)::int from tarik_baris_klik where account_id = $1::uuid and tanggal = $2::date),
       0, 0, 0, 0, 0, now()
     )
     on conflict (account_id, tanggal) do update set
       klik = excluded.klik,
       ditarik_at = now()`,
    [accountId, tanggal],
    3_000,
  );
}

export async function klikMentah(dari: string, sampai: string): Promise<Map<string, number>> {
  const rows = await q<{ account_id: string; tanggal: string; n: number }>(
    `select account_id::text as account_id, tanggal::text as tanggal, count(*)::int as n
     from tarik_baris_klik
     where tanggal between $1::date and $2::date
     group by account_id, tanggal`,
    [dari, sampai],
    3_000,
  );
  const map = new Map<string, number>();
  for (const row of rows) map.set(`${row.account_id}|${row.tanggal.slice(0, 10)}`, Number(row.n) || 0);
  return map;
}

export type SaringBaris = {
  dari: string;
  sampai: string;
  akun?: string;
  koneksi?: string;
  zona?: string;
  status?: string;
  tag?: string;
  cursor?: string;
  limit?: number;
};

function saringTanggal(dari: string, sampai: string): void {
  assertDateRange(dari, sampai);
}

function akunSql(alias: string, param: string): string {
  return `($${param}::text is null or ${alias}.id::text = $${param} or lower(${alias}.label) = lower($${param}) or ${alias}.id::text = any(string_to_array($${param}, ',')))`;
}

export async function bacaKlik(saring: SaringBaris) {
  saringTanggal(saring.dari, saring.sampai);
  const limit = Math.min(Math.max(saring.limit ?? 100, 1), 200);
  const params: unknown[] = [saring.dari, saring.sampai, saring.akun || null, saring.tag || null];
  let cursor = "";
  if (saring.cursor) {
    params.push(saring.cursor);
    cursor = ` and k.click_id > $${params.length}`;
  }
  params.push(limit + 1);
  const rows = await q(
    `select a.label as akun, k.tanggal::text as tanggal, k.waktu, k.click_id as "clickId",
       k.tag_link1 as "tagLink1", k.tag_link2 as "tagLink2", k.tag_link3 as "tagLink3",
       k.tag_link4 as "tagLink4", k.tag_link5 as "tagLink5"
     from tarik_baris_klik k
     join affiliate_accounts a on a.id = k.account_id
     where k.tanggal between $1::date and $2::date
       and ${akunSql("a", "3")}
       and ($4::text is null or k.tag_link1 = $4 or k.tag_link2 = $4 or k.tag_link3 = $4 or k.tag_link4 = $4 or k.tag_link5 = $4)
       ${cursor}
     order by k.click_id
     limit $${params.length}`,
    params,
    8_000,
  );
  const lebih = rows.length > limit;
  const items = lebih ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1] as { clickId?: string } | undefined;
  return { items, nextCursor: lebih ? last?.clickId ?? null : null };
}

export async function bacaPesanan(saring: SaringBaris) {
  saringTanggal(saring.dari, saring.sampai);
  const limit = Math.min(Math.max(saring.limit ?? 40, 1), 80);
  const params: unknown[] = [saring.dari, saring.sampai, saring.akun || null];
  let cursor = "";
  if (saring.cursor) {
    params.push(saring.cursor);
    cursor = ` and (p.order_id || '|' || p.item_id || '|' || p.model_id) > $${params.length}`;
  }
  params.push(limit + 1);
  const rows = await q(
    `select a.label as akun, p.tanggal::text as tanggal, p.waktu_pesan as waktu, p.order_id as "orderId",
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
     limit $${params.length}`,
    params,
    8_000,
  );
  const lebih = rows.length > limit;
  const items = lebih ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1] as { orderId?: string; itemId?: string; modelId?: string } | undefined;
  const nextCursor = lebih && last?.orderId ? `${last.orderId}|${last.itemId ?? ""}|${last.modelId ?? ""}` : null;
  return { items, nextCursor };
}

export async function bacaGalaksion(saring: SaringBaris) {
  saringTanggal(saring.dari, saring.sampai);
  const limit = Math.min(Math.max(saring.limit ?? 100, 1), 500);
  const params: unknown[] = [saring.dari, saring.sampai, saring.koneksi || saring.akun || null, saring.zona || null];
  let cursor = "";
  if (saring.cursor) {
    const [kampanye, zona, tanggal] = saring.cursor.split("|");
    params.push(tanggal ?? "", kampanye ?? "", zona ?? "");
    const n = params.length;
    cursor = ` and (g.tanggal, g.kampanye_id, g.zona_id) > ($${n - 2}::date, $${n - 1}, $${n})`;
  }
  params.push(limit + 1);
  const rows = await q(
    `select k.nama as koneksi, g.tanggal::text as tanggal, g.kampanye_id as "kampanyeId", g.zona_id as "zonaId",
       g.tayangan, g.klik, g.konversi, g.biaya
     from tarik_baris_galaksion g
     join koneksi_api k on k.id = g.koneksi_id
     where g.tanggal between $1::date and $2::date
       and ($3::text is null or k.id::text = $3 or lower(k.nama) = lower($3))
       and ($4::text is null or g.zona_id = $4)
       ${cursor}
     order by g.tanggal, g.kampanye_id, g.zona_id
     limit $${params.length}`,
    params,
    8_000,
  );
  const lebih = rows.length > limit;
  const items = lebih ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1] as { tanggal?: string; kampanyeId?: string; zonaId?: string } | undefined;
  const nextCursor = lebih && last ? `${last.kampanyeId}|${last.zonaId}|${last.tanggal}` : null;
  return { items, nextCursor };
}

export async function ringkasanTag(saring: SaringBaris) {
  saringTanggal(saring.dari, saring.sampai);
  const params: unknown[] = [saring.dari, saring.sampai, saring.akun || null];
  const rows = await q(
    `select tag, sum(klik)::int as klik, sum(pesanan)::int as pesanan, sum(komisi)::bigint as "komisiBersih", sum(pembelian)::bigint as pembelian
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
     order by klik desc, pesanan desc`,
    params,
    8_000,
  );
  return { items: rows };
}

export type FilterUnduh = {
  jenis: "pesanan" | "klik" | "galaksion" | "iklan";
  format: "csv" | "xlsx";
  dari: string;
  sampai: string;
  akun?: string;
  koneksi?: string;
  zona?: string;
  status?: string;
  tag?: string;
};

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function buatTautan(ownerId: string, filter: FilterUnduh): Promise<{ token: string; hangusAt: string }> {
  saringTanggal(filter.dari, filter.sampai);
  if (!["pesanan", "klik", "galaksion", "iklan"].includes(filter.jenis)) {
    throw new AppError(400, "VALIDATION_ERROR", "Jenis unduhan tidak valid", { jenis: "pesanan, klik, galaksion, atau iklan" });
  }
  if (filter.format !== "csv" && filter.format !== "xlsx") {
    throw new AppError(400, "VALIDATION_ERROR", "Format tidak valid", { format: "csv atau xlsx" });
  }
  const token = randomBytes(24).toString("hex");
  const rows = await q<{ hangus_at: Date }>(
    `insert into unduh_tautan (token_hash, jenis, format, filter, owner_id, hangus_at)
     values ($1, $2, $3, $4::jsonb, $5, now() + interval '15 minutes')
     returning hangus_at`,
    [hashToken(token), filter.jenis, filter.format, JSON.stringify(filter), ownerId],
  );
  return { token, hangusAt: new Date(rows[0]!.hangus_at).toISOString() };
}

export async function bacaTautan(token: string): Promise<(FilterUnduh & { ownerId: string }) | null> {
  if (!token || token.length < 16 || token.length > 80) return null;
  const rows = await q<{ jenis: string; format: string; filter: FilterUnduh; owner_id: string }>(
    `select jenis, format, filter, owner_id from unduh_tautan
     where token_hash = $1 and hangus_at > now()`,
    [hashToken(token)],
    3_000,
  );
  const row = rows[0];
  if (!row) return null;
  const filter = typeof row.filter === "string" ? (JSON.parse(row.filter) as FilterUnduh) : row.filter;
  return { ...filter, jenis: row.jenis as FilterUnduh["jenis"], format: row.format as FilterUnduh["format"], ownerId: row.owner_id };
}

const HALAMAN = 5000;

function akunCepat(kolom: string, alias: string): string {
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

export async function halamanPesanan(filter: FilterUnduh, setelah: string | null) {
  const params: unknown[] = [filter.dari, filter.sampai, filter.akun || null, filter.status || null, filter.tag || null];
  let cursor = "";
  if (setelah) {
    const [orderId, itemId, modelId] = setelah.split("|");
    params.push(orderId ?? "", itemId ?? "", modelId ?? "");
    const n = params.length;
    cursor = ` and (p.order_id, p.item_id, p.model_id) > ($${n - 2}, $${n - 1}, $${n})`;
  }
  params.push(HALAMAN);
  return q(
    `select a.label as akun, p.tanggal::text as tanggal, p.waktu_pesan as waktu, p.order_id as "orderId",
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
     limit $${params.length}`,
    params,
    20_000,
  );
}

export async function halamanKlik(filter: FilterUnduh, setelah: string | null) {
  const params: unknown[] = [filter.dari, filter.sampai, filter.akun || null, filter.tag || null];
  let cursor = "";
  if (setelah) {
    params.push(setelah);
    cursor = ` and k.click_id > $${params.length}`;
  }
  params.push(HALAMAN);
  return q(
    `select a.label as akun, k.tanggal::text as tanggal, k.waktu, k.click_id as "clickId",
       k.tag_link1 as "tagLink1", k.tag_link2 as "tagLink2", k.tag_link3 as "tagLink3",
       k.tag_link4 as "tagLink4", k.tag_link5 as "tagLink5"
     from tarik_baris_klik k
     join affiliate_accounts a on a.id = k.account_id
     where k.tanggal between $1::date and $2::date
       and ${akunCepat("k.account_id", "a")}
       and ($4::text is null or k.tag_link1 = $4 or k.tag_link2 = $4 or k.tag_link3 = $4 or k.tag_link4 = $4 or k.tag_link5 = $4)
       ${cursor}
     order by k.click_id
     limit $${params.length}`,
    params,
    20_000,
  );
}

export async function halamanIklan(filter: FilterUnduh, setelah: string | null) {
  const jenis = (filter.koneksi || "").split(",").map((item) => item.trim()).filter(Boolean);
  const params: unknown[] = [filter.dari, filter.sampai, jenis.length ? jenis : null, filter.akun || null];
  let cursor = "";
  if (setelah) {
    const [tanggal, koneksi, kampanye, zona, negara] = setelah.split("|");
    params.push(tanggal ?? "", koneksi ?? "", kampanye ?? "", zona ?? "", negara ?? "");
    const n = params.length;
    cursor = ` and (s.tanggal, k.nama, s.kampanye_id, s.zona_id, s.negara) > ($${n - 4}::date, $${n - 3}, $${n - 2}, $${n - 1}, $${n})`;
  }
  params.push(HALAMAN);
  return q(
    `select k.nama as koneksi, s.tanggal::text as tanggal,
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
     limit $${params.length}`,
    params,
    12_000,
  );
}

export async function halamanGalaksion(filter: FilterUnduh, setelah: string | null) {
  const params: unknown[] = [filter.dari, filter.sampai, filter.koneksi || filter.akun || null, filter.zona || null];
  let cursor = "";
  if (setelah) {
    const [kampanye, zona, tanggal] = setelah.split("|");
    params.push(tanggal ?? "", kampanye ?? "", zona ?? "");
    const n = params.length;
    cursor = ` and (g.tanggal, g.kampanye_id, g.zona_id) > ($${n - 2}::date, $${n - 1}, $${n})`;
  }
  params.push(HALAMAN);
  return q(
    `select k.nama as koneksi, g.tanggal::text as tanggal, g.kampanye_id as "kampanyeId", g.zona_id as "zonaId",
       g.tayangan::float8 as tayangan, g.klik::float8 as klik, g.konversi::float8 as konversi, g.biaya::float8 as biaya
     from tarik_baris_galaksion g
     join koneksi_api k on k.id = g.koneksi_id
     where g.tanggal between $1::date and $2::date
       and ($3::text is null or k.id::text = $3 or lower(k.nama) = lower($3))
       and ($4::text is null or g.zona_id = $4)
       ${cursor}
     order by g.tanggal, g.kampanye_id, g.zona_id
     limit $${params.length}`,
    params,
    12_000,
  );
}
