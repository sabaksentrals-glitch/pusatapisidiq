import { AppError } from "@/lib/affiliate/config.server";
import { decryptToken, encryptToken, tokenHint } from "@/lib/affiliate/crypto.server";
import { q, tx } from "@/lib/affiliate/db.server";
import type { SessionUser } from "@/lib/affiliate/admin-session.server";
import { assertCanWrite, visibleOwner } from "./access.server";
import {
  assertBaseUrl,
  assertHeaderMap,
  assertPublicHost,
  assertSafePath,
  panggilKoneksi,
  pathMatches,
  sourceErrorLine,
  type KoneksiRow,
} from "./engine.server";
import { clickaduHost, TEMPLATES, type Jenis } from "./templates";
import { formatWib, menitValid, teksDurasi, type Titik } from "@/lib/status/durasi.ts";
import { muatRingkas, terapkanStatus, type AsalStatus } from "@/lib/status/riwayat.server.ts";
import { hapusFolderIsi, urutkanFolderIds, urutkanIsi, urutanBawah, type Sql } from "./kontrak-v22";

type FolderRow = { id: string; nama: string; urutan: number; jumlah: number };

function cleanName(raw: unknown, field: string): string {
  const nama = String(raw ?? "").trim();
  if (nama.length < 1 || nama.length > 40) {
    throw new AppError(400, "VALIDATION_ERROR", "Nama tidak valid", { [field]: "1–40 karakter" });
  }
  return nama;
}

function ownerClause(user: SessionUser, start: number): { sql: string; params: unknown[] } {
  const owner = visibleOwner(user);
  if (!owner) return { sql: "", params: [] };
  return { sql: ` and owner_id = $${start}`, params: [owner] };
}

export async function listFolders(): Promise<Array<{ id: string; nama: string; urutan: number; jumlahKoneksi: number; jumlahAkunShopee: number }>> {
  const rows = await q<FolderRow & { jumlah_akun: number }>(
    `select f.id, f.nama, f.urutan,
        (select count(*)::int from koneksi_api k where k.folder_id = f.id) as jumlah,
        (select count(*)::int from affiliate_accounts a
          where a.deleted_at is null
            and (a.folder_id = f.id or (a.folder_id is null and lower(f.nama) = 'affiliate'))) as jumlah_akun
     from folder_koneksi f
     order by f.urutan, f.nama`,
  );
  return rows.map((row) => ({
    id: row.id,
    nama: row.nama,
    urutan: row.urutan,
    jumlahKoneksi: row.jumlah,
    jumlahAkunShopee: row.jumlah_akun,
  }));
}

async function nextFolderUrutan(): Promise<number> {
  const max = await q<{ n: number }>(`select coalesce(max(urutan), 0)::int + 1 as n from folder_koneksi`);
  return max[0]?.n ?? 1;
}

async function resolveFolderId(idOrNama: string): Promise<string> {
  const key = idOrNama.trim();
  if (!key) throw new AppError(400, "VALIDATION_ERROR", "Folder tidak valid", { folder: "Wajib" });
  const rows = await q<{ id: string }>(
    `select id from folder_koneksi where id::text = $1 or lower(nama) = lower($1) limit 1`,
    [key],
  );
  if (!rows[0]) throw new AppError(404, "FOLDER_TIDAK_ADA", "Folder tidak ditemukan.");
  return rows[0].id;
}

function susun(ids: string[], id: string, arah: "naik" | "turun"): string[] | null {
  const idx = ids.indexOf(id);
  if (idx < 0) return null;
  const swap = arah === "naik" ? idx - 1 : idx + 1;
  if (swap < 0 || swap >= ids.length) return ids;
  const next = ids.slice();
  const [item] = next.splice(idx, 1);
  next.splice(swap, 0, item!);
  return next;
}

async function buatFolder(namaRaw: string, urutanRaw?: number) {
  const nama = cleanName(namaRaw, "nama");
  let urutan = urutanRaw == null ? null : Number(urutanRaw);
  if (urutan == null) urutan = await nextFolderUrutan();
  if (!Number.isInteger(urutan)) throw new AppError(400, "VALIDATION_ERROR", "Urutan tidak valid", { urutan: "Angka bulat" });
  try {
    const rows = await q<FolderRow>(
      `insert into folder_koneksi (nama, urutan) values ($1, $2) returning id, nama, urutan, 0::int as jumlah`,
      [nama, urutan],
    );
    const row = rows[0]!;
    return { id: row.id, nama: row.nama, urutan: row.urutan, jumlahKoneksi: 0, jumlahAkunShopee: 0 };
  } catch (err) {
    if (isUnique(err)) throw new AppError(409, "FOLDER_NAMA_DIPAKAI", "Nama folder sudah dipakai.");
    throw err;
  }
}

export async function createFolder(user: SessionUser, request: Request, body: { nama?: string; urutan?: number }) {
  assertCanWrite(user, request);
  return buatFolder(body.nama ?? "", body.urutan);
}

async function folderItem(id: string) {
  const rows = await listFolders();
  const item = rows.find((row) => row.id === id);
  if (!item) throw new AppError(404, "FOLDER_TIDAK_ADA", "Folder tidak ditemukan.");
  return item;
}

export async function geserFolder(id: string, arah: "naik" | "turun") {
  const rows = await q<{ id: string }>(`select id from folder_koneksi order by urutan, nama, id`);
  if (!rows.some((row) => row.id === id)) throw new AppError(404, "FOLDER_TIDAK_ADA", "Folder tidak ditemukan.");
  const next = susun(rows.map((row) => row.id), id, arah);
  if (!next) throw new AppError(404, "FOLDER_TIDAK_ADA", "Folder tidak ditemukan.");
  await tx(async (query) => {
    for (let i = 0; i < next.length; i += 1) {
      await query(`update folder_koneksi set urutan = $2 where id = $1`, [next[i], i + 1]);
    }
  });
  return folderItem(id);
}

export async function updateFolder(
  user: SessionUser,
  request: Request,
  id: string,
  body: { nama?: string; urutan?: number; arah?: string },
) {
  assertCanWrite(user, request);
  if (body.arah === "naik" || body.arah === "turun") {
    const moved = await geserFolder(id, body.arah);
    if (body.nama == null && body.urutan == null) return moved;
  }
  const current = await q<{ id: string }>(`select id from folder_koneksi where id = $1`, [id]);
  if (!current[0]) throw new AppError(404, "FOLDER_TIDAK_ADA", "Folder tidak ditemukan.");
  const nama = body.nama == null ? null : cleanName(body.nama, "nama");
  const urutan = body.urutan == null ? null : Number(body.urutan);
  if (urutan != null && !Number.isInteger(urutan)) {
    throw new AppError(400, "VALIDATION_ERROR", "Urutan tidak valid", { urutan: "Angka bulat" });
  }
  if (nama == null && urutan == null) return folderItem(id);
  try {
    const rows = await q<FolderRow>(
      `update folder_koneksi set
         nama = coalesce($2, nama),
         urutan = coalesce($3, urutan)
       where id = $1
       returning id, nama, urutan, 0::int as jumlah`,
      [id, nama, urutan],
    );
    return folderItem(id);
  } catch (err) {
    if (isUnique(err)) throw new AppError(409, "FOLDER_NAMA_DIPAKAI", "Nama folder sudah dipakai.");
    throw err;
  }
}

async function hapusFolder(id: string) {
  return tx(async (query) => hapusFolderIsi(query as Sql, id));
}

export async function urutkanFolder(ids: string[]) {
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) {
    throw new AppError(400, "VALIDATION_ERROR", "Urutan tidak valid", { ids: "Daftar id folder" });
  }
  return tx(async (query) => urutkanFolderIds(query as Sql, ids));
}

export async function deleteFolder(user: SessionUser, request: Request, id: string) {
  assertCanWrite(user, request);
  return hapusFolder(id);
}

export async function aturFolder(
  user: SessionUser,
  body: { aksi?: string; nama?: string; folder?: string; id?: string; arah?: string; ids?: string[] },
) {
  const { assertWriter } = await import("@/lib/affiliate/admin-session.server");
  assertWriter(user);
  const aksi = String(body.aksi ?? "");
  if (aksi === "tambah") return buatFolder(String(body.nama ?? ""));
  if (aksi === "urutkan") return urutkanFolder(body.ids ?? []);
  const folder = String(body.id ?? body.folder ?? "").trim();
  if (!folder) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
  const id = await resolveFolderId(folder);
  if (aksi === "ganti_nama") {
    const nama = cleanName(body.nama, "nama");
    return updateFolderTanpaCsrf(id, { nama });
  }
  if (aksi === "hapus") return hapusFolder(id);
  if (aksi === "urut") {
    if (body.arah !== "naik" && body.arah !== "turun") throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    return geserFolder(id, body.arah);
  }
  throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
}

async function updateFolderTanpaCsrf(id: string, body: { nama?: string; urutan?: number }) {
  const current = await q<{ id: string }>(`select id from folder_koneksi where id = $1`, [id]);
  if (!current[0]) throw new AppError(404, "FOLDER_TIDAK_ADA", "Folder tidak ditemukan.");
  const nama = body.nama == null ? null : cleanName(body.nama, "nama");
  const urutan = body.urutan == null ? null : Number(body.urutan);
  try {
    await q(
      `update folder_koneksi set nama = coalesce($2, nama), urutan = coalesce($3, urutan) where id = $1`,
      [id, nama, urutan],
    );
  } catch (err) {
    if (isUnique(err)) throw new AppError(409, "FOLDER_NAMA_DIPAKAI", "Nama folder sudah dipakai.");
    throw err;
  }
  return folderItem(id);
}

function toItem(row: KoneksiRow & { nama_folder: string | null }) {
  const template = TEMPLATES[row.jenis];
  return {
    id: row.id,
    nama: row.nama,
    jenis: row.jenis,
    folderId: row.folder_id,
    namaFolder: row.nama_folder,
    baseUrl: row.base_url,
    host: row.host,
    caraKunci: row.cara_kunci,
    namaParam: row.nama_param,
    pathDiizinkan: row.path_diizinkan,
    pathCek: row.path_cek,
    bolehTulis: row.boleh_tulis,
    headerTambahan: row.header_tambahan ?? {},
    batasPerJam: row.batas_per_jam,
    status: row.status,
    dicekPada: null as string | null,
    errorTerakhir: row.error_terakhir,
    kunciHint: row.kunci_hint.trim(),
    terkunci: Boolean(template && row.jenis !== "kustom"),
    dibuatPada: null as string | null,
    aktifSejak: null as string | null,
    pertamaValidAt: null as string | null,
    aktifHari: null as number | null,
    uptime30: null as number | null,
    titik14: Array.from({ length: 14 }, () => "abu" as Titik),
    barisStatus: "",
    intervalCekMenit: null as number | null,
    urutan: 0,
  };
}

const SELECT = `select k.id, k.owner_id, k.folder_id, k.nama, k.jenis, k.base_url, k.host, k.cara_kunci,
  k.nama_param, k.kunci_enc, k.kunci_hint, k.path_diizinkan, k.path_cek, k.boleh_tulis, k.header_tambahan,
  k.batas_per_jam, k.status, k.dicek_pada, k.error_terakhir, k.dibuat_pada, k.login_path, k.token_path,
  k.akun_enc, k.akun_hint, k.sandi_enc, k.sesi_token_enc, k.sesi_token_hingga,
  k.aktif_sejak, k.pertama_valid_at, k.interval_cek_menit, k.urutan, f.nama as nama_folder
  from koneksi_api k left join folder_koneksi f on f.id = k.folder_id`;

type Listed = KoneksiRow & {
  nama_folder: string | null;
  dicek_pada: Date | null;
  dibuat_pada: Date | null;
  aktif_sejak: Date | null;
  pertama_valid_at: Date | null;
  interval_cek_menit: number | null;
  urutan: number | null;
};

function asDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function present(row: Listed) {
  const item = toItem(row);
  item.dicekPada = row.dicek_pada ? new Date(row.dicek_pada).toISOString() : null;
  item.dibuatPada = row.dibuat_pada ? new Date(row.dibuat_pada).toISOString() : null;
  const aktif = asDate(row.aktif_sejak);
  const dicek = asDate(row.dicek_pada);
  const durasi = teksDurasi({ status: row.status, aktifSejak: aktif, dicekPada: dicek, kode: row.error_terakhir });
  item.aktifSejak = aktif ? aktif.toISOString() : null;
  item.pertamaValidAt = asDate(row.pertama_valid_at)?.toISOString() ?? null;
  item.aktifHari = durasi.aktifHari;
  item.barisStatus = durasi.baris;
  item.intervalCekMenit = row.interval_cek_menit ?? null;
  item.urutan = row.urutan ?? 0;
  return item;
}

export async function listKoneksi(user: SessionUser, folderId: string | null) {
  const owner = ownerClause(user, 1);
  const params = [...owner.params];
  let folderSql = "";
  let pakai = folderId;
  if (folderId && folderId !== "tanpa" && folderId !== "semua") {
    const ada = await q<{ id: string }>(`select id::text as id from folder_koneksi where id::text = $1`, [folderId], 2_000);
    if (!ada[0]) pakai = null;
  }
  if (pakai === "tanpa") folderSql = " and k.folder_id is null";
  else if (pakai && pakai !== "semua") {
    params.push(pakai);
    folderSql = ` and k.folder_id = $${params.length}`;
  }
  const rows = await q<Listed>(
    `${SELECT} where 1=1${owner.sql.replace("owner_id", "k.owner_id")}${folderSql}
     order by coalesce(f.urutan, 100000), k.urutan, k.nama`,
    params,
    2_000,
  );
  const items = rows.map(present);
  let ringkas = new Map<string, { titik14: Titik[]; uptime30: number | null }>();
  try {
    ringkas = await muatRingkas(items.map((item) => item.id), new Date(), 1_500);
  } catch (err) {
    const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
    console.error(`daftar koneksi: ringkas dilewati: ${message}`);
  }
  return items.map((item) => {
    const extra = ringkas.get(item.id);
    return extra ? { ...item, titik14: extra.titik14, uptime30: extra.uptime30 } : item;
  });
}

export async function catatBacaKoneksi(
  user: SessionUser,
  info: { folder: string; jumlah: number; durasiMs: number; status: number; kode?: string | null },
) {
  const userId = user.id.replace(/-/g, "").slice(0, 8);
  const role = /^[a-z]{3,16}$/.test(user.role) ? user.role : "lain";
  const folder = info.folder.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 36) || "semua";
  const jumlah = Number.isInteger(info.jumlah) && info.jumlah >= 0 ? info.jumlah : 0;
  const path = `user=${userId} role=${role} folder=${folder} n=${jumlah}`.slice(0, 180);
  const kode = info.kode && /^[A-Z0-9_]{1,40}$/.test(info.kode) ? info.kode : null;
  try {
    await q(
      `insert into log_panggilan_api
        (owner_id, koneksi_id, nama_koneksi, asal, metode, host, path, status_http, durasi_ms, kode_error)
       values ($1, null, 'daftar koneksi', 'daftar', 'GET', 'api', $2, $3, $4, $5)`,
      [user.id, path, info.status, Math.max(0, Math.round(info.durasiMs)), kode],
    );
  } catch {
    /* log baca tidak boleh menggagalkan daftar */
  }
}

export function listTemplates() {
  const items: Array<{
    jenis: string;
    label: string;
    aktif: boolean;
    catatan: string;
    terkunci: {
      baseUrl: string;
      host: string;
      caraKunci: string;
      namaParam: string;
      pathDiizinkan: string[];
      pathCek: string | null;
      batasPerJam: number;
      loginPath?: string;
      headerTambahan: Record<string, string>;
      basisCek?: "ssp";
      basis?: {
        adv: { baseUrl: string; host: string; pathDiizinkan: string[] };
        ssp: { baseUrl: string; host: string; pathDiizinkan: string[] };
      };
    } | null;
  }> = Object.values(TEMPLATES).map((item) => ({
    jenis: item.jenis,
    label: item.label,
    aktif: item.aktif,
    catatan: item.catatan,
    terkunci: item.aktif
      ? {
          baseUrl: item.baseUrl,
          host: item.host,
          caraKunci: item.caraKunci,
          namaParam: item.namaParam,
          pathDiizinkan: item.pathDiizinkan,
          pathCek: item.pathCek,
          batasPerJam: item.batasPerJam,
          headerTambahan: item.headerTambahan,
          ...(item.loginPath ? { loginPath: item.loginPath } : {}),
          ...(item.jenis === "clickadu"
            ? {
                basisCek: "ssp" as const,
                basis: {
                  adv: {
                    baseUrl: clickaduHost("adv").baseUrl,
                    host: clickaduHost("adv").host,
                    pathDiizinkan: clickaduHost("adv").paths,
                  },
                  ssp: {
                    baseUrl: clickaduHost("ssp").baseUrl,
                    host: clickaduHost("ssp").host,
                    pathDiizinkan: clickaduHost("ssp").paths,
                  },
                },
              }
            : {}),
        }
      : null,
  }));
  items.unshift({
    jenis: "shopee" as Jenis,
    label: "Shopee",
    aktif: false,
    catatan: "Akun Shopee diisi lewat form Akun Shopee",
    terkunci: null,
  });
  items.push({
    jenis: "kustom",
    label: "Lainnya",
    aktif: true,
    catatan: "Isi alamat dan cara kunci sendiri",
    terkunci: null,
  });
  return items;
}

function cleanPaths(raw: unknown): string[] {
  if (raw == null || raw === "") return [];
  const list = Array.isArray(raw) ? raw : String(raw).split(",").map((part) => part.trim()).filter(Boolean);
  if (list.length > 20) {
    throw new AppError(400, "KONEKSI_PATH_DITOLAK", "Path tidak diizinkan untuk koneksi ini.");
  }
  return list.map((item) => assertSafePath(String(item)));
}

function cleanKey(raw: unknown, jenis: string): string {
  const key = String(raw ?? "").trim();
  const min = jenis === "kustom" ? 8 : 20;
  if (/[\r\n]/.test(key) || key.length < min || key.length > 8192) {
    throw new AppError(400, "VALIDATION_ERROR", "Kunci tidak valid", { kunci: `Kunci ${min} karakter sampai 8 KB` });
  }
  return key;
}

function cleanAccount(raw: unknown): string {
  const text = String(raw ?? "").trim();
  if (text.length < 3 || text.length > 200 || /[\r\n\s]/.test(text)) {
    throw new AppError(400, "VALIDATION_ERROR", "Email tidak valid", { email: "3–200 karakter, tanpa spasi" });
  }
  return text;
}

function cleanPassword(raw: unknown): string {
  const text = String(raw ?? "");
  if (text.trim().length < 6 || text.length > 200 || /[\r\n]/.test(text)) {
    throw new AppError(400, "VALIDATION_ERROR", "Kata sandi tidak valid", { password: "6–200 karakter" });
  }
  return text;
}

function hint4(text: string): string {
  return text.slice(-4).padEnd(4, "*").slice(0, 4);
}

async function assertFolder(id: string | null | undefined): Promise<string | null> {
  if (!id) return null;
  const rows = await q<{ id: string }>(`select id from folder_koneksi where id = $1`, [id]);
  if (!rows[0]) throw new AppError(404, "FOLDER_TIDAK_ADA", "Folder tidak ditemukan.");
  return rows[0].id;
}

export async function createKoneksi(user: SessionUser, request: Request, body: Record<string, unknown>) {
  assertCanWrite(user, request);
  const nama = cleanName(body.nama, "nama");
  const jenis = String(body.jenis ?? "");
  if (jenis === "shopee") {
    throw new AppError(400, "VALIDATION_ERROR", "Akun Shopee diisi lewat form Akun Shopee", {
      jenis: "Akun Shopee diisi lewat form Akun Shopee",
    });
  }
  if (!["clickadu", "propellerads", "adsterra", "hilltopads", "galaksion", "kustom"].includes(jenis)) {
    throw new AppError(400, "VALIDATION_ERROR", "Jenis tidak valid", { jenis: "Template tidak dikenal" });
  }
  let folderId = await assertFolder(body.folderId ? String(body.folderId) : null);
  const template = TEMPLATES[jenis];
  let baseUrl: string;
  let host: string;
  let cara: "header" | "bearer" | "query" | "login";
  let namaParam: string;
  let paths: string[];
  let pathCek: string | null;
  let headers: Record<string, string>;
  let batas: number;
  let loginPath: string | null = null;
  let tokenPath: string | null = null;
  if (template && jenis !== "kustom") {
    if (!template.aktif) throw new AppError(400, "VALIDATION_ERROR", "Template belum aktif", { jenis: "Belum aktif" });
    if (body.baseUrl && String(body.baseUrl) !== template.baseUrl) {
      throw new AppError(400, "VALIDATION_ERROR", "Field template terkunci", { baseUrl: "Diisi server" });
    }
    baseUrl = template.baseUrl;
    host = template.host;
    cara = template.caraKunci;
    namaParam = template.namaParam;
    paths = template.pathDiizinkan;
    pathCek = template.pathCek;
    headers = template.headerTambahan;
    batas = template.batasPerJam;
    loginPath = template.loginPath ?? null;
    tokenPath = template.tokenPath ?? null;
    if (!folderId && jenis === "galaksion") {
      const folders = await q<{ id: string }>(`select id from folder_koneksi where lower(nama) = lower('Pengiklan Popunder') limit 1`);
      folderId = folders[0]?.id ?? null;
    }
  } else {
    const parsed = assertBaseUrl(String(body.baseUrl ?? ""));
    baseUrl = parsed.baseUrl;
    host = parsed.host;
    cara = String(body.caraKunci ?? "") as typeof cara;
    if (!["header", "bearer", "query", "login"].includes(cara)) {
      throw new AppError(400, "VALIDATION_ERROR", "Cara kunci tidak valid", { caraKunci: "header, bearer, query, atau login" });
    }
    namaParam = cara === "bearer" ? "Authorization" : String(body.namaParam ?? "");
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(namaParam)) {
      throw new AppError(400, "VALIDATION_ERROR", "Nama param tidak valid", { namaParam: "Huruf, angka, _ atau -" });
    }
    paths = cleanPaths(body.pathDiizinkan);
    pathCek = body.pathCek ? assertSafePath(String(body.pathCek)) : null;
    if (pathCek && paths.length > 0 && !pathMatches(pathCek, paths)) {
      throw new AppError(400, "KONEKSI_PATH_DITOLAK", "Path tidak diizinkan untuk koneksi ini.");
    }
    headers = assertHeaderMap(body.headerTambahan);
    batas = body.batasPerJam == null ? 60 : Number(body.batasPerJam);
    if (!Number.isInteger(batas) || batas < 1 || batas > 600) {
      throw new AppError(400, "VALIDATION_ERROR", "Batas per jam tidak valid", { batasPerJam: "1–600" });
    }
    if (cara === "login") {
      loginPath = assertSafePath(String(body.loginPath ?? ""));
      tokenPath = body.tokenPath ? String(body.tokenPath).slice(0, 200) : "token,authToken,data.token";
    }
  }
  let kunciEnc: string;
  let hint: string;
  let akunEnc: string | null = null;
  let akunHint: string | null = null;
  let sandiEnc: string | null = null;
  if (cara === "login") {
    const email = cleanAccount(body.email ?? body.username);
    const password = cleanPassword(body.password);
    akunEnc = encryptToken(email);
    sandiEnc = encryptToken(password);
    akunHint = hint4(email);
    hint = akunHint;
    kunciEnc = encryptToken("login-placeholder-vault");
    if (!loginPath) throw new AppError(400, "VALIDATION_ERROR", "Path login belum diisi", { loginPath: "Wajib" });
  } else {
    const kunci = cleanKey(body.kunci, jenis);
    kunciEnc = encryptToken(kunci);
    hint = tokenHint(kunci);
  }
  await assertPublicHost(host);
  const maxUrut = await q<{ n: number }>(
    `select coalesce(max(urutan), 0)::int + 1 as n from koneksi_api where folder_id is not distinct from $1`,
    [folderId],
  );
  const urutanBaru = maxUrut[0]?.n ?? 1;
  paths = ["*"];
  try {
    const rows = await q<{ id: string }>(
      `insert into koneksi_api
        (owner_id, folder_id, nama, jenis, base_url, host, cara_kunci, nama_param, kunci_enc, kunci_hint,
         path_diizinkan, path_cek, boleh_tulis, header_tambahan, batas_per_jam, status,
         login_path, token_path, akun_enc, akun_hint, sandi_enc, urutan)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,true,$13::jsonb,$14,'belum_dicek',$15,$16,$17,$18,$19,$20)
       returning id`,
      [user.id, folderId, nama, jenis, baseUrl, host, cara, namaParam, kunciEnc, hint, paths, pathCek, JSON.stringify(headers), batas, loginPath, tokenPath, akunEnc, akunHint, sandiEnc, urutanBaru],
    );
    const id = rows[0]!.id;
    if (pathCek) {
      try {
        await checkKoneksi(user, id, "ui_cek");
      } catch (err) {
        if (err instanceof AppError && err.code === "SOURCE_AUTH_FAILED") {
          await q(`delete from koneksi_api where id = $1`, [id]);
          throw err;
        }
      }
    }
    return (await getOne(user, id))!;
  } catch (err) {
    if (isUnique(err)) throw new AppError(409, "KONEKSI_NAMA_DIPAKAI", "Nama koneksi sudah dipakai.");
    throw err;
  }
}

async function getRow(user: SessionUser, id: string) {
  const owner = ownerClause(user, 2);
  const rows = await q<Listed>(
    `${SELECT} where k.id = $1${owner.sql.replaceAll("owner_id", "k.owner_id")}`,
    [id, ...owner.params],
  );
  return rows[0] ?? null;
}

export async function getOne(user: SessionUser, id: string) {
  const row = await getRow(user, id);
  if (!row) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
  return present(row);
}

export async function pindahKoneksi(user: SessionUser, idOrNama: string, folder: string | null) {
  const { assertWriter } = await import("@/lib/affiliate/admin-session.server");
  assertWriter(user);
  const row = await findKoneksi(user, idOrNama);
  if (!row) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
  let folderId: string | null = null;
  if (folder && folder !== "tanpa" && folder !== "semua") folderId = await resolveFolderId(folder);
  const n = await urutanBawah(q as Sql, folderId, { jenis: "koneksi", id: row.id });
  await q(`update koneksi_api set folder_id = $2, urutan = $3 where id = $1`, [row.id, folderId, n]);
  return getOne(user, row.id);
}

export async function pindahAkunShopee(user: SessionUser, idOrLabel: string, folder: string | null) {
  const { assertWriter } = await import("@/lib/affiliate/admin-session.server");
  assertWriter(user);
  const rows = await q<{ id: string; label: string }>(
    `select id::text as id, label from affiliate_accounts
     where deleted_at is null and (id::text = $1 or lower(label) = lower($1))
     limit 1`,
    [idOrLabel],
  );
  const akun = rows[0];
  if (!akun) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
  let folderId: string | null = null;
  if (folder && folder !== "tanpa" && folder !== "semua") folderId = await resolveFolderId(folder);
  const n = await urutanBawah(q as Sql, folderId, { jenis: "shopee", id: akun.id });
  await q(`update affiliate_accounts set folder_id = $2, urutan = $3, updated_at = now() where id = $1`, [akun.id, folderId, n]);
  return { id: akun.id, label: akun.label, folderId, urutan: n };
}

export async function urutkanIsiFolder(user: SessionUser, folderKey: string | null, items: Array<{ jenis?: string; id?: string }>) {
  const { assertWriter } = await import("@/lib/affiliate/admin-session.server");
  assertWriter(user);
  const bersih = items.map((item) => {
    const jenis = item.jenis === "shopee" ? "shopee" : item.jenis === "koneksi" ? "koneksi" : "";
    const id = String(item.id ?? "");
    if (!jenis || !/^[0-9a-f-]{36}$/i.test(id)) {
      throw new AppError(400, "VALIDATION_ERROR", "Kartu tidak valid", { items: "jenis koneksi atau shopee, plus id" });
    }
    return { jenis, id } as const;
  });
  const folderId = !folderKey || folderKey === "tanpa" ? null : await resolveFolderId(folderKey);
  return tx(async (query) => urutkanIsi(query as Sql, folderId, bersih));
}

export async function geserKoneksi(user: SessionUser, id: string, arah: "naik" | "turun") {
  const { assertWriter } = await import("@/lib/affiliate/admin-session.server");
  assertWriter(user);
  const row = await getRow(user, id);
  if (!row) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
  const owner = ownerClause(user, 2);
  const siblings = await q<{ id: string }>(
    `select k.id from koneksi_api k
     where k.folder_id is not distinct from $1${owner.sql.replaceAll("owner_id", "k.owner_id")}
     order by k.urutan, k.nama, k.id`,
    [row.folder_id, ...owner.params],
  );
  const next = susun(siblings.map((item) => item.id), id, arah);
  if (!next) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
  await tx(async (query) => {
    for (let i = 0; i < next.length; i += 1) {
      await query(`update koneksi_api set urutan = $2 where id = $1`, [next[i], i + 1]);
    }
  });
  return getOne(user, id);
}

export async function updateKoneksi(user: SessionUser, request: Request, id: string, body: Record<string, unknown>) {
  assertCanWrite(user, request);
  if (body.arah === "naik" || body.arah === "turun") return geserKoneksi(user, id, body.arah);
  const moveKeys = Object.keys(body).filter((key) => body[key] !== undefined);
  if (moveKeys.length === 1 && moveKeys[0] === "folderId") {
    const raw = body.folderId;
    return pindahKoneksi(user, id, raw == null || raw === "" ? null : String(raw));
  }
  const row = await getRow(user, id);
  if (!row) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
  const template = TEMPLATES[row.jenis];
  const locked = template && row.jenis !== "kustom";
  for (const field of ["baseUrl", "caraKunci", "namaParam", "pathDiizinkan", "headerTambahan", "batasPerJam"] as const) {
    if (locked && body[field] != null) {
      throw new AppError(400, "VALIDATION_ERROR", "Field template terkunci", { [field]: "Tidak bisa diubah" });
    }
  }
  let folderId = row.folder_id;
  if ("folderId" in body) folderId = await assertFolder(body.folderId ? String(body.folderId) : null);
  const nama = body.nama == null ? row.nama : cleanName(body.nama, "nama");
  let boleh = row.boleh_tulis;
  if (body.bolehTulis != null) boleh = Boolean(body.bolehTulis);
  let enc = row.kunci_enc;
  let hint = row.kunci_hint;
  let status = row.status;
  let catatValid = false;
  let akunEnc = row.akun_enc ?? null;
  let akunHint = row.akun_hint ?? null;
  let sandiEnc = row.sandi_enc ?? null;
  let clearSesi = false;
  if (row.cara_kunci === "login" && (body.password != null || body.email != null || body.username != null)) {
    const email = body.email != null || body.username != null ? cleanAccount(body.email ?? body.username) : decryptToken(String(row.akun_enc ?? ""));
    const password = body.password != null ? cleanPassword(body.password) : decryptToken(String(row.sandi_enc ?? ""));
    const probe = { ...row, akun_enc: encryptToken(email), sandi_enc: encryptToken(password), sesi_token_enc: null, sesi_token_hingga: null };
    if (row.path_cek || row.jenis === "galaksion") {
      try {
        await panggilKoneksi({
          row: probe,
          secret: "",
          metode: "GET",
          path: row.jenis === "galaksion" ? "/campaigns" : row.path_cek!,
          query: row.jenis === "galaksion" ? { limit: 1 } : undefined,
          asal: "ui_cek",
          ownerId: user.id,
          skipStatus: true,
          bebasPath: true,
        });
      } catch (err) {
        if (err instanceof AppError && err.code === "SOURCE_AUTH_FAILED") {
          throw new AppError(422, "SOURCE_AUTH_FAILED", "API tujuan menolak kunci.");
        }
        throw err;
      }
    }
    akunEnc = encryptToken(email);
    sandiEnc = encryptToken(password);
    akunHint = hint4(email);
    hint = akunHint;
    status = "valid";
    catatValid = true;
    clearSesi = true;
  } else if (body.kunci != null && row.cara_kunci !== "login") {
    const kunci = cleanKey(body.kunci, row.jenis);
    if (row.jenis === "clickadu" || row.path_cek) {
      const probe = { ...row, kunci_enc: encryptToken(kunci) };
      const path = row.jenis === "clickadu" ? "/v2/client/balance/" : row.path_cek!;
      try {
        await panggilKoneksi({
          row: probe,
          secret: kunci,
          metode: "GET",
          path,
          asal: "ui_cek",
          basis: row.jenis === "clickadu" ? "ssp" : template?.cekBasis,
          ownerId: user.id,
          skipStatus: true,
        });
      } catch (err) {
        if (err instanceof AppError && err.code === "SOURCE_AUTH_FAILED") {
          throw new AppError(422, "SOURCE_AUTH_FAILED", "API tujuan menolak kunci.");
        }
        throw err;
      }
      status = "valid";
      catatValid = true;
    } else {
      status = "belum_dicek";
    }
    enc = encryptToken(kunci);
    hint = tokenHint(kunci);
  }
  let baseUrl = row.base_url;
  let host = row.host;
  let paths = row.path_diizinkan;
  let pathCek = row.path_cek;
  let cara = row.cara_kunci;
  let namaParam = row.nama_param;
  let headers = row.header_tambahan ?? {};
  let batas = row.batas_per_jam;
  if (!locked && body.baseUrl != null) {
    const parsed = assertBaseUrl(String(body.baseUrl));
    await assertPublicHost(parsed.host);
    baseUrl = parsed.baseUrl;
    host = parsed.host;
  }
  if (!locked && body.pathDiizinkan != null) paths = cleanPaths(body.pathDiizinkan);
  if (!locked && body.pathCek !== undefined) {
    pathCek = body.pathCek ? assertSafePath(String(body.pathCek)) : null;
    if (pathCek && paths.length > 0 && !pathMatches(pathCek, paths)) pathRejectedSafe();
  }
  if (!locked && body.caraKunci != null) {
    cara = String(body.caraKunci) as typeof cara;
    if (!["header", "bearer", "query", "login"].includes(cara)) {
      throw new AppError(400, "VALIDATION_ERROR", "Cara kunci tidak valid", { caraKunci: "header, bearer, query, atau login" });
    }
  }
  if (!locked && (body.namaParam != null || cara === "bearer")) {
    namaParam = cara === "bearer" ? "Authorization" : String(body.namaParam ?? namaParam);
  }
  if (!locked && body.headerTambahan != null) headers = assertHeaderMap(body.headerTambahan);
  if (!locked && body.batasPerJam != null) batas = Number(body.batasPerJam);
  try {
    await q(
      `update koneksi_api set nama=$2, folder_id=$3, base_url=$4, host=$5, cara_kunci=$6, nama_param=$7,
        kunci_enc=$8, kunci_hint=$9, path_diizinkan=$10, path_cek=$11, boleh_tulis=$12, header_tambahan=$13::jsonb,
        batas_per_jam=$14, status=$15, akun_enc=$16, akun_hint=$17, sandi_enc=$18,
        aktif_sejak = case when $15 = 'belum_dicek' then null else aktif_sejak end,
        sesi_token_enc=case when $19 then null else sesi_token_enc end,
        sesi_token_hingga=case when $19 then null else sesi_token_hingga end
        where id=$1`,
      [id, nama, folderId, baseUrl, host, cara, namaParam, enc, hint, paths, pathCek, boleh, JSON.stringify(headers), batas, status, akunEnc, akunHint, sandiEnc, clearSesi],
    );
  } catch (err) {
    if (isUnique(err)) throw new AppError(409, "KONEKSI_NAMA_DIPAKAI", "Nama koneksi sudah dipakai.");
    throw err;
  }
  if (catatValid) {
    await terapkanStatus({ jenis: "koneksi", refId: id, status: "valid", kode: null, asal: "manual" });
  }
  return getOne(user, id);
}

function pathRejectedSafe(): never {
  throw new AppError(400, "KONEKSI_PATH_DITOLAK", "Path tidak diizinkan untuk koneksi ini.");
}

export async function deleteKoneksi(user: SessionUser, request: Request, id: string) {
  assertCanWrite(user, request);
  const row = await getRow(user, id);
  if (!row) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
  await q(`delete from koneksi_api where id = $1`, [id]);
}

export async function checkKoneksi(user: SessionUser, id: string, asal: "ui_cek" | "mcp" | "otomatis" = "ui_cek") {
  const row = await getRow(user, id);
  if (!row) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
  if (row.jenis !== "clickadu" && !row.path_cek) {
    throw new AppError(400, "VALIDATION_ERROR", "Path cek belum diisi", { pathCek: "Isi path cek dulu" });
  }
  const riwayat: AsalStatus = asal === "otomatis" ? "otomatis" : "manual";
  if (asal !== "otomatis") {
    const hits = await q<{ n: number }>(
      `select count(*)::int as n from log_panggilan_api
       where owner_id = $1 and asal = 'ui_cek' and waktu > now() - interval '1 hour'`,
      [user.id],
    );
    if ((hits[0]?.n ?? 0) >= 20) {
      const lama = await q<{ awal: Date | null }>(
        `select min(waktu) as awal from log_panggilan_api
         where owner_id = $1 and asal = 'ui_cek' and waktu > now() - interval '1 hour'`,
        [user.id],
      );
      const awal = lama[0]?.awal ? new Date(lama[0].awal) : new Date();
      const ulang = new Date(awal.getTime() + 60 * 60 * 1000);
      throw new AppError(429, "RATE_LIMITED", `Batas 20 cek per jam tercapai. Boleh cek lagi ${formatWib(ulang)} WIB.`);
    }
  }
  let secret: string;
  try {
    secret = decryptToken(row.kunci_enc);
  } catch {
    await terapkanStatus({ jenis: "koneksi", refId: id, status: "error", kode: "TOKEN_INVALID", asal: riwayat });
    throw new AppError(400, "TOKEN_INVALID", "Kunci tidak valid.");
  }
  const template = TEMPLATES[row.jenis];
  try {
    const result = await panggilKoneksi({
      row,
      secret,
      metode: "GET",
      path: row.jenis === "clickadu" ? "/v2/client/balance/" : row.path_cek!,
      query: row.jenis === "galaksion" ? { limit: 1 } : undefined,
      asal,
      basis: row.jenis === "clickadu" ? "ssp" : template?.cekBasis,
      ownerId: user.id,
      bebasPath: row.cara_kunci === "login" ? true : undefined,
    });
    const ok = result.statusHttp >= 200 && result.statusHttp < 300;
    const status = ok ? "valid" : "error";
    const errorTerakhir = ok ? null : sourceErrorLine(result.statusHttp, result.data);
    await terapkanStatus({ jenis: "koneksi", refId: id, status, kode: errorTerakhir, asal: riwayat });
    if (row.jenis === "galaksion") {
      try {
        const { refreshSaldo } = await import("./ads.server");
        await refreshSaldo(user, id, asal === "otomatis" ? "cron" : asal === "mcp" ? "mcp" : "ui_cek");
      } catch {
        /* pesan galat saldo sudah disimpan */
      }
    }
    return { status, dicekPada: new Date().toISOString(), statusHttp: result.statusHttp, errorTerakhir, kode: errorTerakhir };
  } catch (err) {
    if (err instanceof AppError && err.code === "SOURCE_AUTH_FAILED") {
      await terapkanStatus({ jenis: "koneksi", refId: id, status: "kedaluwarsa", kode: "SOURCE_AUTH_FAILED", asal: riwayat });
      if (row.cara_kunci === "login") throw err;
      return { status: "kedaluwarsa" as const, dicekPada: new Date().toISOString(), statusHttp: 401, errorTerakhir: "SOURCE_AUTH_FAILED", kode: "SOURCE_AUTH_FAILED" };
    }
    if (err instanceof AppError && (err.code === "RATE_LIMITED" || err.code === "SOURCE_RATE_LIMITED" || err.code === "SOURCE_TIMEOUT")) {
      if (err.code !== "RATE_LIMITED") {
        await terapkanStatus({ jenis: "koneksi", refId: id, status: "error", kode: err.code, asal: riwayat, ubahStatus: false });
      }
      throw err;
    }
    const kode = err instanceof AppError ? err.code : "SOURCE_UNAVAILABLE";
    if (kode === "SOURCE_UNAVAILABLE" || /^SOURCE_HTTP_5\d\d$/.test(kode)) {
      await q(
        `update koneksi_api set error_terakhir = $2, dicek_pada = now() where id = $1`,
        [id, kode],
      );
      const { catatGalat } = await import("./galat.server");
      await catatGalat({
        sumber: "koneksi",
        refId: id,
        asal: riwayat,
        endpoint: "/cek",
        httpStatus: 503,
        kode,
      });
      if (err instanceof AppError) throw err;
      throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
    }
    await terapkanStatus({ jenis: "koneksi", refId: id, status: "error", kode, asal: riwayat });
    if (err instanceof AppError) throw err;
    throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
  }
}

export async function checkKoneksiAuto(id: string) {
  const rows = await q<{ owner_id: string }>(`select owner_id from koneksi_api where id = $1`, [id]);
  const ownerId = rows[0]?.owner_id;
  if (!ownerId) return { status: "error", kode: "KONEKSI_TIDAK_ADA" };
  const user: SessionUser = { id: ownerId, email: "", name: "", role: "admin" };
  const result = await checkKoneksi(user, id, "otomatis");
  return { status: result.status, kode: result.kode ?? null };
}

export async function setIntervalKoneksi(user: SessionUser, id: string, menit: number | null) {
  if (menit != null && !menitValid(menit)) {
    throw new AppError(400, "VALIDATION_ERROR", "Interval tidak valid", { menit: "15, 30, 60, 120, 360, 720, 1440, atau kosong" });
  }
  const row = await getRow(user, id);
  if (!row) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
  await q(`update koneksi_api set interval_cek_menit = $2 where id = $1`, [id, menit]);
  return getOne(user, id);
}

function isUnique(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && (err as { code?: string }).code === "23505";
}

export async function findKoneksi(user: SessionUser, namaAtauId: string) {
  const owner = ownerClause(user, 2);
  const rows = await q<Listed>(
    `${SELECT} where (k.id::text = $1 or lower(k.nama) = lower($1))${owner.sql.replaceAll("owner_id", "k.owner_id")} limit 1`,
    [namaAtauId, ...owner.params],
  );
  return rows[0] ?? null;
}

export async function logPanggilan(user: SessionUser, query: { limit?: number; sebelum?: string; koneksi?: string }) {
  if (user.role !== "owner" && user.role !== "admin") {
    throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.");
  }
  const limit = query.limit ?? 50;
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError(400, "VALIDATION_ERROR", "Batas baris tidak valid", { limit: "1–100" });
  }
  const params: unknown[] = [];
  let where = "where 1=1";
  if (user.role !== "owner") {
    params.push(user.id);
    where += ` and owner_id = $${params.length}`;
  }
  if (query.koneksi) {
    params.push(query.koneksi);
    where += ` and koneksi_id = $${params.length}`;
  }
  if (query.sebelum) {
    params.push(query.sebelum);
    where += ` and waktu < $${params.length}`;
  }
  params.push(limit);
  const rows = await q<{
    waktu: Date;
    koneksi_id: string | null;
    nama_koneksi: string;
    asal: string;
    metode: string;
    host: string;
    path: string;
    status_http: number | null;
    durasi_ms: number | null;
    kode_error: string | null;
  }>(
    `select waktu, koneksi_id, nama_koneksi, asal, metode, host, path, status_http, durasi_ms, kode_error
     from log_panggilan_api ${where} order by waktu desc limit $${params.length}`,
    params,
  );
  const items = rows.map((row) => ({
    waktu: new Date(row.waktu).toISOString(),
    koneksi: { id: row.koneksi_id, nama: row.nama_koneksi },
    asal: row.asal,
    metode: row.metode,
    hostPath: `${row.host} ${row.path}`,
    statusHttp: row.status_http,
    durasiMs: row.durasi_ms,
    kodeError: row.kode_error,
  }));
  return { items, berikutnya: items.length === limit ? items[items.length - 1]!.waktu : null };
}
