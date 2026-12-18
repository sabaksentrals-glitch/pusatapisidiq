/** Pengganti server functions TanStack Start. Semua data adalah contoh. */
import {
  afiliasiPihakContoh,
  buatJob,
  getStore,
  hasilIklanJob,
  hasilShopeeJob,
  hariContoh,
  HINT_RAHASIA,
  klikContoh,
  majuJob,
  pesananContoh,
  ringkasIklanContoh,
  saldoContoh,
  semuaMetrik,
  type JobContoh,
} from "@/lib/contoh-data";

type Fail = { ok: false; error: { code: string; message: string; fields?: Record<string, string> } };
// any: the original UI was written against loosely typed TanStack server functions.
type Result<T = unknown> = any;

type DataIn<T> = T | { data: T } | undefined;

function dataOf<T>(input: DataIn<T>): T {
  if (input && typeof input === "object" && "data" in (input as object)) return (input as { data: T }).data;
  return input as T;
}

function fail(message: string, code = "CONTOH", fields?: Record<string, string>): Fail {
  return { ok: false, error: { code, message, fields } };
}

function akunIdsDari(akun: string | string[] | "semua" | undefined): string[] {
  const store = getStore();
  const hidup = store.akun.filter((a) => a.tokenStatus !== "dihapus");
  if (!akun || akun === "semua") return hidup.map((a) => a.id);
  if (Array.isArray(akun)) return akun;
  if (akun === "semua") return hidup.map((a) => a.id);
  return [akun];
}

export async function homeGate() {
  const s = getStore().session;
  if (!s.masuk) return { phase: "login" as const, role: "", who: "" };
  return { phase: "app" as const, role: s.role, who: s.who };
}

export async function akunList(): Promise<Result<{ items: ReturnType<typeof getStore>["akun"] }>> {
  return { ok: true, items: getStore().akun.map((a) => ({ ...a })) };
}

export async function akunCreate(input: DataIn<{ label: string; token: string }>): Promise<Result<{ item: ReturnType<typeof getStore>["akun"][number] }>> {
  const data = dataOf(input);
  const label = String(data?.label ?? "").trim();
  if (!label) return fail("Nama akun wajib diisi.", "VALIDATION", { label: "Wajib diisi" });
  const store = getStore();
  const item = {
    id: `akun-contoh-${store.akunSeq++}`,
    label,
    tokenHint: HINT_RAHASIA,
    tokenStatus: "belum_dicek",
    tokenCheckedAt: null,
    lastPullAt: null,
    lastErrorCode: null,
    barisStatus: "ok",
    titik14: Array(14).fill("abu") as Array<"hijau" | "merah" | "abu">,
    uptime30: null,
    intervalCekMenit: null,
    folderId: store.folders.find((f) => f.nama.toLowerCase() === "affiliate")?.id ?? null,
    urutan: store.akun.length,
    tarikStatus: null,
    tarikHalaman: null,
    tarikPesanan: null,
    tarikPada: null,
  };
  store.akun.push(item);
  return { ok: true as const, item };
}

export async function akunUpdate(input: DataIn<{ id: string; label?: string; token?: string }>): Promise<Result<{ item: ReturnType<typeof getStore>["akun"][number] }>> {
  const data = dataOf(input);
  const store = getStore();
  const item = store.akun.find((a) => a.id === data.id);
  if (!item) return fail("Akun tidak ditemukan.");
  if (data.label) item.label = data.label;
  if (data.token) item.tokenHint = HINT_RAHASIA;
  return { ok: true as const, item: { ...item } };
}

export async function akunDelete(input: DataIn<string | { id: string }>): Promise<Result<Record<string, never>>> {
  const raw = dataOf(input);
  const id = typeof raw === "string" ? raw : raw.id;
  const store = getStore();
  const item = store.akun.find((a) => a.id === id);
  if (!item) return fail("Akun tidak ditemukan.");
  item.tokenStatus = "dihapus";
  return { ok: true };
}

export async function akunCek(input: DataIn<string | { id: string }>): Promise<Result<{ tokenStatus: string; tokenCheckedAt: string | null }>> {
  const raw = dataOf(input);
  const id = typeof raw === "string" ? raw : raw.id;
  const store = getStore();
  const item = store.akun.find((a) => a.id === id);
  if (!item) return fail("Akun tidak ditemukan.");
  item.tokenStatus = "valid";
  item.tokenCheckedAt = new Date().toISOString();
  item.lastErrorCode = null;
  return { ok: true as const, tokenStatus: item.tokenStatus, tokenCheckedAt: item.tokenCheckedAt };
}

export async function buatAdmin(_input: DataIn<{ name: string; email: string; password: string }>): Promise<Result<{ user: { id: string; role: string; name: string } }>> {
  return { ok: true as const, user: { id: "admin-contoh", role: "admin", name: "Admin contoh" } };
}

export async function tarikMulai(input: DataIn<{ akun: string | string[]; dari: string; sampai: string; laporan?: Array<"pesanan" | "klik"> }>): Promise<Result<{ jobId: string; status: string }>> {
  const data = dataOf(input);
  if (!data?.dari || !data.sampai) return fail("Tanggal wajib diisi.", "VALIDATION", { dari: data?.dari ? "" : "Wajib", sampai: data?.sampai ? "" : "Wajib" });
  const job = buatJob({
    jenis: "shopee",
    dari: data.dari,
    sampai: data.sampai,
    akunIds: akunIdsDari(data.akun),
    laporan: data.laporan?.length ? data.laporan : ["pesanan", "klik"],
  });
  return { ok: true as const, jobId: job.id, status: job.status };
}

function statusShopee(job: JobContoh) {
  majuJob(job);
  const hasil = hasilShopeeJob(job);
  return {
    ok: true as const,
    jobId: job.id,
    jobIds: [job.id],
    dari: job.dari,
    sampai: job.sampai,
    status: job.status === "antri" || job.status === "jalan" ? job.status : job.status === "batal" ? "batal" : "selesai",
    waktuMs: job.status === "selesai" ? 900 : null,
    laporan: job.laporan,
    akun: hasil,
    hasil,
  };
}

export async function tarikStatus(input: DataIn<string>): Promise<Result<Omit<ReturnType<typeof statusShopee>, "ok"> & { ok: true }>> {
  const id = dataOf(input);
  const job = getStore().jobs[id];
  if (!job) return fail("Pekerjaan tidak ditemukan.");
  return statusShopee(job);
}

export async function tarikSemua(input: DataIn<{ akun: string[] | "semua"; dari?: string; sampai?: string; laporan?: Array<"pesanan" | "klik"> }>): Promise<Result<Omit<ReturnType<typeof statusShopee>, "ok"> & { ok: true }>> {
  const data = dataOf(input);
  const dari = data?.dari || hariContoh(1);
  const sampai = data?.sampai || dari;
  const job = buatJob({
    jenis: "shopee",
    dari,
    sampai,
    akunIds: akunIdsDari(data?.akun),
    laporan: data?.laporan?.length ? data.laporan : ["pesanan", "klik"],
  });
  return statusShopee(job);
}

export async function tarikSemuaStatus(input: DataIn<string | { jobIds?: string[]; jobId?: string }>): Promise<Result<Omit<ReturnType<typeof statusShopee>, "ok"> & { ok: true }>> {
  const raw = dataOf(input);
  const id = typeof raw === "string" ? raw : raw?.jobIds?.[0] || raw?.jobId || "";
  const job = getStore().jobs[id];
  if (!job) return fail("Pekerjaan tidak ditemukan.");
  return statusShopee(job);
}

export async function tarikBatal(input: DataIn<{ akun?: string; jobId?: string }>): Promise<Result<{ jobId: string; status: "batal" }>> {
  const data = dataOf(input);
  const store = getStore();
  const job = data?.jobId ? store.jobs[data.jobId] : Object.values(store.jobs).at(-1);
  if (!job) return fail("Tidak ada pekerjaan yang bisa dibatalkan.");
  job.status = "batal";
  return { ok: true as const, jobId: job.id, status: "batal" as const };
}

export async function dataRingkas(input: DataIn<{ akun?: string; dari: string; sampai: string }>): Promise<Result<{ total: { pesanan: number; komisiKotorIdr: number; klik: number }; perAkun: ReturnType<typeof semuaMetrik> }>> {
  const data = dataOf(input);
  const ids = akunIdsDari(data?.akun);
  const perAkun = semuaMetrik(ids);
  const total = perAkun.reduce(
    (acc, row) => ({
      pesanan: acc.pesanan + row.pesanan,
      komisiKotorIdr: acc.komisiKotorIdr + row.komisiKotorIdr,
      klik: acc.klik + row.klik,
    }),
    { pesanan: 0, komisiKotorIdr: 0, klik: 0 },
  );
  return { ok: true as const, total, perAkun };
}

export async function dataKonversi(input: DataIn<{ akun?: string; dari: string; sampai: string }>): Promise<Result<{ items: ReturnType<typeof pesananContoh> }>> {
  const data = dataOf(input);
  const items = pesananContoh(data?.akun && data.akun !== "semua" ? data.akun : undefined);
  return { ok: true as const, items };
}

export async function jadwalTarikBaca(): Promise<Result<{ item: ReturnType<typeof getStore>["jadwal"] }>> {
  return { ok: true as const, item: { ...getStore().jadwal } };
}

export async function jadwalTarikSimpan(input: DataIn<{ aktif?: boolean; jam?: number; setiap?: number; pengiklan?: string[]; affiliate?: string[]; shopee?: string[]; laporan?: string[] }>): Promise<Result<{ item: ReturnType<typeof getStore>["jadwal"] }>> {
  const data = dataOf(input) ?? {};
  const store = getStore();
  store.jadwal = { ...store.jadwal, ...data };
  return { ok: true as const, item: { ...store.jadwal } };
}

export async function afiliasiTarik(input: DataIn<{ koneksi?: string[]; dari: string; sampai: string }>): Promise<Result<{ jobId: string; status: string }>> {
  const data = dataOf(input);
  const job = buatJob({
    jenis: "afiliasi",
    dari: data?.dari || hariContoh(1),
    sampai: data?.sampai || hariContoh(1),
    akunIds: [],
    laporan: ["pesanan"],
    koneksiIds: data?.koneksi,
  });
  return { ok: true as const, jobId: job.id, status: job.status };
}

export async function iklanTarik(input: DataIn<{ sumber?: string | string[]; dari: string; sampai: string }>): Promise<Result<{ jobId: string; status: string }>> {
  const data = dataOf(input);
  const job = buatJob({
    jenis: "iklan",
    dari: data?.dari || hariContoh(1),
    sampai: data?.sampai || hariContoh(1),
    akunIds: [],
    laporan: ["pesanan"],
    sumber: data?.sumber,
  });
  return { ok: true as const, jobId: job.id, status: job.status };
}

export async function iklanTarikStatus(input: DataIn<string>): Promise<Result<{ jobId: string; status: string; hasil: ReturnType<typeof hasilIklanJob>; total: number }>> {
  const id = dataOf(input);
  const job = getStore().jobs[id];
  if (!job) return fail("Pekerjaan tidak ditemukan.");
  majuJob(job);
  const hasil = job.jenis === "afiliasi"
    ? [{ koneksi: "Ecomobi (contoh)", status: "selesai", jumlahBaris: 9, tayangan: 0, biaya: 0, errorCode: undefined }]
    : hasilIklanJob(job);
  return {
    ok: true as const,
    jobId: job.id,
    status: job.status === "antri" || job.status === "jalan" ? job.status : "selesai",
    hasil,
    total: hasil.length,
  };
}

export async function afiliasiRingkas(_input: DataIn<{ dari: string; sampai: string }>): Promise<Result<{ items: ReturnType<typeof afiliasiPihakContoh> }>> {
  return { ok: true as const, items: afiliasiPihakContoh() };
}

export async function iklanSaldo(): Promise<Result<{ items: ReturnType<typeof saldoContoh> }>> {
  return { ok: true as const, items: saldoContoh() };
}

export async function iklanSinkron(): Promise<Result<{ items: ReturnType<typeof saldoContoh> }>> {
  return { ok: true, items: saldoContoh() };
}

export async function modalSinkronBaca(): Promise<Result<{ menit: number }>> {
  return { ok: true as const, menit: getStore().menitSinkron };
}

export async function modalSinkronSimpan(input: DataIn<{ menit: number }>): Promise<Result<{ menit: number }>> {
  const data = dataOf(input);
  const menit = Number(data?.menit);
  if (!Number.isFinite(menit) || menit <= 0) return fail("Menit tidak valid.");
  getStore().menitSinkron = menit;
  return { ok: true as const, menit };
}

export async function iklanRingkas(_input: DataIn<{ dari: string; sampai: string; grupBy?: string; sumber?: string; koneksi?: string }>): Promise<Result<ReturnType<typeof ringkasIklanContoh>>> {
  const { items, total } = ringkasIklanContoh();
  return { ok: true as const, items, total };
}

export async function barisLihat(input: DataIn<{ jenis: "pesanan" | "klik"; dari: string; sampai: string; akun?: string; cursor?: string }>): Promise<Result<{ jenis: "pesanan" | "klik" | undefined; items: unknown[]; nextCursor: string | null }>> {
  const data = dataOf(input);
  const all = data?.jenis === "klik" ? klikContoh(data.akun) : pesananContoh(data.akun);
  const start = data?.cursor ? Number(data.cursor) || 0 : 0;
  const items = all.slice(start, start + 40);
  const next = start + 40 < all.length ? String(start + 40) : null;
  return { ok: true as const, jenis: data?.jenis, items, nextCursor: next };
}

export async function bersihkanRetensi(): Promise<Result<{ dihapus: number }>> {
  return { ok: true as const, dihapus: 0 };
}

