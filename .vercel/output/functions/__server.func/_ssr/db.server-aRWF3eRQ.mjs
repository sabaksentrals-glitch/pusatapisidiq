import { c as __exportAll } from "./ssr.mjs";
import { t as AppError } from "./admin-middleware-aM2o2XAu.mjs";
import { t as esm_default } from "../_libs/pg.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/db.server-aRWF3eRQ.js
var PESAN = {
	TOKEN_EXPIRED: "Token kedaluwarsa",
	TOKEN_INVALID: "Token tidak valid",
	DASHBOARD_UNAVAILABLE: "Dashboard tidak tersedia",
	CLICK_REPORT_UNAVAILABLE: "Laporan klik tidak tersedia",
	PESANAN_EXPORT_UNAVAILABLE: "Export pesanan tidak tersedia",
	SOURCE_AUTH_FAILED: "API menolak kunci",
	SOURCE_TIMEOUT: "API tidak menjawab",
	SOURCE_UNAVAILABLE: "API tidak bisa dihubungi",
	SOURCE_RATE_LIMITED: "API membatasi permintaan",
	SHOPEE_RATE_LIMITED: "Shopee membatasi permintaan",
	SHOPEE_UNAVAILABLE: "Shopee tidak bisa dihubungi",
	SHOPEE_EMPTY_SUSPECT: "Data Shopee kosong mencurigakan",
	PARTIAL_TIMEOUT: "Tarikan terpotong karena waktu habis",
	JOB_TIMEOUT: "Job tarik habis waktu",
	PULL_TIMEOUT: "Tarikan habis waktu",
	DIBATALKAN: "Tarikan dibatalkan",
	RATE_LIMITED: "Terlalu banyak permintaan"
};
var KODE_DOMAIN = [
	"TOKEN_EXPIRED",
	"TOKEN_INVALID",
	"DASHBOARD_UNAVAILABLE",
	"CLICK_REPORT_UNAVAILABLE",
	"SHOPEE_RATE_LIMITED",
	"SHOPEE_UNAVAILABLE",
	"SHOPEE_EMPTY_SUSPECT",
	"PARTIAL_TIMEOUT",
	"JOB_TIMEOUT"
];
function kodeAman(kode) {
	if (!kode) return null;
	const clean = kode.replace(/[\r\n]/g, " ").trim();
	if (!/^[A-Z0-9_]{1,40}$/.test(clean)) return null;
	return clean;
}
function pesanGalat(kode) {
	const clean = kodeAman(kode);
	if (!clean) return "Eror";
	if (PESAN[clean]) return PESAN[clean];
	const http = /^HTTP_(\d{3})$/.exec(clean) ?? /^SOURCE_HTTP_(\d{3})$/.exec(clean);
	if (http) return `HTTP ${http[1]}`;
	return clean;
}
function kodeDomain(kode) {
	const clean = kodeAman(kode);
	return Boolean(clean && KODE_DOMAIN.includes(clean));
}
function aksiGalat(asal) {
	const a = asal.trim().toLowerCase();
	if (!a || a === "daftar") return null;
	if (a.includes("otomatis")) return "cek_otomatis";
	if (a.includes("tarik") || a === "cron") return "tarik";
	if (a === "ui_cek" || a === "manual" || a === "mcp" || a.includes("cek")) return "cek";
	return "panggil";
}
function pesanAman(kode) {
	const text = pesanGalat(kode).replace(/[\r\n]/g, " ").trim().slice(0, 200);
	if (!text || /[=]|bearer\s+\S|spc_[a-z0-9]/i.test(text)) return "Eror";
	return text;
}
/** Path saja, tanpa query. Cookie, token, dan kunci dibuang. */
function pathSaja(path) {
	const raw = path.replace(/[\r\n]/g, " ").trim();
	let hanya = (/^(?:GET|POST|PUT|PATCH|DELETE)\s+(\/\S*)/i.exec(raw)?.[1] ?? raw).split("?")[0]?.split("#")[0] ?? "/";
	const slash = hanya.indexOf("/");
	if (!hanya.startsWith("/")) hanya = slash >= 0 ? hanya.slice(slash) : "/";
	hanya = hanya.split("?")[0] ?? "/";
	if (/cookie|token|authorization|api[_-]?key|secret|bearer/i.test(hanya)) return "/";
	return hanya.slice(0, 180) || "/";
}
function aksiDari(asal, path) {
	const gabung = `${asal} ${path}`.toLowerCase();
	if (/tarik|cron|liststats|report\/list|campaign/.test(gabung)) return "tarik";
	return "cek";
}
/** Path aman untuk tabel. Query, cookie, dan token dibuang. */
function endpointAman(metode, path) {
	const raw = path.replace(/[\r\n]/g, " ").trim();
	const prefixed = /^(GET|POST|PUT|PATCH|DELETE)\s+(\/\S*)/i.exec(raw);
	const method = prefixed?.[1]?.toUpperCase() ?? (/^[A-Z]{3,7}$/.test(metode.toUpperCase()) ? metode.toUpperCase() : "GET");
	let hanya = (prefixed?.[2] ?? raw).split("?")[0]?.split("#")[0] ?? "/";
	if (!hanya.startsWith("/")) hanya = "/";
	if (/cookie|token|authorization|api[_-]?key|secret|bearer/i.test(hanya)) hanya = "/";
	hanya = hanya.slice(0, 80);
	return `${method} ${hanya}`;
}
/** Aditif, idempoten. Backup dulu, tanpa DROP data koneksi/akun. */
var KONTRAK_V22_SQL = `
create table if not exists bak_20261121_folder_koneksi as
  select id, nama, urutan, dibuat_pada from folder_koneksi;
create table if not exists bak_20261121_koneksi_api as
  select id, owner_id, folder_id, nama, jenis, base_url, host, cara_kunci, nama_param, kunci_hint,
         path_diizinkan, path_cek, boleh_tulis, batas_per_jam, status, dicek_pada, error_terakhir,
         dibuat_pada, aktif_sejak, pertama_valid_at, interval_cek_menit, urutan
  from koneksi_api;
create table if not exists bak_20261121_affiliate_accounts as
  select id, owner_user_id, label, token_hint, token_status, token_checked_at, last_pull_at,
         last_error_code, created_at, updated_at, deleted_at, aktif_sejak, pertama_valid_at, interval_cek_menit
  from affiliate_accounts;
alter table affiliate_accounts add column if not exists folder_id uuid;
alter table affiliate_accounts add column if not exists urutan int not null default 0;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'affiliate_accounts_folder_id_fkey') then
    alter table affiliate_accounts
      add constraint affiliate_accounts_folder_id_fkey
      foreign key (folder_id) references folder_koneksi(id) on delete set null;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pengaturan where kunci = 'urutan_koneksi_awal_v22') then
    if not exists (select 1 from koneksi_api where urutan <> 0) then
      with ranked as (
        select id, row_number() over (partition by folder_id order by dibuat_pada, id) as n
        from koneksi_api
      )
      update koneksi_api k set urutan = ranked.n from ranked where k.id = ranked.id;
    end if;
    insert into pengaturan (kunci, nilai) values ('urutan_koneksi_awal_v22', '1')
    on conflict (kunci) do nothing;
  end if;
end $$;
create table if not exists galat_api (
  id uuid primary key default gen_random_uuid(),
  waktu timestamptz not null default now(),
  sumber text not null check (sumber in ('koneksi', 'shopee')),
  ref_id uuid,
  aksi text not null check (aksi in ('cek', 'tarik', 'panggil', 'cek_otomatis')),
  endpoint text,
  http_status int,
  kode text,
  pesan text,
  dilihat_pada timestamptz,
  constraint galat_api_pesan_len check (pesan is null or char_length(pesan) <= 200)
);
create index if not exists galat_api_waktu_desc on galat_api (waktu desc);
create index if not exists galat_api_ref_waktu_desc on galat_api (ref_id, waktu desc);
delete from galat_api where waktu < now() - interval '90 days';
`;
async function hapusFolderIsi(query, id) {
	if (!(await query(`select id from folder_koneksi where id = $1`, [id]))[0]) throw new AppError(404, "FOLDER_TIDAK_ADA", "Folder tidak ditemukan.");
	const koneksi = await query(`update koneksi_api set folder_id = null where folder_id = $1 returning id`, [id]);
	const akun = await query(`update affiliate_accounts set folder_id = null where folder_id = $1 returning id`, [id]);
	await query(`delete from folder_koneksi where id = $1`, [id]);
	return {
		ok: true,
		koneksiDipindah: koneksi.length + akun.length
	};
}
async function urutkanFolderIds(query, ids) {
	const rows = await query(`select id::text as id from folder_koneksi`);
	const ada = new Set(rows.map((row) => row.id));
	const unik = new Set(ids);
	if (ids.length !== ada.size || unik.size !== ids.length || ids.some((id) => !ada.has(id))) throw new AppError(400, "URUTAN_TIDAK_LENGKAP", "Urutan harus memuat semua folder.");
	for (let i = 0; i < ids.length; i += 1) await query(`update folder_koneksi set urutan = $2 where id = $1`, [ids[i], i + 1]);
	return { ok: true };
}
async function urutanBawah(query, folderId, kecuali) {
	return (await query(`select coalesce(max(n), 0)::int + 1 as n from (
       select urutan as n from koneksi_api
        where folder_id is not distinct from $1 and ($2::uuid is null or id <> $2)
       union all
       select urutan from affiliate_accounts
        where deleted_at is null and folder_id is not distinct from $1
          and ($3::uuid is null or id <> $3)
     ) t`, [
		folderId,
		kecuali?.jenis === "koneksi" ? kecuali.id : null,
		kecuali?.jenis === "shopee" ? kecuali.id : null
	]))[0]?.n ?? 1;
}
async function isiFolder(query, folderId) {
	const affiliateId = (await query(`select id::text as id from folder_koneksi where lower(nama) = 'affiliate' limit 1`))[0]?.id ?? null;
	const koneksi = await query(`select id::text as id from koneksi_api where folder_id is not distinct from $1 order by urutan, nama, id`, [folderId]);
	let akun = [];
	if (folderId && affiliateId === folderId) akun = await query(`select id::text as id from affiliate_accounts
       where deleted_at is null and (folder_id = $1 or folder_id is null)
       order by urutan, label, id`, [folderId]);
	else if (folderId) akun = await query(`select id::text as id from affiliate_accounts
       where deleted_at is null and folder_id = $1
       order by urutan, label, id`, [folderId]);
	else if (!affiliateId) akun = await query(`select id::text as id from affiliate_accounts
       where deleted_at is null and folder_id is null
       order by urutan, label, id`);
	return [...koneksi.map((row) => ({
		jenis: "koneksi",
		id: row.id
	})), ...akun.map((row) => ({
		jenis: "shopee",
		id: row.id
	}))];
}
async function urutkanIsi(query, folderId, items) {
	const ada = await isiFolder(query, folderId);
	const kunci = (item) => `${item.jenis}:${item.id}`;
	const diharapkan = new Set(ada.map(kunci));
	const dikirim = new Set(items.map(kunci));
	if (items.length !== ada.length || diharapkan.size !== dikirim.size || items.some((item) => !diharapkan.has(kunci(item)))) throw new AppError(400, "URUTAN_TIDAK_LENGKAP", "Urutan harus memuat semua kartu di folder ini.");
	for (let i = 0; i < items.length; i += 1) {
		const item = items[i];
		if (item.jenis === "koneksi") await query(`update koneksi_api set urutan = $2 where id = $1`, [item.id, i + 1]);
		else await query(`update affiliate_accounts set urutan = $2 where id = $1`, [item.id, i + 1]);
	}
	return { ok: true };
}
async function sisipGalat(query, input) {
	const aksi = aksiGalat(input.asal);
	if (!aksi) return false;
	const http = input.httpStatus != null && input.httpStatus >= 400 ? input.httpStatus : input.httpStatus;
	const kode = kodeAman(input.kode) ?? (http != null && http >= 400 ? `HTTP_${http}` : null);
	if (!kode && (http == null || http < 400)) return false;
	const ref = input.refId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.refId) ? input.refId : null;
	const rows = await query(`insert into galat_api (sumber, ref_id, aksi, endpoint, http_status, kode, pesan)
     select $1, $2::uuid, $3, $4, $5, $6, $7
     where not exists (
       select 1 from galat_api g
       where g.ref_id is not distinct from $2::uuid
         and g.kode is not distinct from $6
         and g.aksi = $3
         and (
           g.waktu > now() - interval '20 seconds'
           or (
             ($6 = 'SOURCE_UNAVAILABLE' or $6 like 'SOURCE_HTTP_5%')
             and g.waktu > now() - interval '7 days'
             and not exists (
               select 1 from riwayat_status r
               where r.ref_id is not distinct from g.ref_id
                 and r.status = 'valid'
                 and r.dicek_at > g.waktu
             )
           )
         )
     )
     returning id`, [
		input.sumber,
		ref,
		aksi,
		pathSaja(input.endpoint),
		http != null && http >= 100 ? http : null,
		kode,
		pesanAman(kode)
	]);
	return Boolean(rows[0]);
}
var db_server_exports = /* @__PURE__ */ __exportAll({
	ensureSchema: () => ensureSchema,
	q: () => q,
	tx: () => tx
});
var pool = null;
var schema = null;
function connectionString() {
	const url = process.env.NEON_DATABASE_URL?.trim() ?? "";
	if (!url) throw new AppError(503, "DB_NOT_CONNECTED", "Layanan belum siap.");
	return url;
}
function getPool() {
	const url = connectionString();
	if (!pool) {
		const local = /localhost|127\.0\.0\.1/.test(url);
		pool = new esm_default.Pool({
			connectionString: url,
			max: 8,
			connectionTimeoutMillis: 3e3,
			idleTimeoutMillis: 1e4,
			ssl: local ? void 0 : { rejectUnauthorized: false }
		});
		pool.on("connect", (client) => {
			client.query("set idle_in_transaction_session_timeout = '15s'").catch(() => void 0);
		});
	}
	return pool;
}
var SCHEMA_SQL = `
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
function logQuery(err, batas) {
	const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 180) : "galat";
	console.error(`${batas}: ${message}`);
}
async function ensureSchema() {
	if (!schema) schema = (async () => {
		const client = await getPool().connect();
		let ok = false;
		try {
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
			if (ok) try {
				await client.query("reset lock_timeout");
				await client.query("reset statement_timeout");
				client.release();
			} catch {
				client.release(true);
			}
			else client.release(true);
		}
		if (!ok) await getPool().query("select 1 from koneksi_api limit 1");
	})().catch((err) => {
		schema = null;
		throw err;
	});
	await schema;
}
async function q(text, params = [], timeoutMs) {
	await ensureSchema();
	if (!timeoutMs) return (await getPool().query(text, params)).rows;
	const client = await getPool().connect();
	try {
		await client.query("begin");
		await client.query("select set_config('idle_in_transaction_session_timeout', '15s', true)");
		await client.query("select set_config('statement_timeout', $1, true)", [String(timeoutMs)]);
		await client.query("select set_config('lock_timeout', $1, true)", [String(Math.min(timeoutMs, 1500))]);
		const result = await client.query(text, params);
		await client.query("commit");
		return result.rows;
	} catch (err) {
		try {
			await client.query("rollback");
		} catch {}
		logQuery(err, `query gagal (${timeoutMs}ms)`);
		throw err;
	} finally {
		client.release();
	}
}
async function tx(fn, batas) {
	await ensureSchema();
	const client = await getPool().connect();
	const query = async (text, params = []) => {
		return (await client.query(text, params)).rows;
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
		} catch {}
		throw err;
	} finally {
		client.release();
	}
}
//#endregion
export { sisipGalat as a, urutkanIsi as c, kodeAman as d, kodeDomain as f, hapusFolderIsi as i, aksiDari as l, q as n, urutanBawah as o, pesanGalat as p, tx as r, urutkanFolderIds as s, db_server_exports as t, endpointAman as u };
