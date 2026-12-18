import { q } from "@/lib/affiliate/db.server";
import { AppError } from "@/lib/affiliate/config.server";
import { menitValid, ringkasHarian, type Titik } from "./durasi.ts";

export type JenisStatus = "koneksi" | "shopee";
export type NilaiStatus = "valid" | "error" | "kedaluwarsa";
export type AsalStatus = "manual" | "otomatis" | "tarik";

function kodeAman(kode: string | null): string | null {
  if (!kode) return null;
  const text = kode.replace(/[\r\n]/g, " ").trim().slice(0, 80);
  if (!text) return null;
  if (/cookie|spc_ec|csrftoken|authorization|bearer /i.test(text)) return "REDACTED";
  return text;
}

export async function tulisRiwayat(input: {
  jenis: JenisStatus;
  refId: string;
  status: NilaiStatus;
  kode: string | null;
  asal: AsalStatus;
}): Promise<void> {
  await q(
    `insert into riwayat_status (jenis, ref_id, status, kode_error, dicek_at, asal)
     values ($1, $2, $3, $4, now(), $5)`,
    [input.jenis, input.refId, input.status, kodeAman(input.kode), input.asal],
  );
  await q(`delete from riwayat_status where dicek_at < now() - interval '90 days'`);
}

export async function sentuhAktif(jenis: JenisStatus, refId: string): Promise<void> {
  if (jenis === "koneksi") {
    await q(
      `update koneksi_api set
         aktif_sejak = case when status = 'valid' then coalesce(aktif_sejak, coalesce(dicek_pada, now())) else null end,
         pertama_valid_at = case when status = 'valid' then coalesce(pertama_valid_at, coalesce(dicek_pada, now())) else pertama_valid_at end
       where id = $1`,
      [refId],
    );
    return;
  }
  await q(
    `update affiliate_accounts set
       aktif_sejak = case when token_status = 'valid' then coalesce(aktif_sejak, coalesce(token_checked_at, now())) else null end,
       pertama_valid_at = case when token_status = 'valid' then coalesce(pertama_valid_at, coalesce(token_checked_at, now())) else pertama_valid_at end
     where id = $1 and deleted_at is null`,
    [refId],
  );
}

export async function terapkanStatus(input: {
  jenis: JenisStatus;
  refId: string;
  status: NilaiStatus;
  kode: string | null;
  asal: AsalStatus;
  ubahStatus?: boolean;
}): Promise<void> {
  const kode = input.status === "valid" ? null : kodeAman(input.kode);
  if (input.ubahStatus !== false) {
    if (input.jenis === "koneksi") {
      await q(
        `update koneksi_api set
           status = $2,
           dicek_pada = now(),
           error_terakhir = $3,
           aktif_sejak = case when $2 = 'valid' then coalesce(aktif_sejak, now()) else null end,
           pertama_valid_at = case when $2 = 'valid' then coalesce(pertama_valid_at, now()) else pertama_valid_at end
         where id = $1`,
        [input.refId, input.status, kode],
      );
    } else {
      await q(
        `update affiliate_accounts set
           token_status = $2,
           token_checked_at = now(),
           last_error_code = $3,
           updated_at = now(),
           aktif_sejak = case when $2 = 'valid' then coalesce(aktif_sejak, now()) else null end,
           pertama_valid_at = case when $2 = 'valid' then coalesce(pertama_valid_at, now()) else pertama_valid_at end
         where id = $1 and deleted_at is null`,
        [input.refId, input.status, kode],
      );
    }
  } else {
    await sentuhAktif(input.jenis, input.refId);
  }
  await tulisRiwayat({ ...input, kode });
  if (input.status === "error" || input.status === "kedaluwarsa") {
    try {
      const { catatGalat } = await import("@/lib/koneksi/galat.server");
      await catatGalat({
        sumber: input.jenis === "shopee" ? "shopee" : "koneksi",
        refId: input.refId,
        asal: input.asal,
        endpoint: input.asal === "tarik" ? "/tarik" : "/cek",
        httpStatus: null,
        kode,
      });
    } catch {
      /* status tetap tercatat meski tabel galat gagal */
    }
  }
}

export async function muatRingkas(
  refIds: string[],
  now = new Date(),
  timeoutMs?: number,
): Promise<Map<string, { titik14: Titik[]; uptime30: number | null }>> {
  const out = new Map<string, { titik14: Titik[]; uptime30: number | null }>();
  if (!refIds.length) return out;
  // Satu agregat untuk semua kartu. Jangan tarik tiap baris riwayat (itu yang membuat daftar ~7 detik).
  const rows = await q<{ ref_id: string; hari: string; total: number; valid: number }>(
    `select ref_id::text as ref_id,
            to_char((dicek_at at time zone 'Asia/Jakarta')::date, 'YYYY-MM-DD') as hari,
            count(*)::int as total,
            count(*) filter (where status = 'valid')::int as valid
     from riwayat_status
     where ref_id = any($1::uuid[])
       and dicek_at >= now() - interval '30 days'
       and dicek_at <= now() + interval '2 seconds'
     group by ref_id, 2`,
    [refIds],
    timeoutMs,
  );
  const grouped = new Map<string, Array<{ hari: string; total: number; valid: number }>>();
  for (const row of rows) {
    const bag = grouped.get(row.ref_id) ?? [];
    bag.push({ hari: row.hari, total: Number(row.total) || 0, valid: Number(row.valid) || 0 });
    grouped.set(row.ref_id, bag);
  }
  for (const id of refIds) out.set(id, ringkasHarian(grouped.get(id) ?? [], now));
  return out;
}

export async function bacaPengaturanCek(): Promise<{ aktif: boolean; menit: number }> {
  const rows = await q<{ kunci: string; nilai: string }>(
    `select kunci, nilai from pengaturan where kunci in ('cek_otomatis_aktif', 'cek_otomatis_menit')`,
  );
  let aktif = false;
  let menit = 60;
  for (const row of rows) {
    if (row.kunci === "cek_otomatis_aktif") aktif = row.nilai === "1" || row.nilai === "true";
    if (row.kunci === "cek_otomatis_menit") {
      const n = Number(row.nilai);
      if (menitValid(n)) menit = n;
    }
  }
  return { aktif, menit };
}

export async function simpanPengaturanCek(aktif: boolean, menit: number): Promise<{ aktif: boolean; menit: number }> {
  if (!menitValid(menit)) {
    throw new AppError(400, "VALIDATION_ERROR", "Interval tidak valid", {
      menit: "15, 30, 60, 120, 360, 720, atau 1440",
    });
  }
  await q(
    `insert into pengaturan (kunci, nilai) values ('cek_otomatis_aktif', $1), ('cek_otomatis_menit', $2)
     on conflict (kunci) do update set nilai = excluded.nilai`,
    [aktif ? "1" : "0", String(menit)],
  );
  return { aktif, menit };
}

export async function daftarRiwayat(filter: { ref?: string; dari?: string; sampai?: string }) {
  const params: unknown[] = [];
  let where = "where r.dicek_at > now() - interval '90 days'";
  if (filter.ref) {
    params.push(filter.ref);
    where += ` and r.ref_id::text = $${params.length}`;
  }
  if (filter.dari) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(filter.dari)) throw new AppError(400, "VALIDATION_ERROR", "Tanggal tidak valid", { dari: "YYYY-MM-DD" });
    params.push(filter.dari);
    where += ` and r.dicek_at >= $${params.length}::date`;
  }
  if (filter.sampai) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(filter.sampai)) throw new AppError(400, "VALIDATION_ERROR", "Tanggal tidak valid", { sampai: "YYYY-MM-DD" });
    params.push(filter.sampai);
    where += ` and r.dicek_at < ($${params.length}::date + interval '1 day')`;
  }
  params.push(200);
  const rows = await q<{
    id: string;
    jenis: string;
    ref_id: string;
    status: string;
    kode_error: string | null;
    dicek_at: Date;
    asal: string;
    nama: string | null;
  }>(
    `select r.id, r.jenis, r.ref_id::text as ref_id, r.status, r.kode_error, r.dicek_at, r.asal,
            coalesce(k.nama, a.label) as nama
     from riwayat_status r
     left join koneksi_api k on r.jenis = 'koneksi' and k.id = r.ref_id
     left join affiliate_accounts a on r.jenis = 'shopee' and a.id = r.ref_id
     ${where}
     order by r.dicek_at desc
     limit $${params.length}`,
    params,
  );
  return {
    items: rows.map((row) => ({
      id: row.id,
      jenis: row.jenis,
      refId: row.ref_id,
      nama: row.nama,
      status: row.status,
      kodeError: row.kode_error,
      dicekAt: new Date(row.dicek_at).toISOString(),
      asal: row.asal,
    })),
  };
}
