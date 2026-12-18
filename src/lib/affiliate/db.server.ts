import pg from "pg";
import { AppError } from "./config.server";
import { KONTRAK_V22_SQL } from "@/lib/koneksi/kontrak-v22";

let pool: pg.Pool | null = null;
let schema: Promise<void> | null = null;

function connectionString(): string {
  const url = process.env.NEON_DATABASE_URL?.trim() ?? "";
  if (!url) throw new AppError(503, "DB_NOT_CONNECTED", "Layanan belum siap.");
  return url;
}

function getPool(): pg.Pool {
  const url = connectionString();
  if (!pool) {
    const local = /localhost|127\.0\.0\.1/.test(url);
    pool = new pg.Pool({
      connectionString: url,
      max: 8,
      connectionTimeoutMillis: 3_000,
      idleTimeoutMillis: 10_000,
      ssl: local ? undefined : { rejectUnauthorized: false },
    });
    pool.on("connect", (client) => {
      client.query("set idle_in_transaction_session_timeout = '15s'").catch(() => undefined);
    });
  }
  return pool;
}

const SCHEMA_SQL = `
create table if not exists affiliate_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_user_id text not null,
  label text not null,
  token_enc text,
  token_hint char(4),
  token_status text not null default 'belum_dicek'
    check (token_status in ('valid','kedaluwarsa','belum_dicek','error','dihapus')),
  token_checked_at timestamptz,
  last_pull_at timestamptz,
  last_error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create unique index if not exists affiliate_accounts_owner_label
  on affiliate_accounts (owner_user_id, label) where deleted_at is null;
create table if not exists affiliate_daily_summary (
  account_id uuid not null references affiliate_accounts(id),
  tanggal date not null,
  klik int not null default 0,
  pesanan int not null default 0,
  komisi_kotor_idr bigint not null default 0,
  produk_terjual int not null default 0,
  total_pembelian_idr bigint not null default 0,
  pembeli_baru int not null default 0,
  ditarik_at timestamptz not null default now(),
  primary key (account_id, tanggal)
);
create table if not exists affiliate_conversions (
  account_id uuid not null references affiliate_accounts(id),
  order_id text not null,
  checkout_id text,
  waktu_pesan timestamptz,
  tanggal date not null,
  status_pesanan text,
  nama_produk text not null,
  jumlah int not null default 1,
  harga_idr bigint not null default 0,
  total_pembelian_idr bigint not null default 0,
  komisi_idr bigint not null default 0,
  status_komisi text,
  ditarik_at timestamptz not null default now(),
  primary key (account_id, order_id, nama_produk)
);
create index if not exists affiliate_conversions_account_tanggal
  on affiliate_conversions (account_id, tanggal desc);
create table if not exists pull_jobs (
  id uuid primary key default gen_random_uuid(),
  owner_user_id text not null,
  account_ids uuid[] not null,
  dari date not null,
  sampai date not null,
  status text not null default 'antri'
    check (status in ('antri','jalan','selesai','sebagian','gagal')),
  hasil jsonb,
  started_at timestamptz,
  finished_at timestamptz
);
alter table pull_jobs add column if not exists progress_at timestamptz;
alter table pull_jobs add column if not exists prioritas int not null default 0;
alter table pull_jobs add column if not exists laporan text[] not null default '{pesanan,klik}';
alter table pull_jobs add column if not exists lease_until timestamptz;
alter table pull_jobs add column if not exists kursor int not null default 0;
alter table pull_jobs add column if not exists lease_token uuid;
alter table pull_jobs add column if not exists sudah_bersih boolean not null default false;
alter table pull_jobs add column if not exists tampil_otomatis boolean not null default false;
create table if not exists tarik_berkas (
  account_id uuid not null,
  tanggal date not null,
  jenis text not null check (jenis in ('pesanan','klik')),
  bagian bigint not null default 0,
  isi text not null,
  disimpan_at timestamptz not null default now(),
  primary key (account_id, tanggal, jenis, bagian)
);
create table if not exists shopee_tampil (
  account_id uuid not null,
  tanggal date not null,
  primary key (account_id, tanggal)
);
create table if not exists mcp_audit (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  ip text,
  tool text,
  ok boolean,
  error_code text
);
create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);
create table if not exists admin_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references admin_users(id),
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table admin_users add column if not exists role text not null default 'admin';

create table if not exists folder_koneksi (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  urutan int not null default 0,
  dibuat_pada timestamptz not null default now()
);
create unique index if not exists folder_koneksi_nama_ci on folder_koneksi (lower(nama));
insert into folder_koneksi (nama, urutan)
select 'Pengiklan Popunder', 1
where not exists (select 1 from folder_koneksi where lower(nama) = lower('Pengiklan Popunder'));
insert into folder_koneksi (nama, urutan)
select 'Affiliate', 2
where not exists (select 1 from folder_koneksi where lower(nama) = lower('Affiliate'));

create table if not exists koneksi_api (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null,
  folder_id uuid references folder_koneksi(id) on delete set null,
  nama text not null,
  jenis text not null check (jenis in ('shopee','clickadu','propellerads','adsterra','hilltopads','galaksion','kustom')),
  base_url text not null,
  host text not null,
  cara_kunci text not null check (cara_kunci in ('header','bearer','query','login')),
  nama_param text not null,
  kunci_enc text not null,
  kunci_hint char(4) not null,
  path_diizinkan text[] not null,
  path_cek text,
  boleh_tulis boolean not null default false,
  header_tambahan jsonb not null default '{}'::jsonb,
  batas_per_jam int not null default 60,
  status text not null default 'belum_dicek' check (status in ('belum_dicek','valid','kedaluwarsa','error')),
  dicek_pada timestamptz,
  error_terakhir text,
  login_path text,
  token_path text,
  akun_enc text,
  akun_hint char(4),
  sandi_enc text,
  sesi_token_enc text,
  sesi_token_hingga timestamptz,
  dibuat_pada timestamptz not null default now()
);
create unique index if not exists koneksi_api_owner_nama_ci on koneksi_api (owner_id, lower(nama));
create index if not exists koneksi_api_owner_folder on koneksi_api (owner_id, folder_id);
create index if not exists koneksi_api_owner_jenis on koneksi_api (owner_id, jenis);
alter table koneksi_api add column if not exists login_path text;
alter table koneksi_api add column if not exists token_path text;
alter table koneksi_api add column if not exists akun_enc text;
alter table koneksi_api add column if not exists akun_hint char(4);
alter table koneksi_api add column if not exists sandi_enc text;
alter table koneksi_api add column if not exists sesi_token_enc text;
alter table koneksi_api add column if not exists sesi_token_hingga timestamptz;
do $$
declare nama text;
begin
  for nama in
    select conname from pg_constraint
    where conrelid = 'koneksi_api'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%cara_kunci%'
  loop
    execute format('alter table koneksi_api drop constraint %I', nama);
  end loop;
end $$;
alter table koneksi_api add constraint koneksi_api_cara_kunci_check
  check (cara_kunci in ('header','bearer','query','login'));
do $$
declare nama text;
begin
  for nama in
    select conname from pg_constraint
    where conrelid = 'koneksi_api'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%jenis%'
      and pg_get_constraintdef(oid) not ilike '%cara_kunci%'
  loop
    execute format('alter table koneksi_api drop constraint %I', nama);
  end loop;
end $$;
alter table koneksi_api add constraint koneksi_api_jenis_check
  check (jenis in ('shopee','clickadu','propellerads','adsterra','hilltopads','galaksion','kustom'));

create table if not exists ads_daily_stats (
  koneksi_id uuid not null,
  jenis text not null,
  tanggal date not null,
  kampanye_id text not null default '',
  zona_id text not null default '',
  negara text not null default '',
  tayangan bigint not null default 0,
  klik bigint not null default 0,
  konversi bigint not null default 0,
  spend numeric(18,6) not null default 0,
  kode_mata_uang char(3) not null,
  cpm numeric(18,6),
  ditarik_at timestamptz not null default now(),
  primary key (koneksi_id, tanggal, kampanye_id, zona_id, negara)
);
create table if not exists ads_balance_snapshots (
  id uuid primary key default gen_random_uuid(),
  koneksi_id uuid not null,
  ditarik_at timestamptz not null default now(),
  saldo numeric(18,6) not null,
  kode_mata_uang char(3) not null,
  kode_mata_uang_asumsi boolean not null default false
);
create table if not exists affiliate_daily_stats (
  koneksi_id uuid not null,
  jenis text not null default 'ecomobi',
  tanggal date not null,
  advertiser_id text not null default '',
  jumlah_pesanan integer not null default 0,
  pendapatan numeric(18,6) not null default 0,
  pendapatan_disetujui numeric(18,6) not null default 0,
  kode_mata_uang char(3) not null default 'IDR',
  ditarik_at timestamptz not null default now(),
  primary key (koneksi_id, tanggal, advertiser_id)
);
create table if not exists ads_campaign_meta (
  koneksi_id uuid not null,
  kampanye_id text not null,
  nama text not null,
  diperbarui_at timestamptz not null default now(),
  primary key (koneksi_id, kampanye_id)
);
create table if not exists pull_jobs_iklan (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null,
  jenis text not null,
  koneksi_ids uuid[] not null,
  dari date not null,
  sampai date not null,
  status text not null default 'antri' check (status in ('antri','jalan','selesai','sebagian','gagal')),
  hasil jsonb,
  started_at timestamptz,
  finished_at timestamptz
);
alter table pull_jobs_iklan add column if not exists progress_at timestamptz;
alter table pull_jobs_iklan add column if not exists locked_at timestamptz;
create table if not exists ad_actions (
  id uuid primary key default gen_random_uuid(),
  koneksi_id uuid not null,
  jenis_aksi text not null,
  target jsonb not null,
  status text not null check (status in ('menunggu','disetujui','ditolak','berhasil','gagal','kedaluwarsa')),
  diajukan_oleh text not null,
  diajukan_at timestamptz not null default now(),
  hangus_at timestamptz not null,
  disetujui_oleh text,
  disetujui_at timestamptz,
  hasil jsonb,
  error_code text
);
create table if not exists ad_action_audit (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  action_id uuid not null,
  actor text not null,
  event text not null,
  detail jsonb
);
create table if not exists log_panggilan_api (
  id uuid primary key default gen_random_uuid(),
  waktu timestamptz not null default now(),
  owner_id text not null,
  koneksi_id uuid,
  nama_koneksi text not null,
  asal text not null,
  metode text not null,
  host text not null,
  path text not null,
  status_http int,
  durasi_ms int,
  kode_error text
);
create index if not exists log_panggilan_api_owner_waktu on log_panggilan_api (owner_id, waktu desc);
alter table affiliate_conversions add column if not exists tag_link1 text;
alter table affiliate_conversions add column if not exists tag_link2 text;
alter table affiliate_conversions add column if not exists tag_link3 text;
alter table affiliate_conversions add column if not exists tag_link4 text;
alter table affiliate_conversions add column if not exists tag_link5 text;
alter table affiliate_conversions add column if not exists komisi_bersih_idr bigint not null default 0;
alter table affiliate_conversions add column if not exists komisi_barang_idr bigint not null default 0;
alter table affiliate_conversions add column if not exists order_status_mentah text;
alter table affiliate_daily_summary alter column klik drop not null;

create table if not exists riwayat_status (
  id uuid primary key default gen_random_uuid(),
  jenis text not null check (jenis in ('koneksi', 'shopee')),
  ref_id uuid not null,
  status text not null check (status in ('valid', 'error', 'kedaluwarsa')),
  kode_error text,
  dicek_at timestamptz not null default now(),
  asal text not null check (asal in ('manual', 'otomatis', 'tarik'))
);
create index if not exists riwayat_status_ref_dicek on riwayat_status (ref_id, dicek_at desc);
alter table koneksi_api add column if not exists aktif_sejak timestamptz;
alter table koneksi_api add column if not exists pertama_valid_at timestamptz;
alter table koneksi_api add column if not exists interval_cek_menit int;
alter table koneksi_api add column if not exists urutan int not null default 0;
alter table affiliate_accounts add column if not exists aktif_sejak timestamptz;
alter table affiliate_accounts add column if not exists pertama_valid_at timestamptz;
alter table affiliate_accounts add column if not exists interval_cek_menit int;
alter table affiliate_accounts add column if not exists situs text;
create table if not exists pengaturan (
  kunci text primary key,
  nilai text not null
);
alter table ads_balance_snapshots alter column saldo drop not null;
alter table ads_balance_snapshots add column if not exists galat text;
alter table pull_jobs add column if not exists pesanan_selesai boolean not null default false;
alter table pull_jobs add column if not exists kursor_klik int not null default 0;
alter table pull_jobs add column if not exists klik_hari date;
alter table pull_jobs add column if not exists klik_selesai boolean not null default false;
alter table pull_jobs add column if not exists klik_tugas text;
alter table pull_jobs add column if not exists pesanan_hari date;
alter table pull_jobs add column if not exists pesanan_tugas text;
create table if not exists tarik_baris_klik (
  account_id uuid not null,
  click_id text not null,
  tanggal date not null,
  waktu timestamptz,
  tag_link1 text,
  tag_link2 text,
  tag_link3 text,
  tag_link4 text,
  tag_link5 text,
  raw jsonb,
  primary key (account_id, click_id)
);
create index if not exists tarik_baris_klik_akun_tgl_id on tarik_baris_klik (account_id, tanggal, click_id);
create index if not exists tarik_baris_klik_akun_tgl_tag1 on tarik_baris_klik (account_id, tanggal, tag_link1);
create index if not exists tarik_baris_klik_akun_tgl_tag2 on tarik_baris_klik (account_id, tanggal, tag_link2);
create table if not exists tarik_baris_pesanan (
  account_id uuid not null,
  order_id text not null,
  item_id text not null,
  model_id text not null default '',
  tanggal date not null,
  waktu_pesan timestamptz,
  nama text,
  qty int,
  harga bigint,
  total bigint,
  komisi bigint,
  komisi_bersih bigint,
  komisi_barang bigint,
  status text,
  order_status text,
  tag_link1 text,
  tag_link2 text,
  tag_link3 text,
  tag_link4 text,
  tag_link5 text,
  raw jsonb,
  primary key (account_id, order_id, item_id, model_id)
);
create index if not exists tarik_baris_pesanan_akun_tgl_order on tarik_baris_pesanan (account_id, tanggal, order_id, item_id, model_id);
create index if not exists tarik_baris_pesanan_akun_tgl_tag1 on tarik_baris_pesanan (account_id, tanggal, tag_link1);
create table if not exists tarik_baris_galaksion (
  koneksi_id uuid not null,
  tanggal date not null,
  kampanye_id text not null,
  zona_id text not null,
  tayangan bigint not null default 0,
  klik bigint not null default 0,
  konversi bigint not null default 0,
  biaya numeric(18,6) not null default 0,
  raw jsonb,
  primary key (koneksi_id, tanggal, kampanye_id, zona_id)
);
create index if not exists tarik_baris_galaksion_zona on tarik_baris_galaksion (zona_id);
create table if not exists unduh_tautan (
  token_hash text primary key,
  jenis text not null,
  format text not null,
  filter jsonb not null,
  owner_id text not null,
  hangus_at timestamptz not null
);
do $$
begin
  if not exists (select 1 from pengaturan where kunci = 'akses_penuh_6x') then
    update koneksi_api set boleh_tulis = true, path_diizinkan = array['*']::text[];
    insert into pengaturan (kunci, nilai) values ('akses_penuh_6x', '1');
  end if;
end $$;
${KONTRAK_V22_SQL}
`;

function logQuery(err: unknown, batas: string): void {
  const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 180) : "galat";
  console.error(`${batas}: ${message}`);
}

export async function ensureSchema(): Promise<void> {
  if (!schema) {
    schema = (async () => {
      const client = await getPool().connect();
      let ok = false;
      try {
        // Jangan antre di belakang transaksi tarik. ALTER butuh kunci eksklusif;
        // tanpa batas, daftar koneksi menggantung sampai klien memutus.
        await client.query("set lock_timeout = '800ms'");
        await client.query("set statement_timeout = '8s'");
        await client.query(SCHEMA_SQL);
        ok = true;
      } catch (err) {
        logQuery(err, "skema tidak menunggu kunci tarik");
      }
      try {
        await client.query("alter table pull_jobs add column if not exists sudah_bersih boolean not null default false");
        await client.query("alter table pull_jobs add column if not exists klik_tugas text");
        await client.query("alter table pull_jobs add column if not exists pesanan_hari date");
        await client.query("alter table pull_jobs add column if not exists pesanan_tugas text");
      } catch (err) {
        logQuery(err, "kolom sudah_bersih");
      } finally {
        if (ok) {
          try {
            await client.query("reset lock_timeout");
            await client.query("reset statement_timeout");
            client.release();
          } catch {
            client.release(true);
          }
        } else client.release(true);
      }
      if (!ok) await getPool().query("select 1 from koneksi_api limit 1");
    })().catch((err) => {
      schema = null;
      throw err;
    });
  }
  await schema;
}

export async function q<T extends pg.QueryResultRow>(
  text: string,
  params: unknown[] = [],
  timeoutMs?: number,
): Promise<T[]> {
  await ensureSchema();
  if (!timeoutMs) {
    const result = await getPool().query<T>(text, params);
    return result.rows;
  }
  const client = await getPool().connect();
  try {
    await client.query("begin");
    await client.query("select set_config('idle_in_transaction_session_timeout', '15s', true)");
    await client.query("select set_config('statement_timeout', $1, true)", [String(timeoutMs)]);
    await client.query("select set_config('lock_timeout', $1, true)", [String(Math.min(timeoutMs, 1_500))]);
    const result = await client.query<T>(text, params);
    await client.query("commit");
    return result.rows;
  } catch (err) {
    try {
      await client.query("rollback");
    } catch {
      /* koneksi sudah batal */
    }
    logQuery(err, `query gagal (${timeoutMs}ms)`);
    throw err;
  } finally {
    client.release();
  }
}

export async function tx<T>(
  fn: (query: <R extends pg.QueryResultRow>(text: string, params?: unknown[]) => Promise<R[]>) => Promise<T>,
  batas?: { kunciMs?: number; pernyataanMs?: number },
): Promise<T> {
  await ensureSchema();
  const client = await getPool().connect();
  const query = async <R extends pg.QueryResultRow>(text: string, params: unknown[] = []) => {
    const result = await client.query<R>(text, params);
    return result.rows;
  };
  try {
    await client.query("begin");
    await client.query("select set_config('idle_in_transaction_session_timeout', '15s', true)");
    if (batas?.kunciMs) await client.query("select set_config('lock_timeout', $1, true)", [String(batas.kunciMs)]);
    if (batas?.pernyataanMs) await client.query("select set_config('statement_timeout', $1, true)", [String(batas.pernyataanMs)]);
    const value = await fn(query);
    await client.query("commit");
    return value;
  } catch (err) {
    try {
      await client.query("rollback");
    } catch {
      /* the connection is discarded by release */
    }
    throw err;
  } finally {
    client.release();
  }
}
