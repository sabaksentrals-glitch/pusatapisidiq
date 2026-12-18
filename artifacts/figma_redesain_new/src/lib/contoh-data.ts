/** Penyimpanan memori untuk data CONTOH. Bukan data asli. Tidak menyimpan rahasia. */

export const LABEL_CONTOH = "contoh";
const HINT = "••••contoh";

export type Titik = "hijau" | "merah" | "abu";

export type AkunContoh = {
  id: string;
  label: string;
  tokenHint: string | null;
  tokenStatus: string;
  tokenCheckedAt: string | null;
  lastPullAt: string | null;
  lastErrorCode: string | null;
  barisStatus?: string;
  titik14?: Titik[];
  uptime30?: number | null;
  intervalCekMenit?: number | null;
  folderId?: string | null;
  urutan?: number;
  tarikStatus?: string | null;
  tarikHalaman?: number | null;
  tarikPesanan?: number | null;
  tarikPada?: string | null;
};

export type FolderContoh = { id: string; nama: string; urutan: number; jumlahKoneksi: number };

export type KoneksiContoh = {
  id: string;
  nama: string;
  jenis: string;
  folderId: string | null;
  namaFolder: string | null;
  host: string;
  status: string;
  kunciHint: string;
  dicekPada: string | null;
  bolehTulis: boolean;
  caraKunci?: string;
  errorTerakhir: string | null;
  aktifSejak?: string | null;
  aktifHari?: number | null;
  uptime30?: number | null;
  titik14?: Titik[];
  barisStatus?: string;
  intervalCekMenit?: number | null;
  urutan?: number;
};

export type TemplateContoh = {
  jenis: string;
  label: string;
  aktif: boolean;
  catatan: string;
  terkunci: {
    baseUrl: string;
    caraKunci: string;
    namaParam: string;
    pathDiizinkan: string[];
    pathCek: string | null;
    loginPath?: string;
  } | null;
};

export type GalatContoh = {
  id: string;
  refId: string | null;
  waktu: string;
  namaKoneksi: string;
  koneksi: string;
  folder: string;
  aksi: string;
  endpoint: string;
  httpStatus: number | null;
  kode: string;
  pesan: string;
};

export type LogContoh = {
  waktu: string;
  koneksi: { nama: string };
  hostPath: string;
  statusHttp: number | null;
  durasiMs: number | null;
  kodeError: string | null;
};

function jamLalu(jam: number): string {
  return new Date(Date.now() - jam * 60 * 60 * 1000).toISOString();
}

function hariLalu(hari: number): string {
  const d = new Date();
  d.setDate(d.getDate() - hari);
  return d.toISOString();
}

function hariWib(offset = 1): string {
  const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  wib.setUTCDate(wib.getUTCDate() - offset);
  return wib.toISOString().slice(0, 10);
}

const titikOk: Titik[] = ["hijau", "hijau", "hijau", "hijau", "hijau", "hijau", "hijau", "hijau", "hijau", "hijau", "hijau", "hijau", "hijau", "hijau"];
const titikCampur: Titik[] = ["hijau", "hijau", "hijau", "merah", "hijau", "hijau", "hijau", "hijau", "hijau", "abu", "hijau", "hijau", "hijau", "hijau"];

export const FOLDER_AFF = "folder-affiliate";
export const FOLDER_IKLAN = "folder-pengiklan";

const foldersAwal: FolderContoh[] = [
  { id: FOLDER_AFF, nama: "Affiliate", urutan: 0, jumlahKoneksi: 0 },
  { id: FOLDER_IKLAN, nama: "Pengiklan", urutan: 1, jumlahKoneksi: 5 },
];

const akunAwal: AkunContoh[] = [
  { id: "akun-ipal", label: "Ipal", tokenHint: HINT, tokenStatus: "valid", tokenCheckedAt: jamLalu(2), lastPullAt: jamLalu(8), lastErrorCode: null, barisStatus: "ok", titik14: titikOk, uptime30: 99, intervalCekMenit: null, folderId: FOLDER_AFF, urutan: 0, tarikStatus: "selesai", tarikHalaman: 2, tarikPesanan: 12, tarikPada: jamLalu(8) },
  { id: "akun-rizkia", label: "Rizkia", tokenHint: HINT, tokenStatus: "valid", tokenCheckedAt: jamLalu(3), lastPullAt: jamLalu(8), lastErrorCode: null, barisStatus: "ok", titik14: titikOk, uptime30: 98, intervalCekMenit: null, folderId: FOLDER_AFF, urutan: 1, tarikStatus: "selesai", tarikHalaman: 1, tarikPesanan: 8, tarikPada: jamLalu(8) },
  { id: "akun-ria", label: "Ria", tokenHint: HINT, tokenStatus: "valid", tokenCheckedAt: jamLalu(4), lastPullAt: jamLalu(9), lastErrorCode: null, barisStatus: "ok", titik14: titikCampur, uptime30: 96, intervalCekMenit: 60, folderId: FOLDER_AFF, urutan: 2, tarikStatus: "selesai", tarikHalaman: 2, tarikPesanan: 15, tarikPada: jamLalu(9) },
  { id: "akun-fixdrive", label: "Fixdrive", tokenHint: HINT, tokenStatus: "valid", tokenCheckedAt: jamLalu(5), lastPullAt: jamLalu(10), lastErrorCode: null, barisStatus: "ok", titik14: titikOk, uptime30: 97, intervalCekMenit: null, folderId: FOLDER_AFF, urutan: 3, tarikStatus: "selesai", tarikHalaman: 1, tarikPesanan: 6, tarikPada: jamLalu(10) },
];

function buatKoneksi(
  id: string,
  nama: string,
  jenis: string,
  urutan: number,
  status: "valid" | "error" = "valid",
): KoneksiContoh {
  const error = status === "error";
  return {
    id,
    nama,
    jenis,
    folderId: FOLDER_IKLAN,
    namaFolder: "Pengiklan",
    host: `contoh-${jenis}.example`,
    status: error ? "error" : "valid",
    kunciHint: HINT,
    dicekPada: jamLalu(error ? 1 : 3),
    bolehTulis: true,
    caraKunci: "bearer",
    errorTerakhir: error ? "CONTOH_TIMEOUT" : null,
    aktifSejak: error ? null : hariLalu(14),
    aktifHari: error ? null : 14,
    uptime30: error ? 72 : 99,
    titik14: error ? titikCampur : titikOk,
    barisStatus: error ? "galat" : "ok",
    intervalCekMenit: null,
    urutan,
  };
}

const koneksiAwal: KoneksiContoh[] = [
  buatKoneksi("kn-clickadu", "Clickadu (contoh)", "clickadu", 0),
  buatKoneksi("kn-propeller", "Propeller (contoh)", "propellerads", 1),
  buatKoneksi("kn-adsterra", "Adsterra (contoh)", "adsterra", 2),
  buatKoneksi("kn-hilltop", "Hilltop (contoh)", "hilltopads", 3, "error"),
  buatKoneksi("kn-galaksion", "Galaksion (contoh)", "galaksion", 4),
  {
    ...buatKoneksi("kn-ecomobi", "Ecomobi (contoh)", "ecomobi", 0),
    folderId: FOLDER_AFF,
    namaFolder: "Affiliate",
    urutan: 0,
  },
];

const templatesAwal: TemplateContoh[] = [
  { jenis: "clickadu", label: "Clickadu", aktif: true, catatan: "Templat contoh.", terkunci: { baseUrl: "https://contoh-clickadu.example", caraKunci: "bearer", namaParam: "Authorization", pathDiizinkan: ["/contoh"], pathCek: "/contoh/cek", loginPath: undefined } },
  { jenis: "propellerads", label: "Propeller", aktif: true, catatan: "Templat contoh.", terkunci: { baseUrl: "https://contoh-propeller.example", caraKunci: "bearer", namaParam: "Authorization", pathDiizinkan: ["/contoh"], pathCek: "/contoh/cek" } },
  { jenis: "adsterra", label: "Adsterra", aktif: true, catatan: "Templat contoh.", terkunci: { baseUrl: "https://contoh-adsterra.example", caraKunci: "bearer", namaParam: "Authorization", pathDiizinkan: ["/contoh"], pathCek: "/contoh/cek" } },
  { jenis: "hilltopads", label: "Hilltop", aktif: true, catatan: "Templat contoh.", terkunci: { baseUrl: "https://contoh-hilltop.example", caraKunci: "bearer", namaParam: "Authorization", pathDiizinkan: ["/contoh"], pathCek: "/contoh/cek" } },
  { jenis: "galaksion", label: "Galaksion", aktif: true, catatan: "Templat contoh.", terkunci: { baseUrl: "https://contoh-galaksion.example", caraKunci: "bearer", namaParam: "Authorization", pathDiizinkan: ["/contoh"], pathCek: "/contoh/cek" } },
  { jenis: "ecomobi", label: "Ecomobi", aktif: true, catatan: "Templat contoh.", terkunci: { baseUrl: "https://contoh-ecomobi.example", caraKunci: "login", namaParam: "Authorization", pathDiizinkan: ["/contoh"], pathCek: "/contoh/cek", loginPath: "/contoh/auth" } },
  { jenis: "kustom", label: "Kustom", aktif: true, catatan: "Templat contoh tanpa kunci tetap.", terkunci: null },
];

const metrikAkun: Record<string, { pesanan: number; komisiKotorIdr: number; komisiBersihIdr: number; klik: number }> = {
  "akun-ipal": { pesanan: 12, komisiKotorIdr: 125000, komisiBersihIdr: 100000, klik: 34 },
  "akun-rizkia": { pesanan: 8, komisiKotorIdr: 87000, komisiBersihIdr: 70000, klik: 21 },
  "akun-ria": { pesanan: 15, komisiKotorIdr: 156000, komisiBersihIdr: 125000, klik: 40 },
  "akun-fixdrive": { pesanan: 6, komisiKotorIdr: 64000, komisiBersihIdr: 51000, klik: 18 },
};

export type Store = {
  akun: AkunContoh[];
  folders: FolderContoh[];
  koneksi: KoneksiContoh[];
  templates: TemplateContoh[];
  galat: GalatContoh[];
  galatDilihat: boolean;
  logs: LogContoh[];
  cekOtomatis: { aktif: boolean; menit: number };
  menitSinkron: number;
  jadwal: { aktif: boolean; jam: number; setiap: number; pengiklan: string[]; affiliate: string[]; shopee: string[]; laporan: string[] };
  session: { masuk: boolean; role: string; who: string };
  jobs: Record<string, JobContoh>;
  jobSeq: number;
  akunSeq: number;
  knSeq: number;
  folderSeq: number;
};

export type JobContoh = {
  id: string;
  jenis: "shopee" | "iklan" | "afiliasi";
  status: "antri" | "jalan" | "selesai" | "batal";
  dibuat: number;
  dari: string;
  sampai: string;
  akunIds: string[];
  laporan: Array<"pesanan" | "klik">;
  sumber?: string | string[];
  koneksiIds?: string[];
};

function galatAwal(): GalatContoh[] {
  return [
    {
      id: "galat-contoh-1",
      refId: "kn-hilltop",
      waktu: jamLalu(1),
      namaKoneksi: "Hilltop (contoh)",
      koneksi: "kn-hilltop",
      folder: "Pengiklan",
      aksi: "cek",
      endpoint: "https://contoh-hilltop.example/contoh/cek",
      httpStatus: 504,
      kode: "CONTOH_TIMEOUT",
      pesan: "Contoh: gagal menjangkau penyedia (bukan eror asli).",
    },
    {
      id: "galat-contoh-2",
      refId: "kn-clickadu",
      waktu: jamLalu(26),
      namaKoneksi: "Clickadu (contoh)",
      koneksi: "kn-clickadu",
      folder: "Pengiklan",
      aksi: "tarik",
      endpoint: "https://contoh-clickadu.example/contoh/laporan",
      httpStatus: 429,
      kode: "CONTOH_RATE_LIMIT",
      pesan: "Contoh: batas percobaan (bukan eror asli).",
    },
  ];
}

function logsAwal(): LogContoh[] {
  return [
    { waktu: jamLalu(1), koneksi: { nama: "Hilltop (contoh)" }, hostPath: "contoh-hilltop.example/contoh/cek", statusHttp: 504, durasiMs: 2100, kodeError: "CONTOH_TIMEOUT" },
    { waktu: jamLalu(3), koneksi: { nama: "Clickadu (contoh)" }, hostPath: "contoh-clickadu.example/contoh/laporan", statusHttp: 200, durasiMs: 420, kodeError: null },
    { waktu: jamLalu(8), koneksi: { nama: "Ipal" }, hostPath: "contoh-shopee.example/contoh/pesanan", statusHttp: 200, durasiMs: 880, kodeError: null },
    { waktu: jamLalu(8), koneksi: { nama: "Rizkia" }, hostPath: "contoh-shopee.example/contoh/klik", statusHttp: 200, durasiMs: 640, kodeError: null },
    { waktu: jamLalu(26), koneksi: { nama: "Clickadu (contoh)" }, hostPath: "contoh-clickadu.example/contoh/laporan", statusHttp: 429, durasiMs: 180, kodeError: "CONTOH_RATE_LIMIT" },
  ];
}

function salin<T>(v: T): T {
  return structuredClone(v);
}

const store: Store = {
  akun: salin(akunAwal),
  folders: salin(foldersAwal),
  koneksi: salin(koneksiAwal),
  templates: salin(templatesAwal),
  galat: galatAwal(),
  galatDilihat: false,
  logs: logsAwal(),
  cekOtomatis: { aktif: true, menit: 60 },
  menitSinkron: 30,
  jadwal: { aktif: true, jam: 6, setiap: 1, pengiklan: ["clickadu", "propellerads", "adsterra", "hilltopads", "galaksion"], affiliate: [], shopee: ["akun-ipal", "akun-rizkia", "akun-ria", "akun-fixdrive"], laporan: ["pesanan", "klik"] },
  session: { masuk: true, role: "owner", who: "Contoh" },
  jobs: {},
  jobSeq: 1,
  akunSeq: 1,
  knSeq: 1,
  folderSeq: 1,
};

function hitungFolder() {
  for (const folder of store.folders) {
    folder.jumlahKoneksi = store.koneksi.filter((row) => row.folderId === folder.id).length;
  }
}
hitungFolder();

export function getStore(): Store {
  return store;
}

export function hariContoh(offset = 1): string {
  return hariWib(offset);
}

export function metrikUntuk(id: string) {
  return metrikAkun[id] ?? { pesanan: 3, komisiKotorIdr: 25000, komisiBersihIdr: 20000, klik: 9 };
}

export function semuaMetrik(akunIds?: string[]) {
  const ids = akunIds && akunIds.length ? akunIds : store.akun.filter((a) => a.tokenStatus !== "dihapus").map((a) => a.id);
  return ids.map((id) => {
    const akun = store.akun.find((a) => a.id === id);
    const m = metrikUntuk(id);
    return { accountId: id, id, label: akun?.label ?? id, ...m };
  });
}

export function pesananContoh(akunId?: string) {
  const tanggal = hariContoh(1);
  const sumber = akunId ? store.akun.filter((a) => a.id === akunId) : store.akun.filter((a) => a.tokenStatus !== "dihapus");
  return sumber.flatMap((akun, i) => {
    const m = metrikUntuk(akun.id);
    return [
      {
        tanggal,
        akun: akun.label,
        label: akun.label,
        orderId: `CONTOH-${1000 + i * 2 + 1}`,
        nama: `Produk contoh ${akun.label} A`,
        namaProduk: `Produk contoh ${akun.label} A`,
        qty: 1,
        harga: Math.round(m.komisiBersihIdr / 2),
        total: Math.round(m.komisiBersihIdr / 2) + 15000,
        komisiBersih: Math.round(m.komisiBersihIdr * 0.6),
        komisiBersihIdr: Math.round(m.komisiBersihIdr * 0.6),
        status: "selesai (contoh)",
        tagLink1: "kampanye-contoh",
      },
      {
        tanggal,
        akun: akun.label,
        label: akun.label,
        orderId: `CONTOH-${1000 + i * 2 + 2}`,
        nama: `Produk contoh ${akun.label} B`,
        namaProduk: `Produk contoh ${akun.label} B`,
        qty: 2,
        harga: 18000,
        total: 36000,
        komisiBersih: Math.round(m.komisiBersihIdr * 0.4),
        komisiBersihIdr: Math.round(m.komisiBersihIdr * 0.4),
        status: "selesai (contoh)",
        tagLink1: "kampanye-contoh",
      },
    ];
  });
}

export function klikContoh(akunId?: string) {
  const tanggal = hariContoh(1);
  const sumber = akunId ? store.akun.filter((a) => a.id === akunId) : store.akun.filter((a) => a.tokenStatus !== "dihapus");
  return sumber.map((akun, i) => ({
    tanggal,
    waktu: jamLalu(10 + i),
    akun: akun.label,
    label: akun.label,
    clickId: `CLK-CONTOH-${2001 + i}`,
    tagLink1: "utm-contoh-1",
    tagLink2: "utm-contoh-2",
    tagLink3: "",
  }));
}

export function saldoContoh() {
  return store.koneksi
    .filter((k) => k.jenis !== "ecomobi")
    .map((k, i) => ({
      koneksi: k.nama,
      jenis: k.jenis,
      saldo: k.status === "error" ? null : 250000 - i * 15000,
      kodeMataUang: "IDR",
      asumsi: true,
      ditarikAt: k.status === "error" ? null : jamLalu(6),
      galat: k.status === "error" ? "CONTOH_TIMEOUT" : null,
    }));
}

export function ringkasIklanContoh() {
  const items = store.koneksi
    .filter((k) => k.jenis !== "ecomobi")
    .map((k, i) => ({
      grup: k.nama,
      tayangan: 12000 - i * 800,
      klik: 240 - i * 20,
      konversi: 18 - i * 2,
      biaya: 85000 - i * 7000,
      kode: "IDR",
    }));
  const total = items.reduce(
    (acc, row) => ({
      tayangan: acc.tayangan + row.tayangan,
      klik: acc.klik + row.klik,
      konversi: acc.konversi + row.konversi,
      biaya: acc.biaya + row.biaya,
      kodeMataUang: "IDR",
      cpa: 0,
    }),
    { tayangan: 0, klik: 0, konversi: 0, biaya: 0, kodeMataUang: "IDR", cpa: 0 as number | null },
  );
  total.cpa = total.konversi ? Math.round(total.biaya / total.konversi) : null;
  return { items, total };
}

export function afiliasiPihakContoh() {
  return [{ nama: "Ecomobi (contoh)", pesanan: 9, pendapatan: 72000, kode: "IDR" }];
}

export function buatJob(partial: Omit<JobContoh, "id" | "dibuat" | "status"> & { status?: JobContoh["status"] }): JobContoh {
  const id = `job-contoh-${store.jobSeq++}`;
  const job: JobContoh = { id, dibuat: Date.now(), status: partial.status ?? "antri", ...partial };
  store.jobs[id] = job;
  return job;
}

export function majuJob(job: JobContoh) {
  const umur = Date.now() - job.dibuat;
  if (job.status === "batal") return job;
  if (umur < 400) job.status = "jalan";
  else job.status = "selesai";
  return job;
}

export function hasilShopeeJob(job: JobContoh) {
  return semuaMetrik(job.akunIds).map((row) => ({
    id: row.id,
    label: row.label,
    status: "selesai",
    jumlahBaris: job.laporan.includes("pesanan") ? row.pesanan : row.klik,
    komisiBersihIdr: row.komisiBersihIdr,
    klik: job.laporan.includes("klik") ? row.klik : null,
    halaman: 1,
    persen: 100,
    pesan: null as string | null,
    tanggal: job.dari,
    errorCode: null as string | null,
  }));
}

export function hasilIklanJob(job: JobContoh) {
  const jenis = !job.sumber || job.sumber === "semua" ? ["clickadu", "propellerads", "adsterra", "hilltopads", "galaksion"] : Array.isArray(job.sumber) ? job.sumber : [job.sumber];
  return store.koneksi
    .filter((k) => jenis.includes(k.jenis))
    .map((k, i) => ({
      koneksi: k.nama,
      status: k.status === "error" ? "gagal" : "selesai",
      jumlahBaris: k.status === "error" ? 0 : 14 - i,
      tayangan: k.status === "error" ? 0 : 12000 - i * 800,
      biaya: k.status === "error" ? 0 : 85000 - i * 7000,
      errorCode: k.status === "error" ? "CONTOH_TIMEOUT" : undefined,
    }));
}

export function perbaruiJumlahFolder() {
  hitungFolder();
}

export const HINT_RAHASIA = HINT;
