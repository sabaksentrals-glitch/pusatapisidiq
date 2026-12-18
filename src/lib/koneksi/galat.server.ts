import { AppError } from "@/lib/affiliate/config.server";
import { q } from "@/lib/affiliate/db.server";
import type { SessionUser } from "@/lib/affiliate/admin-session.server";
import { visibleOwner } from "./access.server";
import { aksiDari, endpointAman, kodeAman, kodeDomain, pesanGalat } from "./galat";
import { sisipGalat, type Sql } from "./kontrak-v22";

export type GalatItem = {
  waktu: string;
  koneksi: string;
  koneksiId: string | null;
  folder: string;
  aksi: "cek" | "tarik";
  endpoint: string;
  statusHttp: number | null;
  kode: string;
  pesan: string;
};

type Mentah = {
  waktu: Date | string;
  koneksi: string | null;
  koneksi_id: string | null;
  folder: string | null;
  aksi: string | null;
  metode: string | null;
  path: string | null;
  status_http: number | string | null;
  kode: string | null;
};

const SUMBER = `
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

function hari(value: string, field: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new AppError(400, "VALIDATION_ERROR", "Tanggal tidak valid", { [field]: "YYYY-MM-DD" });
  }
  return new Date(`${value}T00:00:00+07:00`);
}

function httpAman(value: number | string | null): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 100 || n > 599) return null;
  return n;
}

function susunItem(row: Mentah): GalatItem | null {
  const kode = kodeAman(row.kode);
  const http = httpAman(row.status_http);
  const path = row.path ?? "";
  const generik = path === "/tarik" || path === "/cek";
  const dariJob = path.startsWith("GET /") || path.startsWith("POST /") || generik;
  if (dariJob && kode && /^(SOURCE_|HTTP_)/.test(kode)) return null;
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
    pesan: pesanGalat(kodeTampil),
  };
}

function rapikan(items: GalatItem[]): GalatItem[] {
  const sorted = items.slice().sort((a, b) => (a.waktu < b.waktu ? 1 : a.waktu > b.waktu ? -1 : 0));
  const kept: GalatItem[] = [];
  for (const item of sorted) {
    const dup = kept.find((prev) => {
      const sama = prev.kode === item.kode && ((prev.koneksiId && prev.koneksiId === item.koneksiId) || prev.koneksi === item.koneksi);
      if (!sama) return false;
      return Math.abs(new Date(prev.waktu).getTime() - new Date(item.waktu).getTime()) < 10 * 60_000;
    });
    if (!dup) {
      kept.push({ ...item });
      continue;
    }
    const generik = (value: string) => value.endsWith(" /cek") || value.endsWith(" /tarik");
    if (generik(dup.endpoint) && !generik(item.endpoint)) {
      dup.endpoint = item.endpoint;
      dup.statusHttp = item.statusHttp ?? dup.statusHttp;
    }
  }
  return kept;
}

async function dibacaPada(): Promise<Date | null> {
  const rows = await q<{ nilai: string }>(`select nilai from pengaturan where kunci = 'galat_dilihat_pada'`);
  if (!rows[0]) return null;
  const date = new Date(rows[0].nilai);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function daftarGalat(
  user: SessionUser,
  filter: { koneksi?: string; kode?: string; dari?: string; sampai?: string; ringkas?: boolean },
) {
  const owner = visibleOwner(user);
  const rows = await q<Mentah>(SUMBER, [owner]);
  const daftar = rapikan(rows.map(susunItem).filter((row): row is GalatItem => row != null));
  const sekarang = Date.now();
  const batas24 = sekarang - 24 * 60 * 60 * 1000;
  const total24 = daftar.filter((item) => new Date(item.waktu).getTime() >= batas24).length;
  const dilihat = await dibacaPada();
  const sejak = dilihat ? dilihat.getTime() : batas24;
  const belumDilihat = daftar.filter((item) => new Date(item.waktu).getTime() > sejak).length;
  if (filter.ringkas) return { total24, belumDilihat, items: [] as GalatItem[], total: 0, dipotong: false, koneksiPilihan: [], kodePilihan: [] };
  const kodeFilter = filter.kode ? kodeAman(filter.kode) : null;
  if (filter.kode && !kodeFilter) throw new AppError(400, "VALIDATION_ERROR", "Kode tidak valid", { kode: "Kode eror" });
  const dari = filter.dari ? hari(filter.dari, "dari").getTime() : null;
  const sampai = filter.sampai ? hari(filter.sampai, "sampai").getTime() + 86_400_000 : null;
  const koneksi = filter.koneksi?.trim().toLowerCase() ?? "";
  const cocok = daftar.filter((item) => {
    if (koneksi && item.koneksiId !== filter.koneksi && item.koneksi.toLowerCase() !== koneksi) return false;
    if (kodeFilter && item.kode !== kodeFilter) return false;
    const waktu = new Date(item.waktu).getTime();
    if (dari != null && waktu < dari) return false;
    if (sampai != null && waktu >= sampai) return false;
    return true;
  });
  const koneksiPilihan = [...new Map(daftar.map((item) => [item.koneksiId ?? item.koneksi, { id: item.koneksiId ?? item.koneksi, nama: item.koneksi }])).values()];
  const kodePilihan = [...new Set(daftar.map((item) => item.kode))].sort();
  return {
    items: cocok.slice(0, 200),
    total: cocok.length,
    total24,
    belumDilihat,
    dipotong: cocok.length > 200,
    koneksiPilihan,
    kodePilihan,
  };
}

export async function catatGalat(input: {
  sumber: "koneksi" | "shopee";
  refId: string | null;
  asal: string;
  endpoint: string;
  httpStatus: number | null;
  kode: string | null;
}): Promise<void> {
  try {
    await sisipGalat(q as Sql, input);
  } catch {
    /* galat tidak boleh menggagalkan cek, tarik, atau panggil */
  }
}

export async function tandaiGalatSampai(sampai?: string | null): Promise<{ ok: true; n: number }> {
  let batas: string | null = null;
  if (sampai) {
    const date = new Date(sampai);
    if (Number.isNaN(date.getTime())) {
      throw new AppError(400, "VALIDATION_ERROR", "Waktu tidak valid", { sampai: "ISO" });
    }
    batas = date.toISOString();
  }
  const rows = await q<{ id: string }>(
    `update galat_api set dilihat_pada = now()
     where dilihat_pada is null and ($1::timestamptz is null or waktu <= $1)
     returning id`,
    [batas],
  );
  await q(
    `insert into pengaturan (kunci, nilai) values ('galat_dilihat_pada', $1)
     on conflict (kunci) do update set nilai = excluded.nilai`,
    [new Date().toISOString()],
  );
  return { ok: true, n: rows.length };
}

function saatFilter(value: string | undefined, field: string, akhir: boolean): Date | null {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00+07:00`);
    if (akhir) date.setTime(date.getTime() + 86_400_000);
    return date;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, "VALIDATION_ERROR", "Waktu tidak valid", { [field]: "ISO" });
  }
  return date;
}

export async function bacaGalat(
  _user: SessionUser,
  filter: { ref?: string; koneksi?: string; kode?: string; dari?: string; sampai?: string; belumDilihat?: boolean; cursor?: string },
) {
  await q(`delete from galat_api where waktu < now() - interval '90 days'`);
  const kodeFilter = filter.kode ? kodeAman(filter.kode) : null;
  if (filter.kode && !kodeFilter) throw new AppError(400, "VALIDATION_ERROR", "Kode tidak valid", { kode: "Kode eror" });
  const dari = saatFilter(filter.dari, "dari", false);
  const sampai = saatFilter(filter.sampai, "sampai", /^\d{4}-\d{2}-\d{2}$/.test(filter.sampai ?? ""));
  const ref = (filter.ref || filter.koneksi || "").trim();
  const offset = Math.max(Number(filter.cursor ?? 0) || 0, 0);
  const params: unknown[] = [ref || null, kodeFilter, dari, sampai, Boolean(filter.belumDilihat), offset];
  const where = `
    where ($1::text is null or g.ref_id::text = $1 or lower(coalesce(k.nama, a.label, '')) = lower($1))
      and ($2::text is null or g.kode = $2)
      and ($3::timestamptz is null or g.waktu >= $3)
      and ($4::timestamptz is null or g.waktu < $4)
      and ($5::boolean is false or g.dilihat_pada is null)`;
  const dariTabel = `
    from galat_api g
    left join koneksi_api k on g.sumber = 'koneksi' and k.id = g.ref_id
    left join folder_koneksi fk on fk.id = k.folder_id
    left join affiliate_accounts a on g.sumber = 'shopee' and a.id = g.ref_id
    left join folder_koneksi fa on fa.id = a.folder_id
    ${where}`;
  const rows = await q<{
    id: string;
    waktu: Date;
    sumber: string;
    ref_id: string | null;
    aksi: string;
    endpoint: string | null;
    http_status: number | null;
    kode: string | null;
    pesan: string | null;
    dilihat_pada: Date | null;
    nama: string | null;
    folder: string | null;
  }>(
    `select g.id::text as id, g.waktu, g.sumber, g.ref_id::text as ref_id, g.aksi, g.endpoint, g.http_status, g.kode, g.pesan, g.dilihat_pada,
            coalesce(k.nama, a.label, '—') as nama,
            coalesce(fk.nama, fa.nama,
              case when a.id is not null and exists (select 1 from folder_koneksi where lower(nama) = 'affiliate') then 'Affiliate'
                   else 'Tanpa folder' end) as folder
     ${dariTabel}
     order by g.waktu desc, g.id desc
     offset $6 limit 51`,
    params,
  );
  const hitung = await q<{ jam: number; belum: number }>(
    `select count(*) filter (where g.waktu > now() - interval '24 hours'
              and coalesce(g.kode, '') <> 'SOURCE_UNAVAILABLE'
              and coalesce(g.kode, '') not like 'SOURCE_HTTP_5%')::int as jam,
            count(*) filter (where g.dilihat_pada is null
              and coalesce(g.kode, '') <> 'SOURCE_UNAVAILABLE'
              and coalesce(g.kode, '') not like 'SOURCE_HTTP_5%')::int as belum
     ${dariTabel}`,
    params.slice(0, 5),
  );
  const page = rows.slice(0, 50);
  const aktif = await q<{ sumber: string; id: string; nama: string; folder: string | null; kode: string | null }>(
    `select 'koneksi' as sumber, k.id::text as id, k.nama, f.nama as folder, coalesce(k.error_terakhir, k.status) as kode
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
     where a.deleted_at is null and a.token_status = 'kedaluwarsa'`,
  );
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
      dilihat: Boolean(row.dilihat_pada),
    })),
    nextCursor: rows.length > 50 ? String(offset + 50) : null,
    jumlah24Jam: hitung[0]?.jam ?? 0,
    jumlahBelumDilihat: hitung[0]?.belum ?? 0,
    masalahAktif: aktif.map((row) => ({
      sumber: row.sumber,
      refId: row.id,
      namaKoneksi: row.nama,
      folder: row.folder ?? "Tanpa folder",
      kode: kodeAman(row.kode) ?? row.kode ?? "ERROR",
    })),
  };
}

export async function tandaiGalatDilihat() {
  const hasil = await tandaiGalatSampai(null);
  return { ok: true as const, n: hasil.n };
}
