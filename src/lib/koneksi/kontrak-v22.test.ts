import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { AppError } from "../affiliate/config.server.ts";
import { assertWriter } from "../affiliate/admin-session.server.ts";
import {
  KONTRAK_V22_SQL,
  hapusFolderIsi,
  isiFolder,
  sisipGalat,
  urutanBawah,
  urutkanFolderIds,
  urutkanIsi,
  type Sql,
} from "./kontrak-v22.ts";

const AFF = "10000000-0000-4000-8000-0000000000a1";
const POP = "10000000-0000-4000-8000-0000000000a2";
const ECO = "10000000-0000-4000-8000-0000000000b1";
const CLK = "10000000-0000-4000-8000-0000000000b2";
const HILL = "10000000-0000-4000-8000-0000000000b3";
const S1 = "10000000-0000-4000-8000-0000000000c1";
const S2 = "10000000-0000-4000-8000-0000000000c2";
const S3 = "10000000-0000-4000-8000-0000000000c3";
const S4 = "10000000-0000-4000-8000-0000000000c4";

const AWAL = `
create table folder_koneksi (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  urutan int not null default 0,
  dibuat_pada timestamptz not null default now()
);
create table koneksi_api (
  id uuid primary key,
  owner_id text not null,
  folder_id uuid,
  nama text not null,
  jenis text not null,
  base_url text not null,
  host text not null,
  cara_kunci text not null,
  nama_param text not null,
  kunci_enc text not null,
  kunci_hint char(4) not null,
  path_diizinkan text[] not null,
  path_cek text,
  boleh_tulis boolean not null default false,
  batas_per_jam int not null default 60,
  status text not null,
  dicek_pada timestamptz,
  error_terakhir text,
  dibuat_pada timestamptz not null default now(),
  aktif_sejak timestamptz,
  pertama_valid_at timestamptz,
  interval_cek_menit int,
  urutan int not null default 0
);
create table affiliate_accounts (
  id uuid primary key,
  owner_user_id text not null,
  label text not null,
  token_enc text,
  token_hint char(4),
  token_status text not null,
  token_checked_at timestamptz,
  last_pull_at timestamptz,
  last_error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  aktif_sejak timestamptz,
  pertama_valid_at timestamptz,
  interval_cek_menit int
);
create table pengaturan (
  kunci text primary key,
  nilai text not null
);
insert into folder_koneksi (id, nama, urutan) values
  ('${AFF}', 'Affiliate', 2),
  ('${POP}', 'Pengiklan Popunder', 1);
insert into koneksi_api
  (id, owner_id, folder_id, nama, jenis, base_url, host, cara_kunci, nama_param, kunci_enc, kunci_hint, path_diizinkan, status, error_terakhir, dibuat_pada, urutan)
values
  ('${ECO}', 'owner', '${AFF}', 'Ecomobi', 'kustom', 'https://ecomobi.example', 'ecomobi.example', 'header', 'x-key', 'rahasia-kunci', 'abcd', array['/cek'], 'valid', null, '2026-01-01', 0),
  ('${CLK}', 'owner', '${POP}', 'Clickadu', 'clickadu', 'https://clickadu.example', 'clickadu.example', 'header', 'x-key', 'rahasia-kunci', 'efgh', array['/cek'], 'error', 'HTTP_401', '2026-01-02', 0),
  ('${HILL}', 'owner', '${POP}', 'HilltopAds', 'hilltopads', 'https://hilltop.example', 'hilltop.example', 'header', 'x-key', 'rahasia-kunci', 'ijkl', array['/cek'], 'kedaluwarsa', 'TOKEN_EXPIRED', '2026-01-03', 0);
insert into affiliate_accounts (id, owner_user_id, label, token_enc, token_hint, token_status, last_error_code) values
  ('${S1}', 'owner', 'Ipal', 'token-rahasia', 'ipal', 'valid', null),
  ('${S2}', 'owner', 'Akun Dua', 'token-rahasia', 'dua1', 'kedaluwarsa', 'TOKEN_EXPIRED'),
  ('${S3}', 'owner', 'Akun Tiga', 'token-rahasia', 'tiga', 'belum_dicek', null),
  ('${S4}', 'owner', 'Akun Empat', 'token-rahasia', 'empa', 'error', 'SOURCE_TIMEOUT');
`;

function sqlOf(db: PGlite): Sql {
  return (async (text, params) => {
    const result = await db.query<Record<string, unknown>>(text, params);
    return result.rows;
  }) as Sql;
}

async function dbBaru() {
  const db = new PGlite();
  await db.exec(AWAL);
  return db;
}

describe("kontrak v2.2", () => {
  it("migrasi tidak menghapus koneksi, 4 akun Shopee, atau status cek", async () => {
    const db = await dbBaru();
    const sebelumK = await db.query<{ id: string; status: string }>(`select id::text as id, status from koneksi_api order by id`);
    const sebelumA = await db.query<{ id: string; token_status: string }>(`select id::text as id, token_status from affiliate_accounts order by id`);
    await db.exec(KONTRAK_V22_SQL);
    await db.exec(KONTRAK_V22_SQL);
    const sesudahK = await db.query<{ id: string; status: string }>(`select id::text as id, status from koneksi_api order by id`);
    const sesudahA = await db.query<{ id: string; token_status: string }>(`select id::text as id, token_status from affiliate_accounts order by id`);
    assert.equal(sesudahK.rows.length, 3);
    assert.equal(sesudahA.rows.length, 4);
    assert.deepEqual(sesudahK.rows, sebelumK.rows);
    assert.deepEqual(sesudahA.rows, sebelumA.rows);
    const cadangan = await db.query<{ n: number }>(`select count(*)::int as n from bak_20261121_affiliate_accounts`);
    assert.equal(cadangan.rows[0]?.n, 4);
    const enc = await db.query<{ column_name: string }>(
      `select column_name from information_schema.columns
       where table_name in ('bak_20261121_koneksi_api', 'bak_20261121_affiliate_accounts', 'bak_20261121_folder_koneksi')
         and column_name like '%enc%'`,
    );
    assert.equal(enc.rows.length, 0);
    const hidup = await db.query<{ column_name: string }>(
      `select column_name from information_schema.columns where table_name = 'koneksi_api' and column_name = 'kunci_enc'`,
    );
    assert.equal(hidup.rows.length, 1);
    const urut = await db.query<{ nama: string; urutan: number }>(
      `select nama, urutan from koneksi_api where folder_id = $1 order by urutan`,
      [POP],
    );
    assert.deepEqual(urut.rows.map((row) => [row.nama, row.urutan]), [["Clickadu", 1], ["HilltopAds", 2]]);
    await db.query(`update koneksi_api set urutan = 9 where id = $1`, [CLK]);
    await db.query(`delete from pengaturan where kunci = 'urutan_koneksi_awal_v22'`);
    await db.exec(KONTRAK_V22_SQL);
    const tetap = await db.query<{ urutan: number }>(`select urutan from koneksi_api where id = $1`, [CLK]);
    assert.equal(tetap.rows[0]?.urutan, 9);
  });

  it("folder Ecomobi menampung kartu yang dipindah, dan tetap setelah dibaca ulang", async () => {
    const db = await dbBaru();
    await db.exec(KONTRAK_V22_SQL);
    const query = sqlOf(db);
    const dibuat = await query<{ id: string }>(
      `insert into folder_koneksi (nama, urutan) values ('Ecomobi', 3) returning id::text as id`,
    );
    const folderId = dibuat[0]!.id;
    const n = await urutanBawah(query, folderId, { jenis: "koneksi", id: ECO });
    await query(`update koneksi_api set folder_id = $2, urutan = $3 where id = $1`, [ECO, folderId, n]);
    const diEcomobi = await isiFolder(query, folderId);
    const diAffiliate = await isiFolder(query, AFF);
    assert.deepEqual(diEcomobi, [{ jenis: "koneksi", id: ECO }]);
    assert.equal(diAffiliate.some((item) => item.id === ECO), false);
    assert.equal(diAffiliate.filter((item) => item.jenis === "shopee").length, 4);
    const ulang = await isiFolder(query, folderId);
    assert.deepEqual(ulang, diEcomobi);
  });

  it("hapus folder berisi memindahkan kartu ke tanpa folder tanpa menghapus data", async () => {
    const db = await dbBaru();
    await db.exec(KONTRAK_V22_SQL);
    const query = sqlOf(db);
    const sebelum = await query<{ n: number }>(`select count(*)::int as n from koneksi_api`);
    const akun = await query<{ n: number }>(`select count(*)::int as n from affiliate_accounts`);
    const hasil = await hapusFolderIsi(query, POP);
    assert.equal(hasil.ok, true);
    assert.equal(hasil.koneksiDipindah, 2);
    const sisa = await query<{ id: string }>(`select id::text as id from folder_koneksi where id = $1`, [POP]);
    assert.equal(sisa.length, 0);
    const pindah = await query<{ folder_id: string | null }>(
      `select folder_id::text as folder_id from koneksi_api where id in ($1, $2) order by nama`,
      [CLK, HILL],
    );
    assert.deepEqual(pindah.map((row) => row.folder_id), [null, null]);
    const sesudah = await query<{ n: number }>(`select count(*)::int as n from koneksi_api`);
    const akun2 = await query<{ n: number }>(`select count(*)::int as n from affiliate_accounts`);
    assert.equal(sesudah[0]?.n, sebelum[0]?.n);
    assert.equal(akun2[0]?.n, akun[0]?.n);
    const tanpa = await isiFolder(query, null);
    assert.equal(tanpa.filter((item) => item.jenis === "koneksi").length, 2);
    assert.equal(tanpa.some((item) => item.jenis === "shopee"), false);
  });

  it("urutan folder dan kartu tersimpan di server", async () => {
    const db = await dbBaru();
    await db.exec(KONTRAK_V22_SQL);
    const query = sqlOf(db);
    await urutkanFolderIds(query, [AFF, POP]);
    const folder = await query<{ id: string; urutan: number }>(`select id::text as id, urutan from folder_koneksi order by urutan`);
    assert.deepEqual(folder.map((row) => row.id), [AFF, POP]);
    await assert.rejects(() => urutkanFolderIds(query, [AFF]), (err: unknown) => err instanceof AppError && err.code === "URUTAN_TIDAK_LENGKAP");
    const isi = await isiFolder(query, POP);
    const balik = isi.slice().reverse();
    await urutkanIsi(query, POP, balik);
    const ulang = await isiFolder(query, POP);
    assert.deepEqual(ulang.map((item) => item.id), balik.map((item) => item.id));
    await assert.rejects(() => urutkanIsi(query, POP, isi.slice(0, 1)), (err: unknown) => err instanceof AppError && err.code === "URUTAN_TIDAK_LENGKAP");
  });

  it("cek gagal menulis satu baris galat tanpa kunci, dan member ditolak", async () => {
    const db = await dbBaru();
    await db.exec(KONTRAK_V22_SQL);
    const query = sqlOf(db);
    const input = {
      sumber: "koneksi" as const,
      refId: CLK,
      asal: "ui_cek",
      endpoint: "/cek?token=supersecret&cookie=abc&api_key=xyz",
      httpStatus: 401,
      kode: "TOKEN_EXPIRED",
    };
    assert.equal(await sisipGalat(query, input), true);
    assert.equal(await sisipGalat(query, input), false);
    const rows = await query<{ endpoint: string; pesan: string; kode: string }>(
      `select endpoint, pesan, kode from galat_api`,
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.endpoint, "/cek");
    assert.equal(rows[0]?.kode, "TOKEN_EXPIRED");
    assert.match(rows[0]?.pesan ?? "", /Token kedaluwarsa/);
    assert.doesNotMatch(`${rows[0]?.endpoint} ${rows[0]?.pesan}`, /supersecret|cookie|api_key|rahasia/i);
    assert.throws(
      () => assertWriter({ id: "m", email: "m@sidiq.test", name: "Member", role: "member" }),
      (err: unknown) => err instanceof AppError && err.status === 403 && err.code === "FORBIDDEN",
    );
    assert.doesNotThrow(() => assertWriter({ id: "o", email: "o@sidiq.test", name: "Owner", role: "owner" }));
  });
});
