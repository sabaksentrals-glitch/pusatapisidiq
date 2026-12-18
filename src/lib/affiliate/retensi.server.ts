import { q } from "./db.server";
import { AppError } from "./config.server";

/** Simpan 14 hari terakhir (hari ini + 13 hari ke belakang, WIB). */
const HARI = 14;

const BATAS = `((now() at time zone 'Asia/Jakarta')::date - ${HARI - 1})`;

const HAPUS = [
  `delete from affiliate_conversions where tanggal < ${BATAS}`,
  `delete from affiliate_daily_summary where tanggal < ${BATAS}`,
  `delete from ads_daily_stats where tanggal < ${BATAS}`,
  `delete from affiliate_daily_stats where tanggal < ${BATAS}`,
  `delete from tarik_baris_klik where tanggal < ${BATAS}`,
  `delete from tarik_berkas where tanggal < ${BATAS}`,
  `delete from shopee_tampil where tanggal < ${BATAS}`,
  `delete from tarik_baris_pesanan where tanggal < ${BATAS}`,
  `delete from tarik_baris_galaksion where tanggal < ${BATAS}`,
  `delete from ads_balance_snapshots s
   where s.ditarik_at < now() - interval '${HARI} days'
     and s.id is distinct from (
       select id from ads_balance_snapshots
       where koneksi_id = s.koneksi_id
       order by ditarik_at desc nulls last
       limit 1
     )`,
  `delete from pull_jobs
   where status in ('selesai','sebagian','gagal')
     and coalesce(finished_at, started_at) < now() - interval '${HARI} days'`,
  `delete from pull_jobs_iklan
   where status in ('selesai','sebagian','gagal')
     and coalesce(finished_at, started_at) < now() - interval '${HARI} days'`,
  `delete from log_panggilan_api where waktu < now() - interval '${HARI} days'`,
  `delete from mcp_audit where at < now() - interval '${HARI} days'`,
  `delete from unduh_tautan where hangus_at < now()`,
];

export async function bersihkanDataLama(): Promise<{ dilewati: boolean }> {
  const mark = await q<{ nilai: string }>(`select nilai from pengaturan where kunci = 'bersih_14_pada'`);
  const pada = mark[0]?.nilai ? Date.parse(mark[0].nilai) : 0;
  if (pada && Date.now() - pada < 60 * 60_000) return { dilewati: true };
  await q(
    `insert into pengaturan (kunci, nilai) values ('bersih_14_pada', $1)
     on conflict (kunci) do update set nilai = excluded.nilai`,
    [new Date().toISOString()],
  );
  for (const sql of HAPUS) {
    try {
      await q(sql);
    } catch (err) {
      console.error(`bersih 14: ${err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "gagal"}`);
    }
  }
  return { dilewati: false };
}

const HARI_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function hapusTanggalStatistik(dari: string, sampai: string, bagian: string): Promise<{ bagian: string }> {
  if (!HARI_RE.test(dari) || !HARI_RE.test(sampai) || dari > sampai) {
    throw new AppError(400, "VALIDATION_ERROR", "Tanggal tidak valid");
  }
  const sasaran = bagian === "shopee" || bagian === "pengiklan" || bagian === "affiliate" ? bagian : "semua";
  const sql: string[] = [];
  if (sasaran === "semua" || sasaran === "shopee") {
    sql.push(
      `delete from affiliate_daily_summary where tanggal between $1::date and $2::date`,
      `delete from affiliate_conversions where tanggal between $1::date and $2::date`,
      `delete from tarik_baris_pesanan where tanggal between $1::date and $2::date`,
      `delete from tarik_baris_klik where tanggal between $1::date and $2::date`,
      `delete from shopee_tampil where tanggal between $1::date and $2::date`,
    );
  }
  if (sasaran === "semua" || sasaran === "pengiklan") {
    sql.push(
      `delete from ads_daily_stats where tanggal between $1::date and $2::date`,
      `delete from tarik_baris_galaksion where tanggal between $1::date and $2::date`,
    );
  }
  if (sasaran === "semua" || sasaran === "affiliate") {
    sql.push(`delete from affiliate_daily_stats where tanggal between $1::date and $2::date`);
  }
  for (const text of sql) await q(text, [dari, sampai], 20_000);
  return { bagian: sasaran };
}
