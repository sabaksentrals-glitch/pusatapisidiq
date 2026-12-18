import { q } from "@/lib/affiliate/db.server";
import { pilihJatuhTempo } from "./durasi.ts";
import { bacaPengaturanCek } from "./riwayat.server.ts";

function jeda(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type Antrian = {
  jenis: "koneksi" | "shopee";
  id: string;
  nama: string;
  dicekPada: Date | null;
  intervalMenit: number | null;
};

export async function jalankanCekOtomatis(opts: { paksa: boolean; cepat?: boolean }): Promise<{
  dilewati: boolean;
  dicek: number;
  hasil: Array<{ jenis: "koneksi" | "shopee"; id: string; nama: string; status: string; asal: "otomatis"; kode: string | null }>;
}> {
  const atur = await bacaPengaturanCek();
  if (!opts.paksa && !atur.aktif) return { dilewati: true, dicek: 0, hasil: [] };
  const koneksi = await q<{ id: string; nama: string; dicek_pada: Date | null; interval_cek_menit: number | null; jenis: string; path_cek: string | null }>(
    `select id, nama, dicek_pada, interval_cek_menit, jenis, path_cek from koneksi_api order by nama`,
  );
  const akun = await q<{ id: string; label: string; token_checked_at: Date | null; interval_cek_menit: number | null }>(
    `select id, label, token_checked_at, interval_cek_menit
     from affiliate_accounts where deleted_at is null order by label`,
  );
  const antrian: Antrian[] = [
    ...akun.map((row) => ({
      jenis: "shopee" as const,
      id: row.id,
      nama: row.label,
      dicekPada: row.token_checked_at ? new Date(row.token_checked_at) : null,
      intervalMenit: row.interval_cek_menit,
    })),
    ...koneksi
      .filter((row) => row.jenis === "clickadu" || Boolean(row.path_cek))
      .map((row) => ({
        jenis: "koneksi" as const,
        id: row.id,
        nama: row.nama,
        dicekPada: row.dicek_pada ? new Date(row.dicek_pada) : null,
        intervalMenit: row.interval_cek_menit,
      })),
  ];
  const due = pilihJatuhTempo(antrian, atur.menit, opts.paksa);
  const hasil: Array<{ jenis: "koneksi" | "shopee"; id: string; nama: string; status: string; asal: "otomatis"; kode: string | null }> = [];
  const cekSatu = async (row: Antrian) => {
    try {
      if (row.jenis === "koneksi") {
        const { checkKoneksiAuto } = await import("@/lib/koneksi/service.server");
        const checked = await checkKoneksiAuto(row.id);
        return { jenis: row.jenis, id: row.id, nama: row.nama, status: checked.status, asal: "otomatis" as const, kode: checked.kode };
      }
      const { checkTokenAuto } = await import("@/lib/affiliate/service.server");
      const checked = await checkTokenAuto(row.id);
      return { jenis: row.jenis, id: row.id, nama: row.nama, status: checked.status, asal: "otomatis" as const, kode: checked.kode };
    } catch (err) {
      const kode = err && typeof err === "object" && "code" in err ? String((err as { code?: string }).code ?? "ERROR") : "ERROR";
      return { jenis: row.jenis, id: row.id, nama: row.nama, status: "error", asal: "otomatis" as const, kode };
    }
  };
  if (opts.cepat) {
    const lebar = 6;
    for (let i = 0; i < due.length; i += lebar) {
      hasil.push(...await Promise.all(due.slice(i, i + lebar).map((row) => cekSatu(row))));
    }
  } else {
    for (const [index, row] of due.entries()) {
      if (index > 0) await jeda(2_000);
      hasil.push(await cekSatu(row));
    }
  }
  try {
    const { sinkronModalJikaJatuh } = await import("@/lib/koneksi/ads.server");
    await sinkronModalJikaJatuh();
  } catch (err) {
    console.error(`sinkron modal: ${err instanceof Error ? err.message : "gagal"}`);
  }
  return { dilewati: false, dicek: hasil.length, hasil };
}
