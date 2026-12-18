import { q } from "./db.server";
import { tabelCsv } from "./shopee-pull.ts";

export async function simpanBerkas(accountId: string, hari: string, jenis: "pesanan" | "klik", bagian: number, csv: string): Promise<void> {
  const teks = csv.replace(/^\uFEFF/, "").trim();
  await q(
    `insert into tarik_berkas (account_id, tanggal, jenis, bagian, isi)
     values ($1::uuid, $2::date, $3, $4, $5)
     on conflict (account_id, tanggal, jenis, bagian)
     do update set isi = excluded.isi, disimpan_at = now()`,
    [accountId, hari, jenis, bagian, teks],
    8_000,
  );
}

export async function hapusBerkas(accountId: string, dari: string, sampai: string): Promise<void> {
  await q(
    `delete from tarik_berkas where account_id = $1::uuid and tanggal between $2::date and $3::date`,
    [accountId, dari, sampai],
    4_000,
  );
}

export function pecahBerkas(csv: string): string[][] {
  return tabelCsv(csv);
}

export function hitungIsi(jenis: "pesanan" | "klik", csv: string, kumpulan?: Set<string>): number {
  const tabel = pecahBerkas(csv);
  if (tabel.length <= 1) return 0;
  const kepala = (tabel[0] ?? []).map((sel) => sel.toLowerCase());
  if (jenis === "klik") return tabel.length - 1;
  const idx = kepala.findIndex((sel) => /order/.test(sel) && /id|sn|no/.test(sel));
  const kolom = idx >= 0 ? idx : 0;
  const unik = kumpulan ?? new Set<string>();
  const awal = unik.size;
  for (const row of tabel.slice(1)) {
    const id = row[kolom]?.trim();
    if (id) unik.add(id);
  }
  return unik.size - awal;
}

export async function bacaBerkas(akun: string[], dari: string, sampai: string, jenis: "pesanan" | "klik"): Promise<Array<{ accountId: string; label: string; tanggal: string; isi: string }>> {
  return q(
    `select b.account_id::text as "accountId", a.label, b.tanggal::text as tanggal, b.isi
     from tarik_berkas b
     join affiliate_accounts a on a.id = b.account_id
     where b.jenis = $1
       and b.tanggal between $2::date and $3::date
       and ($4::uuid[] is null or b.account_id = any($4::uuid[]))
     order by a.label, b.tanggal, b.bagian`,
    [jenis, dari, sampai, akun.length ? akun : null],
    20_000,
  );
}

export async function hitungBerkasAkun(akun: string[], dari: string, sampai: string, jenis: "pesanan" | "klik"): Promise<Array<{ id: string; label: string; jumlah: number }>> {
  const rows = await bacaBerkas(akun, dari, sampai, jenis);
  const peta = new Map<string, { label: string; unik: Set<string>; n: number }>();
  for (const row of rows) {
    const ada = peta.get(row.accountId) ?? { label: row.label, unik: new Set<string>(), n: 0 };
    if (jenis === "pesanan") ada.n += hitungIsi(jenis, row.isi, ada.unik);
    else ada.n += hitungIsi(jenis, row.isi);
    peta.set(row.accountId, ada);
  }
  return [...peta.entries()].map(([id, item]) => ({ id, label: item.label, jumlah: item.n }));
}

export async function hitungCekAkun(akun: string[], dari: string, sampai: string): Promise<Array<{ id: string; label: string; pesanan: number; klik: number; komisi: number; tag: Array<{ nama: string; pesanan: number; klik: number; komisi: number }> }>> {
  const { ringkasPesananCek, ringkasKlikCek } = await import("./shopee-pull");
  const [pesanan, klik] = await Promise.all([
    bacaBerkas(akun, dari, sampai, "pesanan"),
    bacaBerkas(akun, dari, sampai, "klik"),
  ]);
  const peta = new Map<string, { label: string; pesanan: number; klik: number; komisi: number; tag: Map<string, { pesanan: number; klik: number; komisi: number }> }>();
  const pastikan = (id: string, label: string) => {
    const ada = peta.get(id) ?? { label, pesanan: 0, klik: 0, komisi: 0, tag: new Map() };
    peta.set(id, ada);
    return ada;
  };
  const slot = (ada: { tag: Map<string, { pesanan: number; klik: number; komisi: number }> }, nama: string) => {
    const adaTag = ada.tag.get(nama) ?? { pesanan: 0, klik: 0, komisi: 0 };
    ada.tag.set(nama, adaTag);
    return adaTag;
  };
  for (const row of pesanan) {
    const ada = pastikan(row.accountId, row.label);
    const ringkas = ringkasPesananCek(row.isi);
    if (!ringkas) {
      ada.pesanan += hitungIsi("pesanan", row.isi);
      continue;
    }
    ada.pesanan += ringkas.pesanan;
    ada.komisi += ringkas.komisi;
    for (const [nama, angka] of ringkas.tag) {
      const bagian = slot(ada, nama);
      bagian.pesanan += angka.pesanan;
      bagian.komisi += angka.komisi;
    }
  }
  for (const row of klik) {
    const ada = pastikan(row.accountId, row.label);
    const ringkas = ringkasKlikCek(row.isi);
    if (!ringkas.klik) {
      ada.klik += hitungIsi("klik", row.isi);
      continue;
    }
    ada.klik += ringkas.klik;
    for (const [nama, jumlah] of ringkas.tag) slot(ada, nama).klik += jumlah;
  }
  return [...peta.entries()].map(([id, item]) => ({
    id,
    label: item.label,
    pesanan: item.pesanan,
    klik: item.klik,
    komisi: item.komisi,
    tag: [...item.tag.entries()]
      .map(([nama, angka]) => ({ nama, ...angka }))
      .sort((a, b) => a.nama.localeCompare(b.nama, "id")),
  }));
}
