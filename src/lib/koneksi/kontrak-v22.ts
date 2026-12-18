import { AppError } from "../affiliate/config.server.ts";
import { aksiGalat, kodeAman, pathSaja, pesanAman } from "./galat.ts";

export type Sql = <T extends Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

/** Aditif, idempoten. Backup dulu, tanpa DROP data koneksi/akun. */
export const KONTRAK_V22_SQL = `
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

export async function hapusFolderIsi(query: Sql, id: string): Promise<{ ok: true; koneksiDipindah: number }> {
  const found = await query<{ id: string }>(`select id from folder_koneksi where id = $1`, [id]);
  if (!found[0]) throw new AppError(404, "FOLDER_TIDAK_ADA", "Folder tidak ditemukan.");
  const koneksi = await query<{ id: string }>(
    `update koneksi_api set folder_id = null where folder_id = $1 returning id`,
    [id],
  );
  const akun = await query<{ id: string }>(
    `update affiliate_accounts set folder_id = null where folder_id = $1 returning id`,
    [id],
  );
  await query(`delete from folder_koneksi where id = $1`, [id]);
  return { ok: true, koneksiDipindah: koneksi.length + akun.length };
}

export async function urutkanFolderIds(query: Sql, ids: string[]): Promise<{ ok: true }> {
  const rows = await query<{ id: string }>(`select id::text as id from folder_koneksi`);
  const ada = new Set(rows.map((row) => row.id));
  const unik = new Set(ids);
  if (ids.length !== ada.size || unik.size !== ids.length || ids.some((id) => !ada.has(id))) {
    throw new AppError(400, "URUTAN_TIDAK_LENGKAP", "Urutan harus memuat semua folder.");
  }
  for (let i = 0; i < ids.length; i += 1) {
    await query(`update folder_koneksi set urutan = $2 where id = $1`, [ids[i], i + 1]);
  }
  return { ok: true };
}

export async function urutanBawah(query: Sql, folderId: string | null, kecuali?: { jenis: "koneksi" | "shopee"; id: string }): Promise<number> {
  const rows = await query<{ n: number }>(
    `select coalesce(max(n), 0)::int + 1 as n from (
       select urutan as n from koneksi_api
        where folder_id is not distinct from $1 and ($2::uuid is null or id <> $2)
       union all
       select urutan from affiliate_accounts
        where deleted_at is null and folder_id is not distinct from $1
          and ($3::uuid is null or id <> $3)
     ) t`,
    [folderId, kecuali?.jenis === "koneksi" ? kecuali.id : null, kecuali?.jenis === "shopee" ? kecuali.id : null],
  );
  return rows[0]?.n ?? 1;
}

type Isi = { jenis: "koneksi" | "shopee"; id: string };

export async function isiFolder(query: Sql, folderId: string | null): Promise<Isi[]> {
  const affiliate = await query<{ id: string }>(
    `select id::text as id from folder_koneksi where lower(nama) = 'affiliate' limit 1`,
  );
  const affiliateId = affiliate[0]?.id ?? null;
  const koneksi = await query<{ id: string }>(
    `select id::text as id from koneksi_api where folder_id is not distinct from $1 order by urutan, nama, id`,
    [folderId],
  );
  let akun: { id: string }[] = [];
  if (folderId && affiliateId === folderId) {
    akun = await query<{ id: string }>(
      `select id::text as id from affiliate_accounts
       where deleted_at is null and (folder_id = $1 or folder_id is null)
       order by urutan, label, id`,
      [folderId],
    );
  } else if (folderId) {
    akun = await query<{ id: string }>(
      `select id::text as id from affiliate_accounts
       where deleted_at is null and folder_id = $1
       order by urutan, label, id`,
      [folderId],
    );
  } else if (!affiliateId) {
    akun = await query<{ id: string }>(
      `select id::text as id from affiliate_accounts
       where deleted_at is null and folder_id is null
       order by urutan, label, id`,
    );
  }
  return [
    ...koneksi.map((row) => ({ jenis: "koneksi" as const, id: row.id })),
    ...akun.map((row) => ({ jenis: "shopee" as const, id: row.id })),
  ];
}

export async function urutkanIsi(query: Sql, folderId: string | null, items: Isi[]): Promise<{ ok: true }> {
  const ada = await isiFolder(query, folderId);
  const kunci = (item: Isi) => `${item.jenis}:${item.id}`;
  const diharapkan = new Set(ada.map(kunci));
  const dikirim = new Set(items.map(kunci));
  if (items.length !== ada.length || diharapkan.size !== dikirim.size || items.some((item) => !diharapkan.has(kunci(item)))) {
    throw new AppError(400, "URUTAN_TIDAK_LENGKAP", "Urutan harus memuat semua kartu di folder ini.");
  }
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]!;
    if (item.jenis === "koneksi") {
      await query(`update koneksi_api set urutan = $2 where id = $1`, [item.id, i + 1]);
    } else {
      await query(`update affiliate_accounts set urutan = $2 where id = $1`, [item.id, i + 1]);
    }
  }
  return { ok: true };
}

export async function sisipGalat(
  query: Sql,
  input: {
    sumber: "koneksi" | "shopee";
    refId: string | null;
    asal: string;
    endpoint: string;
    httpStatus: number | null;
    kode: string | null;
  },
): Promise<boolean> {
  const aksi = aksiGalat(input.asal);
  if (!aksi) return false;
  const http = input.httpStatus != null && input.httpStatus >= 400 ? input.httpStatus : input.httpStatus;
  const kode = kodeAman(input.kode) ?? (http != null && http >= 400 ? `HTTP_${http}` : null);
  if (!kode && (http == null || http < 400)) return false;
  const ref = input.refId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.refId) ? input.refId : null;
  const rows = await query<{ id: string }>(
    `insert into galat_api (sumber, ref_id, aksi, endpoint, http_status, kode, pesan)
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
     returning id`,
    [input.sumber, ref, aksi, pathSaja(input.endpoint), http != null && http >= 100 ? http : null, kode, pesanAman(kode)],
  );
  return Boolean(rows[0]);
}
