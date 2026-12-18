import { AppError, assertDateRange } from "@/lib/affiliate/config.server";
import { decryptToken } from "@/lib/affiliate/crypto.server";
import { q } from "@/lib/affiliate/db.server";
import type { SessionUser } from "@/lib/affiliate/admin-session.server";
import { AsyncLocalStorage } from "node:async_hooks";
import { assertCanWrite } from "./access.server";
import { panggilKoneksi, type KoneksiRow } from "./engine.server";
import { GALAKSION_PAGE, halamanGalaksion, petaZonaGalaksion, susunQueryGalaksion } from "./galaksion.server";
import { findKoneksi } from "./service.server";

type Stat = {
  tanggal: string;
  kampanyeId: string;
  zonaId: string;
  negara: string;
  tayangan: number;
  klik: number;
  konversi: number;
  spend: number;
  kode: string;
  cpm: number | null;
};

function num(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function asMoney(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const text = value.trim().replace(/[\u2212\u2013\u2014]/g, "-").replace(/\s+/g, "").replace(/^usd/i, "").replace(/usd$/i, "").replace(/^\$/, "");
    if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text);
    return null;
  }
  const rec = asRecord(value);
  if (!rec) return null;
  for (const key of ["amount", "value", "money", "usd", "spent"]) {
    const inner = rec[key];
    if (typeof inner === "number" || typeof inner === "string") return asMoney(inner);
  }
  return null;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function rowsFor(user: SessionUser, sumber: string | string[], koneksi?: string): Promise<KoneksiRow[]> {
  const params: unknown[] = [];
  let sql = `select id, owner_id, folder_id, nama, jenis, base_url, host, cara_kunci, nama_param, kunci_enc, kunci_hint,
    path_diizinkan, path_cek, boleh_tulis, header_tambahan, batas_per_jam, status,
    login_path, token_path, akun_enc, akun_hint, sandi_enc, sesi_token_enc, sesi_token_hingga
    from koneksi_api where jenis in ('clickadu','propellerads','adsterra','hilltopads','galaksion')`;
  if (user.role !== "owner") {
    params.push(user.id);
    sql += ` and owner_id = $${params.length}`;
  }
  const daftar = (Array.isArray(sumber) ? sumber : [sumber]).filter((item) => item && item !== "semua");
  if (!Array.isArray(sumber) && sumber && sumber !== "semua") {
    params.push(sumber);
    sql += ` and jenis = $${params.length}`;
  } else if (daftar.length && Array.isArray(sumber)) {
    params.push(daftar);
    sql += ` and jenis = any($${params.length}::text[])`;
  }
  if (koneksi && koneksi !== "semua") {
    params.push(koneksi);
    sql += ` and (id::text = $${params.length} or lower(nama) = lower($${params.length}))`;
  }
  return q<KoneksiRow>(sql, params);
}

async function saveRange(koneksiId: string, jenis: string, dari: string, sampai: string, items: Stat[]) {
  const merged = mergeStats(items);
  await q(
    `delete from ads_daily_stats where koneksi_id = $1 and tanggal >= $2::date and tanggal <= $3::date`,
    [koneksiId, dari.slice(0, 10), sampai.slice(0, 10)],
  );
  await saveStats(koneksiId, jenis, merged);
}

function jumlahStat(items: Stat[]): { jumlah: number; tayangan: number; biaya: number } {
  const zona = items.filter((item) => item.zonaId);
  const pakai = zona.length ? zona : items;
  const biaya = pakai.reduce((sum, item) => sum + item.spend, 0);
  return {
    jumlah: pakai.length,
    tayangan: pakai.reduce((sum, item) => sum + item.tayangan, 0),
    biaya: Math.round(biaya * 1_000_000) / 1_000_000,
  };
}

async function selaraskanGalaksion(koneksiId: string, dari: string, sampai: string): Promise<void> {
  const ada = await q<{ n: number }>(
    `select count(*)::int as n from tarik_baris_galaksion
     where koneksi_id = $1::uuid and tanggal between $2::date and $3::date`,
    [koneksiId, dari.slice(0, 10), sampai.slice(0, 10)],
  );
  if (!Number(ada[0]?.n)) return;
  await q(
    `delete from ads_daily_stats
     where koneksi_id = $1::uuid and jenis = 'galaksion' and tanggal between $2::date and $3::date`,
    [koneksiId, dari.slice(0, 10), sampai.slice(0, 10)],
  );
  await q(
    `insert into ads_daily_stats
      (koneksi_id, jenis, tanggal, kampanye_id, zona_id, negara, tayangan, klik, konversi, spend, kode_mata_uang, cpm)
     select koneksi_id, 'galaksion', tanggal, kampanye_id, zona_id, '', tayangan, klik, konversi, biaya, 'USD', null
     from tarik_baris_galaksion
     where koneksi_id = $1::uuid and tanggal between $2::date and $3::date
     on conflict (koneksi_id, tanggal, kampanye_id, zona_id, negara)
     do update set tayangan = excluded.tayangan, klik = excluded.klik, konversi = excluded.konversi,
       spend = excluded.spend, kode_mata_uang = excluded.kode_mata_uang, ditarik_at = now()`,
    [koneksiId, dari.slice(0, 10), sampai.slice(0, 10)],
  );
}

function mergeStats(items: Stat[]): Stat[] {
  const map = new Map<string, Stat>();
  for (const item of items) {
    const key = `${item.tanggal}|${item.kampanyeId}|${item.zonaId}|${item.negara}`;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, { ...item });
      continue;
    }
    prev.tayangan += item.tayangan;
    prev.klik += item.klik;
    prev.konversi += item.konversi;
    prev.spend += item.spend;
    if (prev.cpm == null) prev.cpm = item.cpm;
    if (prev.kode === "USD" && item.kode) prev.kode = item.kode;
  }
  return [...map.values()];
}

async function saveStats(koneksiId: string, jenis: string, items: Stat[]) {
  for (const item of items) {
    await q(
      `insert into ads_daily_stats
        (koneksi_id, jenis, tanggal, kampanye_id, zona_id, negara, tayangan, klik, konversi, spend, kode_mata_uang, cpm)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       on conflict (koneksi_id, tanggal, kampanye_id, zona_id, negara)
       do update set tayangan=excluded.tayangan, klik=excluded.klik, konversi=excluded.konversi,
         spend=excluded.spend, kode_mata_uang=excluded.kode_mata_uang, cpm=excluded.cpm, ditarik_at=now()`,
      [koneksiId, jenis, item.tanggal, item.kampanyeId, item.zonaId, item.negara, item.tayangan, item.klik, item.konversi, item.spend, item.kode, item.cpm],
    );
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function unwrap(data: unknown): unknown {
  let cur = data;
  for (let i = 0; i < 2 && typeof cur === "string"; i += 1) {
    const text = cur.trim();
    if (!text || (text[0] !== "{" && text[0] !== "[")) break;
    try {
      cur = JSON.parse(text) as unknown;
    } catch {
      break;
    }
  }
  return cur;
}

function dayOf(rec: Record<string, unknown>, fallback: string): string {
  for (const key of ["date", "day", "dateTime", "datetime", "dateFrom", "date_from", "stat_date", "tanggal"]) {
    const text = dateText(rec[key]);
    if (text) return text;
  }
  const group = rec.groupBy ?? rec.group_by ?? rec.group;
  const grouped = dateText(group);
  if (grouped) return grouped;
  const nested = asRecord(group);
  if (nested) {
    for (const value of Object.values(nested)) {
      const text = dateText(value);
      if (text) return text;
    }
  }
  return fallback.slice(0, 10);
}

function dateText(value: unknown): string | null {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  if (typeof value === "number" && value >= 19700101 && value <= 21001231) {
    const text = String(Math.trunc(value));
    if (/^\d{8}$/.test(text)) return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`;
  }
  return null;
}

function spanDays(dari: string, sampai: string): number {
  const start = Date.parse(`${dari.slice(0, 10)}T00:00:00Z`);
  const end = Date.parse(`${sampai.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 8;
  return Math.floor((end - start) / 86_400_000) + 1;
}

function asRows(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.flatMap((row) => {
      const rec = asRecord(row);
      return rec ? [rec] : [];
    });
  }
  const rec = asRecord(value);
  if (!rec) return [];
  if (rec.impressions != null || rec.impression != null || rec.clicks != null || rec.revenue != null || rec.spent != null || rec.money != null) {
    return [rec];
  }
  const nested: Record<string, unknown>[] = [];
  for (const [key, child] of Object.entries(rec)) {
    const childRec = asRecord(child);
    if (!childRec) continue;
    if (/^\d{4}-\d{2}-\d{2}/.test(key) && childRec.date == null) childRec.date = key.slice(0, 10);
    nested.push(childRec);
  }
  return nested;
}

function collectRows(data: unknown): Record<string, unknown>[] | null {
  const parsed = unwrap(data);
  if (Array.isArray(parsed)) return asRows(parsed);
  const body = asRecord(parsed);
  if (!body) return null;
  for (const key of ["items", "result", "data", "rows", "list", "statistics", "stats"]) {
    const value = unwrap(body[key]);
    if (Array.isArray(value)) return asRows(value);
    const rec = asRecord(value);
    if (!rec) continue;
    const items = unwrap(rec.items);
    if (Array.isArray(items)) return asRows(items);
    const rows = unwrap(rec.rows);
    if (Array.isArray(rows)) return asRows(rows);
    const list = unwrap(rec.list);
    if (Array.isArray(list)) return asRows(list);
  }
  if (body.impressions != null || body.impression != null || body.clicks != null || body.spent != null || body.revenue != null || body.money != null) {
    return [body];
  }
  return null;
}

function rowsOf(data: unknown): Record<string, unknown>[] {
  const parsed = unwrap(data);
  return collectRows(parsed) ?? asRows(parsed);
}

function spendOf(rec: Record<string, unknown>, jenis: string): number {
  if (jenis === "hilltopads") return num(rec.revenue ?? rec.spent ?? rec.money ?? rec.cost);
  if (jenis === "propellerads" || jenis === "galaksion") {
    const money = asMoney(rec.money);
    const spent = asMoney(rec.spent);
    if (money != null) return money;
    if (spent != null) return spent;
    return num(rec.revenue ?? rec.cost);
  }
  return num(rec.spent ?? rec.revenue ?? rec.money ?? rec.cost);
}

function statFrom(rec: Record<string, unknown>, tanggal: string, zonaId: string, jenis = "", kampanyeId = ""): Stat {
  const kodeRaw = rec.currency ?? rec.currencyCode;
  const fromRow = idText(rec.campaignId ?? rec.campaignID ?? rec.campaign_id) || (typeof rec.campaign === "string" || typeof rec.campaign === "number" ? idText(rec.campaign) : "");
  const kampanye = fromRow || kampanyeId;
  const zona = idText(rec.zoneId ?? rec.zoneID ?? rec.zone_id ?? rec.zone ?? rec.placement_id ?? rec.placement) || zonaId;
  return {
    tanggal: dayOf(rec, tanggal),
    kampanyeId: kampanye,
    zonaId: zona,
    negara: String(rec.geo ?? rec.country ?? rec.country_iso ?? ""),
    tayangan: num(rec.impressions ?? rec.impression),
    klik: num(rec.clicks ?? rec.click),
    konversi: num(rec.conversions ?? rec.conversion),
    spend: spendOf(rec, jenis),
    kode: typeof kodeRaw === "string" && kodeRaw.trim() ? kodeRaw.trim().slice(0, 3).toUpperCase() : "USD",
    cpm: rec.cpm == null ? null : num(rec.cpm),
  };
}

function pageCount(data: unknown): number {
  const body = asRecord(unwrap(data));
  const result = asRecord(unwrap(body?.result));
  const raw = result?.totalPages ?? result?.total_pages ?? body?.totalPages ?? body?.total_pages ?? 1;
  const count = Math.floor(num(raw));
  return Math.min(50, Math.max(1, count || 1));
}

function assertHttpOk(statusHttp: number) {
  if (statusHttp >= 400) httpFail(statusHttp);
}

function httpFail(statusHttp: number): never {
  if (statusHttp === 401 || statusHttp === 403) throw new AppError(422, "SOURCE_AUTH_FAILED", "API tujuan menolak kunci.");
  if (statusHttp === 429) throw new AppError(429, "SOURCE_RATE_LIMITED", "API tujuan membatasi permintaan.");
  const err = new AppError(502, `SOURCE_HTTP_${statusHttp}`, "API tujuan tidak bisa dihubungi.");
  (err as AppError & { sourceStatus?: number }).sourceStatus = statusHttp;
  throw err;
}

function pullErrorCode(err: unknown): string {
  if (!(err instanceof AppError)) return "SOURCE_UNAVAILABLE";
  const status = (err as AppError & { sourceStatus?: number }).sourceStatus;
  if (err.code === "SOURCE_UNAVAILABLE" && status != null && status >= 400) return `SOURCE_HTTP_${status}`;
  return err.code;
}

export function mapStats(jenis: string, data: unknown, dari: string): { items: Stat[]; warning?: string } {
  data = unwrap(data);
  if (jenis === "hilltopads") {
    const body = asRecord(data);
    const result = body?.result;
    if (body && typeof body.status === "string" && body.status !== "success" && result == null) {
      throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
    }
    const items: Stat[] = [];
    if (Array.isArray(data)) {
      for (const rec of asRows(data)) items.push(statFrom(rec, dari, "", "hilltopads"));
    } else if (Array.isArray(result)) {
      for (const rec of asRows(result)) items.push(statFrom(rec, dari, "", "hilltopads"));
    } else if (asRecord(result)) {
      for (const [key, rows] of Object.entries(asRecord(result)!)) {
        const isDate = /^\d{4}-\d{2}-\d{2}/.test(key);
        const keyDate = isDate ? key.slice(0, 10) : dari;
        const keyCampaign = isDate ? "" : key;
        for (const rec of asRows(rows)) items.push(statFrom(rec, keyDate, "", "hilltopads", keyCampaign));
      }
      if (items.length === 0 && Object.keys(asRecord(result)!).length > 0) {
        throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
      }
    } else if (body && (body.impressions != null || body.revenue != null || body.spent != null)) {
      items.push(statFrom(body, dari, "", "hilltopads"));
    } else if (body?.status === "success") {
      return { items };
    } else {
      throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
    }
    if (body && typeof body.status === "string" && body.status !== "success" && items.length === 0) {
      throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
    }
    return { items };
  }
  const rows = collectRows(data);
  if (!rows) throw new AppError(502, "SOURCE_UNAVAILABLE", "API tujuan tidak bisa dihubungi.");
  if (jenis === "clickadu") {
    const items = rows.map((rec) => statFrom(rec, dari, "", "clickadu"));
    const body = asRecord(data);
    const totals = asRecord(asRecord(body?.result)?.totals) ?? asRecord(body?.totals);
    let warning: string | undefined;
    if (totals && Math.abs(items.reduce((sum, item) => sum + item.spend, 0) - num(totals.spent)) > 0.01) {
      warning = "SELISIH_SPEND";
    }
    return { items, warning };
  }
  return { items: rows.map((rec) => statFrom(rec, dari, "", jenis)) };
}

function idText(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(Math.trunc(value));
  if (typeof value === "string") {
    const text = value.trim();
    if (!text || text === "undefined" || text === "null") return "";
    return text;
  }
  const rec = asRecord(value);
  if (!rec) return "";
  const nested = rec.id ?? rec.campaignId ?? rec.campaign_id ?? rec.zoneId ?? rec.zone_id ?? rec.value;
  if (nested != null && nested !== value) return idText(nested);
  return "";
}

function eachDay(dari: string, sampai: string): string[] {
  const out: string[] = [];
  let cur = dari.slice(0, 10);
  const end = sampai.slice(0, 10);
  for (let i = 0; i < 400 && cur <= end; i += 1) {
    out.push(cur);
    const [y, m, d] = cur.split("-").map(Number);
    const next = new Date(Date.UTC(y!, (m ?? 1) - 1, (d ?? 1) + 1));
    cur = next.toISOString().slice(0, 10);
  }
  return out;
}

function jeda() {
  return sleep(1000 + Math.floor(Math.random() * 1000));
}

function isHttp4xx(err: unknown): boolean {
  return err instanceof AppError && /^SOURCE_HTTP_4\d\d$/.test(err.code);
}

const ECO_HOSTS = new Set(["ecotrackings.passio.eco", "cps.ecomobi.com", "affiliate.passio.eco"]);

export function isEcomobi(row: { jenis: string; host: string; cara_kunci?: string; nama_param?: string }): boolean {
  return row.jenis === "kustom" && ECO_HOSTS.has(row.host.toLowerCase()) && row.cara_kunci === "query" && row.nama_param === "api_token";
}

type PullAsal = "tarik" | "cron";

let jobDeadline = 0;
const sesiTarik = new AsyncLocalStorage<{ partial: boolean }>();

function tandaiSebagian() {
  const sesi = sesiTarik.getStore();
  if (sesi) sesi.partial = true;
  else return;
}

function sebagian(): boolean {
  return sesiTarik.getStore()?.partial ?? false;
}

function armBudget(deadline?: number) {
  jobDeadline = deadline && deadline > Date.now() ? deadline : Date.now() + 240_000;
}

function nearBudget(headroom = 12_000): boolean {
  return jobDeadline > 0 && Date.now() >= jobDeadline - headroom;
}

function budgetHit(): boolean {
  if (!nearBudget()) return false;
  tandaiSebagian();
  return true;
}

function markTimeout(err: unknown): boolean {
  if (!(err instanceof AppError) || err.code !== "SOURCE_TIMEOUT") return false;
  tandaiSebagian();
  return true;
}

async function pullOne(user: SessionUser, row: KoneksiRow, dari: string, sampai: string, asal: PullAsal = "tarik"): Promise<{ jumlah: number; tayangan?: number; biaya?: number; errorCode?: string; warning?: string }> {
  if (isEcomobi(row)) return pullEcomobi(user, row, dari, sampai, asal);
  let secret = "";
  try {
    secret = decryptToken(row.kunci_enc);
  } catch {
    return { jumlah: 0, errorCode: "TOKEN_INVALID" };
  }
  if (row.cara_kunci === "login" && (!row.akun_enc || !row.sandi_enc)) return { jumlah: 0, errorCode: "TOKEN_INVALID" };
  return sesiTarik.run({ partial: false }, () => tarikIsi(user, row, secret, dari, sampai, asal));
}

async function tarikIsi(user: SessionUser, row: KoneksiRow, secret: string, dari: string, sampai: string, asal: PullAsal): Promise<{ jumlah: number; tayangan?: number; biaya?: number; errorCode?: string; warning?: string }> {
  if (!jobDeadline) armBudget();
  try {
    let daily: Stat[] = [];
    let errorCode: string | undefined;
    try {
      if (!budgetHit()) daily = (await pullDaily(user, row, secret, dari, sampai, asal)).map((item) => ({ ...item, kampanyeId: "", zonaId: "" }));
    } catch (err) {
      errorCode = pullErrorCode(err);
      if (errorCode === "SOURCE_TIMEOUT") tandaiSebagian();
    }
    let zones: Stat[] = [];
    try {
      if (!nearBudget()) zones = (await pullZones(user, row, secret, dari, sampai, asal)).filter((item) => item.kampanyeId && item.zonaId);
    } catch (err) {
      errorCode = pullErrorCode(err);
      if (errorCode === "SOURCE_TIMEOUT") tandaiSebagian();
    }
    if (sebagian()) errorCode = "PARTIAL_TIMEOUT";
    if (daily.length || zones.length) {
      if (sebagian() && zones.length === 0) await saveStats(row.id, row.jenis, mergeStats(daily));
      else await saveRange(row.id, row.jenis, dari, sampai, [...daily, ...zones]);
    }
    if (row.jenis === "galaksion") {
      try {
        await selaraskanGalaksion(row.id, dari, sampai);
      } catch (err) {
        console.error(`selaras galaksion: ${err instanceof Error ? err.message.slice(0, 160) : "galat"}`);
      }
    }
    const ringkas = jumlahStat(zones.length ? zones : daily);
    await ingatKampanye(row, secret, asal, zones);
    return { jumlah: ringkas.jumlah, tayangan: ringkas.tayangan, biaya: ringkas.biaya, errorCode };
  } catch (err) {
    const code = pullErrorCode(err);
    if (code === "SOURCE_AUTH_FAILED") {
      await q(`update koneksi_api set status='kedaluwarsa', error_terakhir='SOURCE_AUTH_FAILED', dicek_pada=now() where id=$1`, [row.id]);
    }
    return { jumlah: 0, errorCode: code };
  }
}

async function ingatKampanye(row: KoneksiRow, secret: string, asal: PullAsal, zones: Stat[]) {
  const dariZona = zones
    .map((item) => item.kampanyeId)
    .filter(Boolean)
    .map((id) => ({ id, nama: id }));
  if (dariZona.length) await simpanMetaKampanye(row.id, dariZona);
  try {
    await tarikDaftarKampanye({ id: row.owner_id, email: "", name: "", role: "owner" }, row, secret, asal);
  } catch (err) {
    console.error(`daftar kampanye ${row.jenis}: ${err instanceof Error ? err.message.slice(0, 160) : "galat"}`);
  }
}

async function tarikDaftarKampanye(user: SessionUser, row: KoneksiRow, secret: string, asal: PullAsal) {
  const path = row.jenis === "clickadu"
    ? "/v2/campaigns/"
    : row.jenis === "adsterra"
      ? "/campaigns.json"
      : row.jenis === "propellerads"
        ? "/adv/campaigns"
        : row.jenis === "galaksion"
          ? "/campaigns"
          : "";
  if (!path) return;
  let page = 1;
  let total = 1;
  const semua: Array<{ id: string; nama: string }> = [];
  while (page <= total && page <= 10) {
    const result = await panggilKoneksi({
      row, secret, metode: "GET", path, asal, ownerId: user.id, bebasPath: true,
      basis: row.jenis === "clickadu" ? "adv" : undefined,
      query: row.jenis === "adsterra" ? undefined : { limit: 100, page },
    });
    assertHttpOk(result.statusHttp);
    total = row.jenis === "adsterra" ? 1 : pageCount(result.data);
    semua.push(...bacaDaftarKampanye(result.data));
    if (row.jenis === "adsterra" || semua.length === 0) break;
    page += 1;
  }
  await simpanMetaKampanye(row.id, semua);
}

function teksNama(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") {
    const teks = String(value).trim();
    return teks;
  }
  const rec = asRecord(value);
  if (!rec) return "";
  return teksNama(rec.name ?? rec.title ?? rec.alias ?? rec.campaign_name ?? rec.campaignName);
}

function bacaDaftarKampanye(data: unknown): Array<{ id: string; nama: string }> {
  const rows = collectRows(data) ?? rowsOf(data);
  const out: Array<{ id: string; nama: string }> = [];
  for (const rec of rows) {
    const id = idText(rec.id ?? rec.campaign_id ?? rec.campaignId);
    if (!id) continue;
    const nama = teksNama(rec.name ?? rec.title ?? rec.alias ?? rec.campaign_name ?? rec.campaignName ?? rec.campaign) || id;
    out.push({ id, nama });
  }
  return out;
}

async function simpanMetaKampanye(koneksiId: string, items: Array<{ id: string; nama: string }>) {
  const unik = new Map<string, string>();
  for (const item of items) {
    if (!item.id) continue;
    const lama = unik.get(item.id);
    if (!lama || lama === item.id) unik.set(item.id, item.nama || item.id);
  }
  for (const [id, nama] of unik) {
    await q(
      `insert into ads_campaign_meta (koneksi_id, kampanye_id, nama)
       values ($1, $2, $3)
       on conflict (koneksi_id, kampanye_id) do update
         set nama = case
           when excluded.nama <> '' and excluded.nama <> ads_campaign_meta.kampanye_id then excluded.nama
           when ads_campaign_meta.nama = ads_campaign_meta.kampanye_id then excluded.nama
           else ads_campaign_meta.nama
         end,
             diperbarui_at = now()`,
      [koneksiId, id, nama],
    );
  }
}

export async function lengkapiKampanye(user: SessionUser, namaAkun: string[], dari: string, sampai: string) {
  assertDateRange(dari, sampai);
  const akun = [];
  for (const cari of namaAkun) {
    const rows = await rowsFor(user, "semua", cari);
    const row = rows.find((item) => item.nama.toLowerCase() === cari.toLowerCase());
    if (!row) continue;
    if (row.jenis === "clickadu" || row.jenis === "adsterra" || row.jenis === "propellerads" || row.jenis === "galaksion" || row.jenis === "hilltopads") {
      try {
        const secret = decryptToken(row.kunci_enc);
        await tarikDaftarKampanye(user, row, secret, "tarik");
      } catch (err) {
        console.error(`lengkapi kampanye: ${err instanceof Error ? err.message.slice(0, 160) : "galat"}`);
      }
    }
    const kampanye = await kampanyeAkun([row.id], dari, sampai);
    akun.push({
      nama: row.nama,
      kampanye: kampanye.filter((item) => item.koneksi === row.nama).map(({ id, nama, tayangan, biaya }) => ({ id, nama, tayangan, biaya })),
    });
  }
  return { akun };
}

async function pullDaily(user: SessionUser, row: KoneksiRow, secret: string, dari: string, sampai: string, asal: PullAsal): Promise<Stat[]> {
  if (row.jenis === "galaksion") return galaksionDaily(user, row, secret, dari, sampai, asal);
  if (row.jenis === "hilltopads") {
    const result = await panggilKoneksi({
      row, secret, metode: "GET", path: "/advertiser/listStats", asal, ownerId: user.id, bebasPath: true,
      query: { date: dari, date2: sampai, group: "date" },
    });
    assertHttpOk(result.statusHttp);
    return mapStats(row.jenis, result.data, dari).items;
  }
  if (row.jenis === "adsterra") {
    const result = await panggilKoneksi({
      row, secret, metode: "GET", path: "/stats.json", asal, ownerId: user.id, bebasPath: true,
      query: { start_date: dari, finish_date: sampai, group_by: "date", timezone: "GMT+07:00" },
    });
    assertHttpOk(result.statusHttp);
    return mapStats(row.jenis, result.data, dari).items;
  }
  if (row.jenis === "clickadu") {
    let page = 1;
    let totalPages = 1;
    const items: Stat[] = [];
    while (page <= totalPages && page <= 50) {
      if (budgetHit()) break;
      const query: Record<string, string | number> = { groupBy: "date", timezone: "Asia/Jakarta", dateFrom: dari, dateTo: sampai, limit: 1000, page };
      try {
        const result = await panggilKoneksi({
          row, secret, metode: "GET", path: "/v1.0/api/client/statistics/", asal, ownerId: user.id, basis: "adv", bebasPath: true, query,
        });
        assertHttpOk(result.statusHttp);
        totalPages = pageCount(result.data);
        items.push(...mapStats(row.jenis, result.data, dari).items);
      } catch (err) {
        if (markTimeout(err)) break;
        throw err;
      }
      page += 1;
      if (page <= totalPages) await jeda();
    }
    return items;
  }
  const items: Stat[] = [];
  for (const day of eachDay(dari, sampai)) {
    if (budgetHit()) break;
    const body: Record<string, unknown> = {
      group_by: ["campaign_id"],
      day_from: `${day} 00:00:00`,
      day_to: `${day} 23:59:59`,
      tz: "+0700",
    };
    try {
      const result = await panggilKoneksi({
        row, secret, metode: "POST", path: "/adv/statistics", asal, ownerId: user.id, bebasPath: true, body,
      });
      assertHttpOk(result.statusHttp);
      items.push(...mapStats(row.jenis, result.data, day).items.map((item) => ({ ...item, tanggal: day })));
    } catch (err) {
      if (markTimeout(err)) break;
      throw err;
    }
    await jeda();
  }
  return items;
}

async function galaksionDaily(user: SessionUser, row: KoneksiRow, secret: string, dari: string, sampai: string, asal: PullAsal): Promise<Stat[]> {
  const out: Stat[] = [];
  const days = eachDay(dari, sampai);
  for (const day of days) {
    if (budgetHit()) break;
    const rows = await galaksionStats(user, row, secret, asal, susunQueryGalaksion(day, false));
    for (const rec of rows) {
      const item = statFrom(rec, day, "", "galaksion");
      item.tanggal = day;
      item.kampanyeId = "";
      item.zonaId = "";
      out.push(item);
    }
    if (day !== days[days.length - 1]) await jeda();
  }
  return out;
}

async function pullZones(user: SessionUser, row: KoneksiRow, secret: string, dari: string, sampai: string, asal: PullAsal): Promise<Stat[]> {
  if (row.jenis === "clickadu") return zonesClickadu(user, row, secret, dari, sampai, asal);
  if (row.jenis === "propellerads") return zonesPropeller(user, row, secret, dari, sampai, asal);
  if (row.jenis === "hilltopads") return zonesHilltop(user, row, secret, dari, sampai, asal);
  if (row.jenis === "adsterra") return zonesAdsterra(user, row, secret, dari, sampai, asal);
  if (row.jenis === "galaksion") return zonesGalaksion(user, row, secret, dari, sampai, asal);
  return [];
}

async function zonesClickadu(user: SessionUser, row: KoneksiRow, secret: string, dari: string, sampai: string, asal: PullAsal): Promise<Stat[]> {
  const camps = await clickaduRows(user, row, secret, asal, { dateFrom: dari, dateTill: sampai, groupBy: "campaignId", timezone: "Asia/Jakarta" });
  const ids = [...new Set(camps.map((rec) => idText(rec.campaignId ?? rec.campaignID ?? rec.campaign_id ?? rec.id)).filter(Boolean))];
  const out: Stat[] = [];
  for (const id of ids) {
    if (budgetHit()) break;
    let zones: Record<string, unknown>[] = [];
    try {
      zones = await clickaduRows(user, row, secret, asal, {
        dateFrom: dari, dateTill: sampai, groupBy: "zone", campaignId: id, timezone: "Asia/Jakarta",
      });
    } catch (err) {
      if (markTimeout(err)) break;
      throw err;
    }
    for (const rec of zones) {
      const item = statFrom(rec, dari, "", "clickadu", id);
      item.kampanyeId = idText(rec.campaignId ?? rec.campaignID ?? rec.campaign_id) || id;
      item.zonaId = idText(rec.zone ?? rec.zoneId ?? rec.zone_id) || item.zonaId;
      if (item.kampanyeId && item.zonaId) out.push(item);
    }
  }
  return out;
}

async function clickaduRows(user: SessionUser, row: KoneksiRow, secret: string, asal: PullAsal, query: Record<string, string | number>): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = [];
  let page = 1;
  let total = 1;
  while (page <= total && page <= 50) {
    if (budgetHit()) break;
    try {
      const result = await panggilKoneksi({
        row, secret, metode: "GET", path: "/v1.0/api/client/statistics/", asal, ownerId: user.id, basis: "adv", bebasPath: true,
        query: { ...query, limit: 1000, page },
      });
      assertHttpOk(result.statusHttp);
      total = pageCount(result.data);
      rows.push(...(collectRows(result.data) ?? []));
    } catch (err) {
      if (markTimeout(err)) break;
      throw err;
    }
    page += 1;
    if (page <= total) await jeda();
  }
  return rows;
}

async function zonesPropeller(user: SessionUser, row: KoneksiRow, secret: string, dari: string, sampai: string, asal: PullAsal): Promise<Stat[]> {
  const out: Stat[] = [];
  for (const day of eachDay(dari, sampai)) {
    if (budgetHit()) break;
    const span = { day_from: `${day} 00:00:00`, day_to: `${day} 23:59:59`, tz: "+0700" };
    try {
      const result = await panggilKoneksi({
        row, secret, metode: "POST", path: "/adv/statistics", asal, ownerId: user.id, bebasPath: true,
        body: { ...span, group_by: ["campaign_id", "zone_id"] },
      });
      assertHttpOk(result.statusHttp);
      for (const rec of collectRows(result.data) ?? []) {
        const item = statFrom(rec, day, "", "propellerads");
        item.tanggal = day;
        item.kampanyeId = idText(rec.campaign_id ?? rec.campaignId) || item.kampanyeId;
        item.zonaId = idText(rec.zone_id ?? rec.zoneId) || item.zonaId;
        if (item.kampanyeId && item.zonaId) out.push(item);
      }
    } catch (err) {
      if (err instanceof AppError && err.code === "SOURCE_TIMEOUT") {
        tandaiSebagian();
        break;
      }
      if (!isHttp4xx(err)) throw err;
      const listed = await panggilKoneksi({
        row, secret, metode: "POST", path: "/adv/statistics", asal, ownerId: user.id, bebasPath: true,
        body: { ...span, group_by: ["campaign_id"] },
      });
      assertHttpOk(listed.statusHttp);
      const ids = [...new Set((collectRows(listed.data) ?? []).map((rec) => idText(rec.campaign_id ?? rec.campaignId)).filter(Boolean))];
      for (const id of ids) {
        if (budgetHit()) break;
        await jeda();
        const alt = await panggilKoneksi({
          row, secret, metode: "POST", path: "/adv/statistics", asal, ownerId: user.id, bebasPath: true,
          body: { ...span, group_by: ["zone_id"], campaign_id: [/^\d+$/.test(id) ? Number(id) : id] },
        });
        assertHttpOk(alt.statusHttp);
        for (const rec of collectRows(alt.data) ?? []) {
          const item = statFrom(rec, day, "", "propellerads", id);
          item.tanggal = day;
          item.kampanyeId = idText(rec.campaign_id ?? rec.campaignId) || id;
          item.zonaId = idText(rec.zone_id ?? rec.zoneId) || item.zonaId;
          if (item.kampanyeId && item.zonaId) out.push(item);
        }
      }
    }
    await jeda();
  }
  return out;
}

async function zonesHilltop(user: SessionUser, row: KoneksiRow, secret: string, dari: string, sampai: string, asal: PullAsal): Promise<Stat[]> {
  const out: Stat[] = [];
  for (const day of eachDay(dari, sampai)) {
    if (budgetHit()) break;
    let ids: string[] = [];
    try {
      const listed = await panggilKoneksi({
        row, secret, metode: "GET", path: "/advertiser/listStats", asal, ownerId: user.id, bebasPath: true,
        query: { date: day, date2: day, group: "campaignId" },
      });
      assertHttpOk(listed.statusHttp);
      ids = hilltopKeys(listed.data);
    } catch (err) {
      if (markTimeout(err)) return out;
      throw err;
    }
    for (const id of ids) {
      if (budgetHit()) break;
      await jeda();
      try {
        const zones = await panggilKoneksi({
          row, secret, metode: "GET", path: "/advertiser/listStats", asal, ownerId: user.id, bebasPath: true,
          query: { date: day, date2: day, group: "zoneId", campaignId: id },
        });
        assertHttpOk(zones.statusHttp);
        out.push(...mapHilltopZones(zones.data, day, id));
      } catch (err) {
        if (markTimeout(err)) return out;
        throw err;
      }
    }
    await jeda();
  }
  return out;
}

function metaKey(key: string): boolean {
  return /^(status|message|success|error|errors|total|totals|summary|currency|count)$/i.test(key);
}

function hilltopList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return asRows(raw);
  const rec = asRecord(raw);
  if (!rec) return [];
  if (rec.impressions != null || rec.impression != null || rec.revenue != null || rec.spent != null || rec.money != null || rec.clicks != null) {
    return [rec];
  }
  const nested: Record<string, unknown>[] = [];
  for (const child of Object.values(rec)) {
    const un = unwrap(child);
    if (Array.isArray(un)) nested.push(...asRows(un));
    else {
      const childRec = asRecord(un);
      if (childRec) nested.push(childRec);
    }
  }
  return nested;
}

function hilltopKeys(data: unknown): string[] {
  const body = asRecord(unwrap(data));
  const result = asRecord(unwrap(body?.result));
  if (result) {
    return Object.keys(result).filter((key) => key && !metaKey(key) && !/^\d{4}-\d{2}-\d{2}/.test(key));
  }
  return [...new Set((collectRows(data) ?? []).map((rec) => idText(rec.campaignId ?? rec.campaignID ?? rec.id)).filter(Boolean))];
}

function mapHilltopZones(data: unknown, day: string, kampanyeId: string): Stat[] {
  const body = asRecord(unwrap(data));
  const result = unwrap(body?.result ?? unwrap(data));
  const obj = asRecord(result);
  const out: Stat[] = [];
  if (!obj) {
    for (const rec of asRows(result)) {
      const item = statFrom(rec, day, "", "hilltopads", kampanyeId);
      item.tanggal = day;
      item.kampanyeId = item.kampanyeId || kampanyeId;
      if (item.kampanyeId && item.zonaId) out.push(item);
    }
    return out;
  }
  for (const [key, value] of Object.entries(obj)) {
    if (metaKey(key)) continue;
    const raw = unwrap(value);
    const list = hilltopList(raw);
    if (!list.length) continue;
    let tayangan = 0;
    let klik = 0;
    let konversi = 0;
    let spend = 0;
    let kode = "USD";
    for (const rec of list) {
      tayangan += num(rec.impressions ?? rec.impression);
      klik += num(rec.clicks ?? rec.click);
      konversi += num(rec.conversions ?? rec.conversion);
      spend += num(rec.revenue ?? rec.spent ?? rec.money ?? rec.cost);
      const cur = idText(rec.currency ?? rec.currencyCode);
      if (/^[A-Za-z]{3}$/.test(cur)) kode = cur.toUpperCase();
    }
    out.push({
      tanggal: day,
      kampanyeId,
      zonaId: key,
      negara: "",
      tayangan,
      klik,
      konversi,
      spend,
      kode,
      cpm: null,
    });
  }
  return out.filter((item) => item.kampanyeId && item.zonaId);
}

async function zonesAdsterra(user: SessionUser, row: KoneksiRow, secret: string, dari: string, sampai: string, asal: PullAsal): Promise<Stat[]> {
  const ids = await adsterraCampaigns(user, row, secret, dari, sampai, asal);
  const out: Stat[] = [];
  for (const id of ids) {
    if (budgetHit()) break;
    try {
      const result = await panggilKoneksi({
        row, secret, metode: "GET", path: "/stats.json", asal, ownerId: user.id, bebasPath: true,
        query: {
          start_date: dari,
          finish_date: sampai,
          "group_by[]": ["date", "placement"],
          campaign: id,
          timezone: "GMT+07:00",
        },
      });
      assertHttpOk(result.statusHttp);
      for (const rec of collectRows(result.data) ?? []) {
        const item = statFrom(rec, dari, "", "adsterra", id);
        item.tanggal = dayOf(rec, dari);
        item.kampanyeId = id;
        item.zonaId = idText(rec.placement ?? rec.placement_id) || item.zonaId;
        if (item.kampanyeId && item.zonaId) out.push(item);
      }
    } catch (err) {
      if (markTimeout(err)) break;
      throw err;
    }
  }
  return out;
}

async function adsterraCampaigns(user: SessionUser, row: KoneksiRow, secret: string, dari: string, sampai: string, asal: PullAsal): Promise<string[]> {
  const result = await panggilKoneksi({
    row, secret, metode: "GET", path: "/stats.json", asal, ownerId: user.id, bebasPath: true,
    query: { start_date: dari, finish_date: sampai, group_by: "campaign", timezone: "GMT+07:00" },
  });
  assertHttpOk(result.statusHttp);
  return [...new Set((collectRows(result.data) ?? []).map((rec) => idText(rec.campaign ?? rec.campaign_id ?? rec.id)).filter(Boolean))];
}

async function zonesGalaksion(user: SessionUser, row: KoneksiRow, secret: string, dari: string, sampai: string, asal: PullAsal): Promise<Stat[]> {
  const out: Stat[] = [];
  const days = eachDay(dari, sampai);
  for (const day of days) {
    if (budgetHit()) break;
    const rows = await galaksionStats(user, row, secret, asal, susunQueryGalaksion(day, true));
    const peta = petaZonaGalaksion(rows, day);
    const { simpanBarisGalaksion } = await import("@/lib/affiliate/baris.server");
    await simpanBarisGalaksion(row.id, peta);
    out.push(...peta);
    if (day !== days[days.length - 1]) await jeda();
  }
  return out;
}

async function galaksionStats(
  user: SessionUser,
  row: KoneksiRow,
  secret: string,
  asal: PullAsal,
  query: Record<string, string>,
): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = [];
  let offset = 0;
  for (let hop = 0; hop < 40; hop += 1) {
    if (budgetHit()) break;
    try {
      const result = await panggilKoneksi({
        row, secret, metode: "GET", path: "/statistics", asal, ownerId: user.id, bebasPath: true,
        query: { ...query, limit: GALAKSION_PAGE, offset },
      });
      assertHttpOk(result.statusHttp);
      const halaman = halamanGalaksion(result.data, GALAKSION_PAGE);
      out.push(...halaman.rows);
      if (!halaman.lanjut) break;
      offset += halaman.rows.length;
    } catch (err) {
      if (markTimeout(err)) break;
      throw err;
    }
    await jeda();
  }
  return out;
}

type HasilItem = {
  id?: string;
  koneksi: string;
  status: string;
  jumlahBaris: number;
  errorCode?: string;
  tayangan?: number;
  biaya?: number;
  pesan?: string;
};

function parseHasil(value: unknown): HasilItem[] {
  if (Array.isArray(value)) return value as HasilItem[];
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? (parsed as HasilItem[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function dayText(value: string | Date): string {
  if (typeof value === "string") return value.slice(0, 10);
  const y = value.getFullYear();
  const m = String(value.getMonth() + 1).padStart(2, "0");
  const d = String(value.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function finishStatus(hasil: HasilItem[]): "selesai" | "sebagian" | "gagal" {
  if (hasil.length === 0) return "gagal";
  return hasil.some((item) => item.status === "gagal" || item.errorCode) ? "sebagian" : "selesai";
}

type JobRow = {
  id: string;
  owner_id: string;
  jenis: string;
  koneksi_ids: string[];
  dari: string | Date;
  sampai: string | Date;
  status: string;
  hasil: unknown;
};

async function namesFor(ids: string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const rows = await q<{ id: string; nama: string }>(
    `select id::text as id, nama from koneksi_api where id = any($1::uuid[])`,
    [ids],
  );
  return new Map(rows.map((row) => [row.id, row.nama]));
}

async function rowById(id: string): Promise<KoneksiRow | null> {
  const rows = await q<KoneksiRow>(
    `select id, owner_id, folder_id, nama, jenis, base_url, host, cara_kunci, nama_param, kunci_enc, kunci_hint,
      path_diizinkan, path_cek, boleh_tulis, header_tambahan, batas_per_jam, status,
      login_path, token_path, akun_enc, akun_hint, sandi_enc, sesi_token_enc, sesi_token_hingga
     from koneksi_api where id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

async function ringkasTersimpan(id: string, dari: string, sampai: string): Promise<{ jumlah: number; tayangan: number; biaya: number }> {
  const zona = await q<{ jumlah: number; tayangan: string; biaya: string }>(
    `select count(*)::int as jumlah, coalesce(sum(tayangan),0)::text as tayangan, coalesce(sum(spend),0)::text as biaya
     from ads_daily_stats
     where koneksi_id = $1::uuid and tanggal between $2::date and $3::date and zona_id <> ''`,
    [id, dari, sampai],
  );
  const awal = zona[0];
  if (Number(awal?.jumlah)) {
    return { jumlah: Number(awal!.jumlah), tayangan: Number(awal!.tayangan) || 0, biaya: Number(awal!.biaya) || 0 };
  }
  const semua = await q<{ jumlah: number; tayangan: string; biaya: string }>(
    `select count(*)::int as jumlah, coalesce(sum(tayangan),0)::text as tayangan, coalesce(sum(spend),0)::text as biaya
     from ads_daily_stats
     where koneksi_id = $1::uuid and tanggal between $2::date and $3::date`,
    [id, dari, sampai],
  );
  const row = semua[0];
  return { jumlah: Number(row?.jumlah) || 0, tayangan: Number(row?.tayangan) || 0, biaya: Number(row?.biaya) || 0 };
}

export const JOB_TIMEOUT_MENIT = 20;

async function timeoutJob(jobId: string): Promise<boolean> {
  const rows = await q<JobRow & { hasil: unknown }>(
    `select id, owner_id, koneksi_ids, dari::text as dari, sampai::text as sampai, status, hasil
     from pull_jobs_iklan
     where id = $1 and status in ('antri','jalan')
       and coalesce(progress_at, started_at) < now() - interval '20 minutes'`,
    [jobId],
  );
  const job = rows[0];
  if (!job) return false;
  const dari = dayText(job.dari);
  const sampai = dayText(job.sampai);
  const names = await namesFor(job.koneksi_ids ?? []);
  const hasil: HasilItem[] = [];
  for (const id of job.koneksi_ids ?? []) {
    const stat = await ringkasTersimpan(String(id), dari, sampai);
    if (stat.jumlah > 0) {
      hasil.push({
        koneksi: names.get(String(id)) ?? String(id),
        status: "selesai",
        jumlahBaris: stat.jumlah,
        tayangan: stat.tayangan,
        biaya: stat.biaya,
      });
    } else {
      hasil.push({
        koneksi: names.get(String(id)) ?? String(id),
        status: "gagal",
        jumlahBaris: 0,
        errorCode: "JOB_TIMEOUT",
        pesan: "gagal: timeout",
      });
    }
  }
  if (!hasil.length) hasil.push({ koneksi: "", status: "gagal", jumlahBaris: 0, errorCode: "JOB_TIMEOUT", pesan: "gagal: timeout" });
  const status = hasil.every((item) => item.status === "selesai") ? "selesai" : hasil.every((item) => item.status === "gagal") ? "gagal" : "sebagian";
  const updated = await q<{ id: string }>(
    `update pull_jobs_iklan
     set status=$2, hasil=$3::jsonb, finished_at=now(), locked_at=null
     where id=$1 and status in ('antri','jalan')
     returning id`,
    [jobId, status, JSON.stringify(hasil)],
  );
  return Boolean(updated[0]);
}

async function expireStaleJobs(ownerId: string) {
  const rows = await q<{ id: string }>(
    `select id from pull_jobs_iklan
     where owner_id = $1 and status in ('antri','jalan')
       and coalesce(progress_at, started_at) < now() - interval '20 minutes'`,
    [ownerId],
  );
  for (const row of rows) await timeoutJob(row.id);
}

async function readJob(jobId: string): Promise<(JobRow & { hasil: HasilItem[] }) | null> {
  const rows = await q<JobRow>(
    `select id, owner_id, koneksi_ids, dari::text as dari, sampai::text as sampai, status, hasil
     from pull_jobs_iklan where id = $1`,
    [jobId],
  );
  const row = rows[0];
  if (!row) return null;
  return { ...row, hasil: parseHasil(row.hasil) };
}

export async function startTarik(user: SessionUser, sumber: string | string[], koneksi: string | undefined, dari: string, sampai: string, request?: Request) {
  assertDateRange(dari, sampai);
  const allowed = ["clickadu", "propellerads", "adsterra", "hilltopads", "galaksion", "semua"];
  const daftar = (Array.isArray(sumber) ? sumber : [sumber]).filter(Boolean);
  if (!daftar.length || daftar.some((item) => !allowed.includes(item))) throw new AppError(400, "VALIDATION_ERROR", "Sumber tidak valid", { sumber: "Template iklan" });
  await expireStaleJobs(user.id);
  const active = await q<{ id: string }>(
    `select id from pull_jobs_iklan where owner_id = $1 and status in ('antri','jalan') limit 1`,
    [user.id],
  );
  if (active[0]) throw new AppError(409, "PULL_RUNNING", "Penarikan masih berjalan, tunggu selesai.");
  const targets = await rowsFor(user, daftar.includes("semua") ? "semua" : daftar, koneksi);
  const ids = targets.map((row) => row.id);
  const jenisJob = daftar.includes("semua") ? "semua" : daftar.join(",");
  const created = await q<{ id: string }>(
    `insert into pull_jobs_iklan (owner_id, jenis, koneksi_ids, dari, sampai, status, started_at)
     values ($1,$2,$3,$4,$5,'antri', now()) returning id`,
    [user.id, jenisJob, ids, dari, sampai],
  );
  const jobId = created[0]!.id;
  if (ids.length === 0) {
    await q(`update pull_jobs_iklan set status='gagal', hasil='[]'::jsonb, finished_at=now() where id=$1`, [jobId]);
    return { jobId };
  }
  lanjutIklan(user, jobId, request);
  return { jobId };
}

export async function ulangIklan(user: SessionUser, nama: string, dari: string, sampai: string, request?: Request) {
  const cari = nama.trim();
  if (!cari) throw new AppError(400, "VALIDATION_ERROR", "Pilih pengiklan yang gagal.");
  const rows = await rowsFor(user, "semua", cari);
  const row = rows.find((item) => item.nama.toLowerCase() === cari.toLowerCase());
  if (!row) throw new AppError(404, "NOT_FOUND", "Pengiklan tidak ditemukan.");
  return startTarik(user, row.jenis, row.id, dari, sampai, request);
}

const iklanAktif = new Set<string>();

function lanjutIklan(user: SessionUser, jobId: string, request?: Request) {
  if (iklanAktif.has(jobId)) return;
  iklanAktif.add(jobId);
  const kerja = (async () => {
    try {
      for (let putaran = 0; putaran < 8; putaran++) {
        await advanceAll(user, jobId);
        const job = await readJob(jobId);
        if (!job || (job.status !== "antri" && job.status !== "jalan")) return;
        await sleep(1000);
      }
    } catch (err) {
      console.error(`lanjut iklan: ${err instanceof Error ? err.message.slice(0, 160) : "galat"}`);
    } finally {
      iklanAktif.delete(jobId);
    }
  })();
  keepAlive(request, kerja);
}

async function advanceAll(user: SessionUser, jobId: string) {
  const deadline = Date.now() + 20 * 60_000;
  jobDeadline = deadline;
  for (let i = 0; i < 4; i += 1) {
    const view = await advanceOne(user, jobId, { deadline });
    if (!view.advanced) return;
    if (view.status !== "jalan" && view.status !== "antri") return;
  }
}

async function advanceOne(user: SessionUser, jobId: string, opts?: { deadline?: number }): Promise<{ status: string; hasil: HasilItem[]; advanced: boolean }> {
  const seen = await q<{ owner_id: string; status: string }>(
    `select owner_id, status from pull_jobs_iklan where id = $1`,
    [jobId],
  );
  const head = seen[0];
  if (!head || (user.role !== "owner" && head.owner_id !== user.id)) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
  if (head.status !== "antri" && head.status !== "jalan") {
    const done = await readJob(jobId);
    return { status: done?.status ?? head.status, hasil: done?.hasil ?? [], advanced: false };
  }
  if (await timeoutJob(jobId)) {
    const done = await readJob(jobId);
    return { status: done?.status ?? "gagal", hasil: done?.hasil ?? [], advanced: false };
  }
  const claimed = await q<JobRow>(
    `update pull_jobs_iklan
     set locked_at = now(), status = 'jalan', started_at = coalesce(started_at, now()), progress_at = now()
     where id = $1 and status in ('antri','jalan')
       and (locked_at is null or locked_at < now() - interval '45 seconds')
     returning id, owner_id, jenis, koneksi_ids, dari::text as dari, sampai::text as sampai, status, hasil`,
    [jobId],
  );
  const job = claimed[0];
  if (!job) {
    const current = await readJob(jobId);
    return { status: current?.status ?? "jalan", hasil: current?.hasil ?? [], advanced: false };
  }
  const hasil = parseHasil(job.hasil);
  const ids = (job.koneksi_ids ?? []).map(String);
  const nama = await namesFor(ids);
  const selesai = new Set(hasil.map((item) => item.id).filter((id): id is string => Boolean(id)));
  for (const item of hasil) {
    if (item.id) continue;
    const ketemu = ids.find((id) => nama.get(id) === item.koneksi);
    if (ketemu) selesai.add(ketemu);
  }
  const pending = ids.filter((id) => !selesai.has(id));
  if (!pending.length) {
    const status = finishStatus(hasil);
    await q(
      `update pull_jobs_iklan set status=$2, hasil=$3::jsonb, finished_at=now(), locked_at=null, progress_at=now()
       where id=$1 and status in ('antri','jalan')`,
      [jobId, status, JSON.stringify(hasil)],
    );
    return { status, hasil, advanced: false };
  }
  jobDeadline = opts?.deadline ?? Date.now() + 20 * 60_000;
  const actor: SessionUser = { id: job.owner_id, email: user.email, name: user.name, role: "owner" };
  const asal = job.jenis === "cron" ? "cron" : "tarik";
  const beat = setInterval(() => {
    void q(
      `update pull_jobs_iklan set locked_at = now(), progress_at = now() where id = $1 and status in ('antri','jalan')`,
      [jobId],
    ).catch(() => undefined);
  }, 15000);
  try {
    await Promise.all(pending.map(async (id) => {
      const entry = await tarikKoneksi(actor, id, dayText(job.dari), dayText(job.sampai), asal);
      await simpanSatu(jobId, ids.length, entry);
    }));
  } finally {
    clearInterval(beat);
  }
  const current = await readJob(jobId);
  const akhir = current?.hasil ?? hasil;
  const status = current?.status ?? (akhir.length >= ids.length ? finishStatus(akhir) : "jalan");
  return { status, hasil: akhir, advanced: true };
}

async function tarikKoneksi(actor: SessionUser, id: string, dari: string, sampai: string, asal: "tarik" | "cron"): Promise<HasilItem> {
  try {
    const row = await rowById(id);
    if (!row) return { id, koneksi: id, status: "gagal", jumlahBaris: 0, errorCode: "KONEKSI_TIDAK_ADA" };
    const pulled = await pullOne(actor, row, dari, sampai, asal);
    if (!isEcomobi(row)) {
      try {
        await refreshSaldo(actor, row.id, asal);
      } catch {
        /* saldo gagal tidak mengganti hasil statistik */
      }
    }
    const adaData = pulled.jumlah > 0 && (!pulled.errorCode || pulled.errorCode === "PARTIAL_TIMEOUT");
    return {
      id: row.id,
      koneksi: row.nama,
      status: adaData ? "selesai" : pulled.errorCode ? "gagal" : "selesai",
      jumlahBaris: pulled.jumlah,
      tayangan: pulled.tayangan,
      biaya: pulled.biaya,
      ...(pulled.errorCode && !adaData ? { errorCode: pulled.errorCode, pesan: pulled.errorCode } : {}),
    };
  } catch (err) {
    const code = err instanceof AppError ? err.code : "SOURCE_UNAVAILABLE";
    return { id, koneksi: id, status: "gagal", jumlahBaris: 0, errorCode: code };
  }
}

async function simpanSatu(jobId: string, total: number, entry: HasilItem) {
  const rows = await q<{ hasil: unknown }>(
    `update pull_jobs_iklan
     set hasil = coalesce(hasil, '[]'::jsonb) || $2::jsonb, progress_at = now(), locked_at = now()
     where id = $1 and status in ('antri','jalan')
     returning hasil`,
    [jobId, JSON.stringify([entry])],
  );
  const hasil = parseHasil(rows[0]?.hasil);
  if (hasil.length < total) return;
  await q(
    `update pull_jobs_iklan
     set status = $2, finished_at = now(), locked_at = null, progress_at = now()
     where id = $1 and status in ('antri','jalan')`,
    [jobId, finishStatus(hasil)],
  );
}

export async function statusTarik(user: SessionUser, jobId: string) {
  const view = await advanceOne(user, jobId);
  const job = await readJob(jobId);
  const waktu = await q<{ mulai: Date | null; akhir: Date | null }>(
    `select started_at as mulai, coalesce(finished_at, now()) as akhir from pull_jobs_iklan where id = $1`,
    [jobId],
  );
  const mulai = waktu[0]?.mulai ? new Date(waktu[0].mulai).getTime() : NaN;
  const akhir = waktu[0]?.akhir ? new Date(waktu[0].akhir).getTime() : NaN;
  const ids = (job?.koneksi_ids ?? []).map(String);
  const nama = await namesFor(ids);
  const dari = job ? dayText(job.dari) : "";
  const sampai = job ? dayText(job.sampai) : "";
  const kampanye = await kampanyeAkun(ids, dari, sampai);
  const hidup = view.status === "antri" || view.status === "jalan";
  const akun = ids.map((id) => {
    const judul = nama.get(id) ?? id;
    const row = view.hasil.find((item) => item.id === id || item.koneksi === judul);
    const status = row?.status ?? (hidup ? "jalan" : "gagal");
    return {
      nama: judul,
      status,
      tayangan: row?.tayangan ?? 0,
      biaya: row?.biaya ?? 0,
      errorCode: row?.errorCode,
      kampanye: kampanye.filter((item) => item.koneksi === judul).map(({ id: kampanyeId, nama: judulKampanye, tayangan, biaya }) => ({ id: kampanyeId, nama: judulKampanye, tayangan, biaya })),
    };
  });
  return {
    status: view.status,
    hasil: view.hasil,
    akun,
    total: ids.length || view.hasil.length,
    waktuMs: Number.isFinite(mulai) && Number.isFinite(akhir) ? Math.max(0, akhir - mulai) : null,
  };
}

async function kampanyeAkun(ids: string[], dari: string, sampai: string): Promise<Array<{ koneksi: string; id: string; nama: string; tayangan: number; biaya: number }>> {
  if (!ids.length || !dari || !sampai) return [];
  const rows = await q<{ koneksi: string; id: string; nama: string; tayangan: number; biaya: number }>(
    `select k.nama as koneksi, x.id,
       coalesce(nullif(m.nama, ''), x.id) as nama,
       coalesce(s.tayangan, 0)::float8 as tayangan,
       coalesce(s.biaya, 0)::float8 as biaya
     from (
       select koneksi_id, kampanye_id as id from ads_campaign_meta where koneksi_id = any($1::uuid[])
       union
       select koneksi_id, kampanye_id from ads_daily_stats
       where koneksi_id = any($1::uuid[]) and tanggal between $2::date and $3::date and kampanye_id <> ''
     ) x
     join koneksi_api k on k.id = x.koneksi_id
     left join ads_campaign_meta m on m.koneksi_id = x.koneksi_id and m.kampanye_id = x.id
     left join lateral (
       select sum(s.tayangan)::float8 as tayangan, sum(s.spend)::float8 as biaya
       from ads_daily_stats s
       where s.koneksi_id = x.koneksi_id and s.kampanye_id = x.id
         and s.tanggal between $2::date and $3::date
         and (s.zona_id <> '' or not exists (
           select 1 from ads_daily_stats z
           where z.koneksi_id = s.koneksi_id and z.tanggal = s.tanggal and z.zona_id <> ''
         ))
     ) s on true
     where coalesce(s.tayangan, 0) > 0
     order by k.nama, coalesce(s.biaya, 0) desc, x.id`,
    [ids, dari, sampai],
    8_000,
  );
  return rows.map((row) => ({ ...row, tayangan: Number(row.tayangan) || 0, biaya: Number(row.biaya) || 0 }));
}

export async function batalTarikIklan(user: SessionUser, jobId: string) {
  await q(
    `update pull_jobs_iklan
     set status = 'gagal', finished_at = now(), locked_at = null
     where id = $1 and ($3::boolean or owner_id = $2) and status in ('antri','jalan')`,
    [jobId, user.id, user.role === "owner"],
  );
  return { ok: true as const };
}

export async function ringkasanIklan(user: SessionUser, dari: string, sampai: string, grupBy: string, sumber?: string, koneksi?: string) {
  assertDateRange(dari, sampai);
  if (!["hari", "kampanye", "zona", "koneksi"].includes(grupBy)) {
    throw new AppError(400, "VALIDATION_ERROR", "Grup tidak valid", { grupBy: "hari, kampanye, zona, atau koneksi" });
  }
  if (grupBy === "koneksi") {
    const params: unknown[] = [dari, sampai];
    let filter = `where s.tanggal >= $1 and s.tanggal <= $2 and (s.zona_id <> '' or not exists (
      select 1 from ads_daily_stats z
      where z.koneksi_id = s.koneksi_id and z.tanggal = s.tanggal and z.zona_id <> ''
    ))`;
    if (user.role !== "owner") {
      params.push(user.id);
      filter += ` and s.koneksi_id in (select id from koneksi_api where owner_id = $${params.length})`;
    }
    if (sumber && sumber !== "semua") {
      params.push(sumber);
      filter += ` and s.jenis = $${params.length}`;
    }
    if (koneksi && koneksi !== "semua") {
      params.push(koneksi);
      filter += ` and s.koneksi_id::text = $${params.length}`;
    }
    const items = await q(
      `select k.nama as grup, sum(s.tayangan)::bigint as tayangan, sum(s.klik)::bigint as klik, sum(s.konversi)::bigint as konversi,
        sum(s.spend) as biaya, max(s.kode_mata_uang) as kode
       from ads_daily_stats s
       join koneksi_api k on k.id = s.koneksi_id
       ${filter}
       group by k.nama
       order by sum(s.spend) desc`,
      params,
    );
    const total = items.reduce(
      (sum, row) => {
        const rec = row as { tayangan: number; klik: number; konversi: number; biaya: number; kode: string };
        sum.tayangan += Number(rec.tayangan);
        sum.klik += Number(rec.klik);
        sum.konversi += Number(rec.konversi);
        sum.biaya += Number(rec.biaya);
        sum.kodeMataUang = rec.kode || sum.kodeMataUang;
        return sum;
      },
      { tayangan: 0, klik: 0, konversi: 0, biaya: 0, kodeMataUang: "USD", cpm: null as number | null, cpa: null as number | null },
    );
    total.cpa = total.konversi > 0 ? total.biaya / total.konversi : null;
    return { total, items };
  }
  const column = grupBy === "hari" ? "tanggal::text" : grupBy === "kampanye" ? "kampanye_id" : "zona_id";
  const params: unknown[] = [dari, sampai];
  let filter = "where tanggal >= $1 and tanggal <= $2";
  if (grupBy === "kampanye") filter += " and kampanye_id <> ''";
  if (grupBy === "zona") filter += " and zona_id <> ''";
  if (grupBy === "hari") {
    filter += ` and (zona_id <> '' or not exists (
      select 1 from ads_daily_stats z
      where z.koneksi_id = ads_daily_stats.koneksi_id and z.tanggal = ads_daily_stats.tanggal and z.zona_id <> ''
    ))`;
  }
  if (user.role !== "owner") {
    params.push(user.id);
    filter += ` and koneksi_id in (select id from koneksi_api where owner_id = $${params.length})`;
  }
  if (sumber && sumber !== "semua") {
    params.push(sumber);
    filter += ` and jenis = $${params.length}`;
  }
  if (koneksi && koneksi !== "semua") {
    params.push(koneksi);
    filter += ` and koneksi_id::text = $${params.length}`;
  }
  const items = await q(
    `select ${column} as grup, sum(tayangan)::bigint as tayangan, sum(klik)::bigint as klik, sum(konversi)::bigint as konversi,
      sum(spend) as biaya, max(kode_mata_uang) as kode
     from ads_daily_stats ${filter} group by 1 order by 1`,
    params,
  );
  const total = items.reduce(
    (sum, row) => {
      const rec = row as { tayangan: number; klik: number; konversi: number; biaya: number; kode: string };
      sum.tayangan += Number(rec.tayangan);
      sum.klik += Number(rec.klik);
      sum.konversi += Number(rec.konversi);
      sum.biaya += Number(rec.biaya);
      sum.kodeMataUang = rec.kode;
      return sum;
    },
    { tayangan: 0, klik: 0, konversi: 0, biaya: 0, kodeMataUang: "USD", cpm: null as number | null, cpa: null as number | null },
  );
  total.cpa = total.konversi > 0 ? total.biaya / total.konversi : null;
  return { total, items };
}

export async function ringkasanZona(user: SessionUser, dari: string, sampai: string, sumber?: string, koneksi?: string, kampanye?: string) {
  assertDateRange(dari, sampai);
  const params: unknown[] = [dari, sampai];
  let filter = "where s.tanggal >= $1 and s.tanggal <= $2 and s.kampanye_id <> '' and s.zona_id <> ''";
  if (user.role !== "owner") {
    params.push(user.id);
    filter += ` and k.owner_id = $${params.length}`;
  }
  if (sumber) {
    params.push(sumber);
    filter += ` and s.jenis = $${params.length}`;
  }
  if (koneksi) {
    params.push(koneksi);
    filter += ` and (k.id::text = $${params.length} or lower(k.nama) = lower($${params.length}))`;
  }
  if (kampanye) {
    params.push(kampanye);
    filter += ` and s.kampanye_id = $${params.length}`;
  }
  const rows = await q(
    `select s.tanggal::text as tanggal, s.jenis as sumber, k.nama as koneksi, s.kampanye_id as "kampanyeId", s.zona_id as "zonaId",
      s.negara, s.tayangan, s.klik, s.konversi, s.spend as biaya, s.kode_mata_uang as "kodeMataUang",
      coalesce(s.cpm, case when s.tayangan > 0 then s.spend / s.tayangan * 1000 else null end) as cpm
     from ads_daily_stats s join koneksi_api k on k.id = s.koneksi_id ${filter} order by s.tanggal desc limit 5000`,
    params,
  );
  return {
    items: rows.map((row) => {
      const rec = row as { konversi: number; biaya: number };
      return { ...row, cpa: Number(rec.konversi) > 0 ? Number(rec.biaya) / Number(rec.konversi) : null };
    }),
  };
}

export async function saldoIklan(user: SessionUser, sumber?: string, koneksi?: string) {
  const targets = await rowsFor(user, sumber ?? "semua", koneksi);
  const items = [];
  for (const row of targets) {
    const snaps = await q<{ saldo: string | null; kode_mata_uang: string; kode_mata_uang_asumsi: boolean; ditarik_at: Date; galat: string | null }>(
      `select saldo, kode_mata_uang, kode_mata_uang_asumsi, ditarik_at, galat from ads_balance_snapshots
       where koneksi_id = $1 order by ditarik_at desc limit 1`,
      [row.id],
    );
    const snap = snaps[0];
    const saldo = snap && snap.saldo != null && snap.saldo !== "" && !snap.galat ? Number(snap.saldo) : null;
    items.push({
      koneksi: row.nama,
      jenis: row.jenis,
      saldo: saldo != null && Number.isFinite(saldo) ? saldo : null,
      kodeMataUang: snap?.kode_mata_uang ?? (row.jenis === "adsterra" ? "USD" : row.jenis === "galaksion" ? "USD" : null),
      asumsi: snap ? snap.kode_mata_uang_asumsi : row.jenis === "adsterra",
      ditarikAt: snap ? new Date(snap.ditarik_at).toISOString() : null,
      galat: snap?.galat ?? null,
    });
  }
  return { items };
}

const MENIT_SINKRON = new Set([0, 15, 30, 60, 180, 360, 720, 1440]);

export async function bacaMenitSinkron(): Promise<number> {
  const rows = await q<{ nilai: string }>(`select nilai from pengaturan where kunci = 'modal_sinkron_menit'`);
  const n = Number(rows[0]?.nilai);
  return MENIT_SINKRON.has(n) ? n : 0;
}

export async function simpanMenitSinkron(menit: number): Promise<number> {
  if (!MENIT_SINKRON.has(menit)) throw new AppError(400, "VALIDATION_ERROR", "Durasi tidak valid");
  await q(
    `insert into pengaturan (kunci, nilai) values ('modal_sinkron_menit', $1)
     on conflict (kunci) do update set nilai = excluded.nilai`,
    [String(menit)],
  );
  return menit;
}

export async function sinkronSemuaSaldo(user: SessionUser, cepat = false) {
  const targets = await rowsFor(user, "semua");
  if (cepat) {
    const lebar = 6;
    for (let i = 0; i < targets.length; i += lebar) {
      await Promise.all(targets.slice(i, i + lebar).map((row) => refreshSaldo(user, row.id, "mcp").catch(() => undefined)));
    }
  } else {
    for (const row of targets) {
      try {
        await refreshSaldo(user, row.id, "ui_cek");
      } catch {
        /* galat saldo sudah tersimpan di snapshot */
      }
    }
  }
  return saldoIklan(user);
}

export async function sinkronModalJikaJatuh() {
  const menit = await bacaMenitSinkron();
  if (!menit) return { dilewati: true as const };
  const rows = await q<{ nilai: string }>(`select nilai from pengaturan where kunci = 'modal_sinkron_pada'`);
  const pada = rows[0]?.nilai ? Date.parse(rows[0].nilai) : 0;
  if (pada && Date.now() - pada < menit * 60_000) return { dilewati: true as const };
  const owners = await q<{ id: string; email: string; name: string; role: string }>(
    `select id, email, name, role from admin_users where role = 'owner' order by created_at asc limit 1`,
  );
  const owner = owners[0];
  if (!owner) return { dilewati: true as const };
  await q(
    `insert into pengaturan (kunci, nilai) values ('modal_sinkron_pada', $1)
     on conflict (kunci) do update set nilai = excluded.nilai`,
    [new Date().toISOString()],
  );
  const user: SessionUser = { id: owner.id, email: owner.email, name: owner.name, role: "owner" };
  await sinkronSemuaSaldo(user);
  return { dilewati: false as const };
}

const BALANCE_KEYS = ["balance", "item", "amount", "money", "saldo", "funds", "available"];

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value.trim())) return Number(value.trim());
  return null;
}

function currencyOf(body: Record<string, unknown>): string | null {
  const nested = asRecord(body.result) ?? asRecord(body.data);
  const raw = body.currency ?? body.currencyCode ?? nested?.currency ?? nested?.currencyCode;
  if (typeof raw === "string" && /^[A-Za-z]{3}$/.test(raw.trim())) return raw.trim().toUpperCase();
  return null;
}

function balanceOf(body: Record<string, unknown>): number | null {
  for (const key of BALANCE_KEYS) {
    const direct = asNumber(body[key]);
    if (direct != null) return direct;
  }
  for (const key of ["result", "data", "item", "response"]) {
    const direct = asNumber(body[key]);
    if (direct != null) return direct;
    const nested = asRecord(body[key]);
    if (!nested) continue;
    for (const inner of BALANCE_KEYS) {
      const value = asNumber(nested[inner]);
      if (value != null) return value;
    }
  }
  return null;
}

function readBalance(data: unknown): { saldo: number; currency: string | null } | null {
  let payload = data;
  if (typeof data === "string") {
    const text = data.trim();
    const direct = asNumber(text);
    if (direct != null) return { saldo: direct, currency: null };
    if (text.startsWith("{") || text.startsWith("[")) {
      try {
        payload = JSON.parse(text) as unknown;
      } catch {
        return null;
      }
    } else {
      return null;
    }
  }
  const bare = asNumber(payload);
  if (bare != null) return { saldo: bare, currency: null };
  const list = Array.isArray(payload) ? payload[0] : payload;
  const body = asRecord(list);
  if (!body) return null;
  const saldo = balanceOf(body);
  if (saldo == null) return null;
  return { saldo, currency: currencyOf(body) };
}

function readClickaduBalance(data: unknown): { saldo: number; currency: string | null } | null {
  let payload: unknown = data;
  if (typeof data === "string") {
    const direct = asMoney(data);
    if (direct != null) return { saldo: direct, currency: null };
    const text = data.trim();
    if (!text.startsWith("{") && !text.startsWith("[")) return null;
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      return null;
    }
  }
  const bare = asMoney(payload);
  if (bare != null) return { saldo: bare, currency: null };
  const names = new Set(["balance", "currentbalance", "availablebalance", "available", "amount", "money", "funds", "item", "saldo"]);
  const cands: { saldo: number; currency: string | null; score: number }[] = [];
  const visit = (value: unknown, path: string, depth: number, inherited: string | null) => {
    if (depth > 6 || value == null) return;
    if (Array.isArray(value)) {
      for (const item of value) visit(item, path, depth + 1, inherited);
      return;
    }
    const rec = asRecord(value);
    if (!rec) return;
    const cur = currencyOf(rec) ?? inherited;
    for (const [key, child] of Object.entries(rec)) {
      const lower = key.toLowerCase();
      const next = `${path}/${lower}`;
      const advertiser = path.includes("advertiser") || lower === "advertiser" ? 12 : 0;
      const publisher = path.includes("publisher") ? -8 : 0;
      if (/^[a-z]{3}$/.test(lower) && (path.endsWith("/balance") || path.endsWith("/balances") || path.includes("advertiser"))) {
        const tagged = asMoney(child);
        if (tagged != null) {
          cands.push({
            saldo: tagged,
            currency: lower.toUpperCase(),
            score: 40 + advertiser + publisher + (lower === "usd" ? 5 : 0) + (tagged !== 0 ? 1 : 0),
          });
        }
      }
      if (names.has(lower) || lower.endsWith("balance")) {
        const exact = lower === "balance" || lower === "currentbalance" ? 30 : 14;
        const direct = asMoney(child);
        if (direct != null) {
          cands.push({
            saldo: direct,
            currency: cur,
            score: exact + advertiser + publisher + (direct !== 0 ? 1 : 0) + (cur === "USD" ? 2 : 0),
          });
        }
        const map = asRecord(child);
        if (map) {
          for (const [code, amount] of Object.entries(map)) {
            if (!/^[A-Za-z]{3}$/.test(code)) continue;
            const nested = asMoney(amount);
            if (nested == null) continue;
            cands.push({
              saldo: nested,
              currency: code.toUpperCase(),
              score: exact + 8 + advertiser + publisher + (code.toUpperCase() === "USD" ? 5 : 0) + (nested !== 0 ? 1 : 0),
            });
          }
        }
      }
      if (child && typeof child === "object") visit(child, next, depth + 1, cur);
    }
  };
  visit(payload, "", 0, null);
  cands.sort((a, b) => b.score - a.score);
  const best = cands[0];
  return best ? { saldo: best.saldo, currency: best.currency } : null;
}

const GALAKSION_SALDO = "https://ssp2-api.galaksion.com/api/v1/advertiser";

function barisSaldo<T extends { jenis: string; base_url: string; host: string; path_diizinkan: string[] }>(row: T): T {
  if (row.jenis !== "galaksion") return row;
  return { ...row, base_url: GALAKSION_SALDO, host: "ssp2-api.galaksion.com", path_diizinkan: ["*"] };
}

function pesanSaldo(err: unknown): string {
  if (err instanceof AppError) return `${err.code}: ${err.message}`.replace(/\s+/g, " ").slice(0, 240);
  return "Gagal membaca saldo";
}

async function simpanGalatSaldo(id: string, pesan: string): Promise<void> {
  await q(
    `insert into ads_balance_snapshots (koneksi_id, saldo, kode_mata_uang, kode_mata_uang_asumsi, galat)
     values ($1, null, 'USD', false, $2)`,
    [id, pesan.slice(0, 240)],
  );
}

export async function refreshSaldo(user: SessionUser, id: string, asal: "tarik" | "cron" | "ui_cek" | "mcp" = "tarik") {
  const row = await findKoneksi(user, id);
  if (!row) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
  if (isEcomobi(row)) return { saldo: 0, kodeMataUang: "USD", asumsi: true };
  const target = barisSaldo(row);
  const path = row.jenis === "galaksion" ? "/balance" : row.jenis === "clickadu" ? "/v2/client/balance/" : row.jenis === "propellerads" ? "/adv/balance" : row.jenis === "adsterra" ? "/balance.json" : "/advertiser/balance";
  try {
    const secret = decryptToken(row.kunci_enc);
    const result = await panggilKoneksi({
      row: target, secret, metode: "GET", path, asal, ownerId: user.id, bebasPath: true,
      basis: row.jenis === "clickadu" ? "ssp" : undefined,
    });
    assertHttpOk(result.statusHttp);
    const parsed = row.jenis === "clickadu" ? readClickaduBalance(result.data) : readBalance(result.data);
    if (!parsed) throw new AppError(502, "SOURCE_UNAVAILABLE", "Saldo tidak berisi angka.");
    const kode = parsed.currency ?? "USD";
    const asumsi = parsed.currency ? false : row.jenis === "adsterra" || row.jenis === "clickadu";
    const saldo = Math.round(parsed.saldo * 1_000_000) / 1_000_000;
    await q(
      `insert into ads_balance_snapshots (koneksi_id, saldo, kode_mata_uang, kode_mata_uang_asumsi, galat) values ($1,$2,$3,$4,null)`,
      [row.id, saldo, kode, asumsi],
    );
    return { saldo, kodeMataUang: kode, asumsi, ditarikAt: new Date().toISOString(), galat: null as string | null };
  } catch (err) {
    await simpanGalatSaldo(row.id, pesanSaldo(err)).catch(() => undefined);
    throw err;
  }
}

export async function ajukanTulis(user: SessionUser, row: KoneksiRow, metode: string, path: string, query: unknown, body: unknown) {
  if (!row.boleh_tulis) throw new AppError(403, "KONEKSI_HANYA_BACA", "Koneksi ini hanya-baca. Nyalakan Boleh tulis dulu.");
  const rows = await q<{ id: string; hangus_at: Date }>(
    `insert into ad_actions (koneksi_id, jenis_aksi, target, status, diajukan_oleh, hangus_at)
     values ($1, 'panggil_tulis', $2::jsonb, 'menunggu', 'mcp', now() + interval '30 minutes')
     returning id, hangus_at`,
    [row.id, JSON.stringify({ metode, path, query: query ?? null, body: body ?? null })],
  );
  await q(
    `insert into ad_action_audit (action_id, actor, event, detail) values ($1,$2,'ajuan',$3::jsonb)`,
    [rows[0]!.id, user.id, JSON.stringify({ metode, path })],
  );
  return { aksiId: rows[0]!.id, status: "menunggu", hangusAt: new Date(rows[0]!.hangus_at).toISOString() };
}

export async function listAksi(user: SessionUser, status: string, limit: number) {
  if (user.role !== "owner" && user.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.");
  const cap = Math.min(50, Math.max(1, limit || 50));
  const params: unknown[] = [];
  let where = "where 1=1";
  if (status === "menunggu") where += " and a.status = 'menunggu'";
  if (user.role !== "owner") {
    params.push(user.id);
    where += ` and k.owner_id = $${params.length}`;
  }
  params.push(cap);
  const rows = await q(
    `select a.id, a.jenis_aksi as "jenisAksi", a.target, a.status, a.diajukan_at as "diajukanAt", a.hangus_at as "hangusAt",
      a.disetujui_oleh as "disetujuiOleh", a.hasil, a.error_code as "errorCode", k.id as kid, k.nama
     from ad_actions a join koneksi_api k on k.id = a.koneksi_id ${where}
     order by a.diajukan_at desc limit $${params.length}`,
    params,
  );
  return {
    items: rows.map((row) => {
      const rec = row as { target: { metode?: string; path?: string }; kid: string; nama: string };
      return {
        ...row,
        koneksi: { id: rec.kid, nama: rec.nama },
        metode: rec.target?.metode ?? "",
        path: rec.target?.path ?? "",
      };
    }),
  };
}

export async function setujuiAksi(user: SessionUser, request: Request, id: string) {
  assertCanWrite(user, request);
  const rows = await q<{
    id: string; status: string; hangus_at: Date; koneksi_id: string; target: { metode: string; path: string; query?: Record<string, string>; body?: unknown };
  }>(`select id, status, hangus_at, koneksi_id, target from ad_actions where id = $1`, [id]);
  const action = rows[0];
  if (!action) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
  if (action.status !== "menunggu") throw new AppError(409, "ACTION_NOT_PENDING", "Aksi tidak menunggu persetujuan.");
  if (new Date(action.hangus_at).getTime() < Date.now()) {
    await q(`update ad_actions set status='kedaluwarsa', error_code='ACTION_EXPIRED' where id=$1`, [id]);
    throw new AppError(409, "ACTION_EXPIRED", "Aksi sudah hangus.");
  }
  const koneksi = await findKoneksi(user, action.koneksi_id);
  if (!koneksi) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
  if (!koneksi.boleh_tulis) throw new AppError(403, "KONEKSI_HANYA_BACA", "Koneksi ini hanya-baca. Nyalakan Boleh tulis dulu.");
  const secret = decryptToken(koneksi.kunci_enc);
  try {
    const result = await panggilKoneksi({
      row: koneksi,
      secret,
      metode: action.target.metode,
      path: action.target.path,
      query: action.target.query,
      body: action.target.body,
      asal: "aksi",
      ownerId: user.id,
    });
    const hasil = { statusHttp: result.statusHttp, dipotong: result.dipotong };
    await q(
      `update ad_actions set status='berhasil', disetujui_oleh=$2, disetujui_at=now(), hasil=$3::jsonb where id=$1`,
      [id, user.id, JSON.stringify(hasil)],
    );
    await q(`insert into ad_action_audit (action_id, actor, event, detail) values ($1,$2,'eksekusi',$3::jsonb)`, [id, user.id, JSON.stringify(hasil)]);
  } catch (err) {
    const code = err instanceof AppError ? err.code : "SOURCE_UNAVAILABLE";
    await q(`update ad_actions set status='gagal', error_code=$2, disetujui_oleh=$3, disetujui_at=now() where id=$1`, [id, code, user.id]);
    await q(`insert into ad_action_audit (action_id, actor, event, detail) values ($1,$2,'gagal',$3::jsonb)`, [id, user.id, JSON.stringify({ code })]);
    throw err;
  }
  return { item: { id, status: "berhasil" } };
}

export async function tolakAksi(user: SessionUser, request: Request, id: string) {
  assertCanWrite(user, request);
  const rows = await q<{ status: string }>(`select status from ad_actions where id=$1`, [id]);
  if (!rows[0]) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
  if (rows[0].status !== "menunggu") throw new AppError(409, "ACTION_NOT_PENDING", "Aksi tidak menunggu persetujuan.");
  await q(`update ad_actions set status='ditolak', disetujui_oleh=$2, disetujui_at=now() where id=$1`, [id, user.id]);
  await q(`insert into ad_action_audit (action_id, actor, event) values ($1,$2,'tolak')`, [id, user.id]);
  return { item: { id, status: "ditolak" } };
}

export async function cabutSemua(user: SessionUser, request: Request) {
  assertCanWrite(user, request);
  const rows = await q<{ id: string }>(
    `update koneksi_api set boleh_tulis=false where boleh_tulis=true and ($1::text is null or owner_id=$1) returning id`,
    [user.role === "owner" ? null : user.id],
  );
  return { diubah: rows.length };
}

const KONEKSI_COLS = `id, owner_id, folder_id, nama, jenis, base_url, host, cara_kunci, nama_param, kunci_enc, kunci_hint,
  path_diizinkan, path_cek, boleh_tulis, header_tambahan, batas_per_jam, status,
  login_path, token_path, akun_enc, akun_hint, sandi_enc, sesi_token_enc, sesi_token_hingga`;

function orderPage(data: unknown): { rows: Record<string, unknown>[]; total: number | null } {
  if (Array.isArray(data)) return { rows: asRows(data), total: null };
  const body = asRecord(data);
  if (!body) return { rows: [], total: null };
  const nested = asRecord(body.data);
  const totalRaw = body.total ?? nested?.total ?? body.total_count ?? nested?.total_count;
  const total = totalRaw == null || totalRaw === "" ? null : num(totalRaw);
  const candidates = [nested?.orders, nested?.items, nested?.list, nested?.data, body.orders, body.items, body.data];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return { rows: asRows(candidate), total };
  }
  return { rows: [], total };
}

async function ecomobiRows(user: SessionUser, koneksi?: string): Promise<KoneksiRow[]> {
  const params: unknown[] = [["ecotrackings.passio.eco", "cps.ecomobi.com", "affiliate.passio.eco"]];
  let sql = `select ${KONEKSI_COLS} from koneksi_api
    where jenis = 'kustom' and lower(host) = any($1::text[]) and cara_kunci = 'query' and nama_param = 'api_token'`;
  if (user.role !== "owner") {
    params.push(user.id);
    sql += ` and owner_id = $${params.length}`;
  }
  if (koneksi && koneksi !== "semua") {
    params.push(koneksi);
    sql += ` and (id::text = $${params.length} or lower(nama) = lower($${params.length}))`;
  }
  return q<KoneksiRow>(sql, params);
}

async function pullEcomobi(user: SessionUser, row: KoneksiRow, dari: string, sampai: string, asal: PullAsal): Promise<{ jumlah: number; errorCode?: string }> {
  let secret = "";
  try {
    secret = decryptToken(row.kunci_enc);
  } catch {
    return { jumlah: 0, errorCode: "TOKEN_INVALID" };
  }
  const bucket = new Map<string, { pesanan: number; payout: number; approved: number; kode: string }>();
  let page = 1;
  let got = 0;
  let total: number | null = null;
  try {
    while (page <= 40) {
      const result = await panggilKoneksi({
        row, secret, metode: "GET", path: "/api/v1/orders", asal, ownerId: user.id, bebasPath: true,
        query: { start_date: dari, end_date: sampai, page },
      });
      assertHttpOk(result.statusHttp);
      const parsed = orderPage(result.data);
      if (parsed.total != null) total = parsed.total;
      if (!parsed.rows.length) break;
      for (const order of parsed.rows) {
        const tanggal = dateText(order.date);
        if (!tanggal || tanggal < dari.slice(0, 10) || tanggal > sampai.slice(0, 10)) continue;
        const prev = bucket.get(tanggal) ?? { pesanan: 0, payout: 0, approved: 0, kode: "IDR" };
        prev.pesanan += 1;
        prev.payout += num(order.payout);
        prev.approved += num(order.payout_approved);
        const kode = idText(order.currency ?? order.currency_code ?? order.kode_mata_uang).toUpperCase();
        if (/^[A-Z]{3}$/.test(kode)) prev.kode = kode;
        bucket.set(tanggal, prev);
      }
      got += parsed.rows.length;
      if (total != null && got >= total) break;
      page += 1;
      await jeda();
    }
  } catch (err) {
    return { jumlah: 0, errorCode: pullErrorCode(err) };
  }
  await q(`delete from affiliate_daily_stats where koneksi_id = $1 and tanggal >= $2::date and tanggal <= $3::date`, [row.id, dari, sampai]);
  for (const [tanggal, item] of bucket) {
    await q(
      `insert into affiliate_daily_stats
        (koneksi_id, jenis, tanggal, advertiser_id, jumlah_pesanan, pendapatan, pendapatan_disetujui, kode_mata_uang)
       values ($1,'ecomobi',$2::date,'',$3,$4,$5,$6)
       on conflict (koneksi_id, tanggal, advertiser_id)
       do update set jumlah_pesanan=excluded.jumlah_pesanan, pendapatan=excluded.pendapatan,
         pendapatan_disetujui=excluded.pendapatan_disetujui, kode_mata_uang=excluded.kode_mata_uang, ditarik_at=now()`,
      [row.id, tanggal, item.pesanan, item.payout, item.approved, item.kode],
    );
  }
  return { jumlah: bucket.size };
}

function keepAlive(request: Request | undefined, work: Promise<unknown>) {
  const carrier = request as (Request & {
    waitUntil?: (job: Promise<unknown>) => void;
    runtime?: { vercel?: { context?: { waitUntil?: (job: Promise<unknown>) => void } } };
  }) | undefined;
  const waitUntil = carrier?.waitUntil ?? carrier?.runtime?.vercel?.context?.waitUntil;
  if (typeof waitUntil === "function") waitUntil(work.catch(() => undefined));
}

async function bukaJob(user: SessionUser, jenis: string, ids: string[], dari: string, sampai: string, request?: Request) {
  await expireStaleJobs(user.id);
  const active = await q<{ id: string }>(
    `select id from pull_jobs_iklan where owner_id = $1 and status in ('antri','jalan') limit 1`,
    [user.id],
  );
  if (active[0]) throw new AppError(409, "PULL_RUNNING", "Penarikan masih berjalan, tunggu selesai.");
  const created = await q<{ id: string }>(
    `insert into pull_jobs_iklan (owner_id, jenis, koneksi_ids, dari, sampai, status, started_at)
     values ($1,$2,$3,$4,$5,'antri', now()) returning id`,
    [user.id, jenis, ids, dari, sampai],
  );
  const jobId = created[0]!.id;
  if (!ids.length) {
    await q(`update pull_jobs_iklan set status='gagal', hasil='[]'::jsonb, finished_at=now() where id=$1`, [jobId]);
    return { jobId, kosong: true };
  }
  const work = advanceAll(user, jobId);
  keepAlive(request, work);
  return { jobId, kosong: false, work };
}

export async function startAfiliasi(user: SessionUser, sumber: string, koneksi: string | string[] | undefined, dari: string, sampai: string, request?: Request) {
  assertDateRange(dari, sampai);
  if (sumber !== "ecomobi") throw new AppError(400, "VALIDATION_ERROR", "Sumber tidak valid", { sumber: "ecomobi" });
  const semua = await ecomobiRows(user);
  const daftar = koneksi == null || koneksi === "semua" ? null : (Array.isArray(koneksi) ? koneksi : [koneksi]);
  const targets = daftar
    ? semua.filter((row) => daftar.some((id) => row.id === id || row.nama.toLowerCase() === id.toLowerCase()))
    : semua;
  const opened = await bukaJob(user, "ecomobi", targets.map((row) => row.id), dari, sampai, request);
  return { jobId: opened.jobId };
}

export function kemarinWib(now = new Date()): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const [y, m, d] = today.split("-").map(Number);
  const prev = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, (d ?? 1) - 1));
  return prev.toISOString().slice(0, 10);
}

export async function ringkasEcomobi(user: SessionUser, dari: string, sampai: string) {
  assertDateRange(dari, sampai);
  const params: unknown[] = [dari, sampai];
  let ownerSql = "";
  if (user.role !== "owner") {
    params.push(user.id);
    ownerSql = ` and k.owner_id = $${params.length}`;
  }
  const items = await q<{ nama: string; pesanan: number; pendapatan: string; kode: string }>(
    `select k.nama as nama, coalesce(sum(s.jumlah_pesanan),0)::int as pesanan,
            coalesce(sum(s.pendapatan),0)::text as pendapatan, max(s.kode_mata_uang) as kode
     from affiliate_daily_stats s
     join koneksi_api k on k.id = s.koneksi_id
     where s.tanggal >= $1 and s.tanggal <= $2${ownerSql}
     group by k.nama
     order by k.nama`,
    params,
  );
  return {
    items: items.map((row) => ({
      nama: row.nama,
      pesanan: Number(row.pesanan) || 0,
      pendapatan: Number(row.pendapatan) || 0,
      kode: row.kode || "IDR",
    })),
  };
}

const SUMBER_JADWAL = new Set(["clickadu", "propellerads", "adsterra", "hilltopads", "galaksion"]);

export type JadwalTarik = {
  aktif: boolean;
  jam: number;
  setiap: 1 | 3 | 7;
  terakhir: string | null;
  pengiklan: string[];
  affiliate: string[];
  shopee: string[];
  laporan: Array<"pesanan" | "klik">;
};

function daftarTeks(value: unknown, boleh: (item: string) => boolean): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((item) => String(item)).filter(boleh))].slice(0, 40);
}

export function normalJadwal(value: unknown): JadwalTarik {
  const body = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const laporan = daftarTeks(body.laporan, (item) => item === "pesanan" || item === "klik") as Array<"pesanan" | "klik">;
  const jam = Number(body.jam);
  const setiap = Number(body.setiap);
  const terakhir = typeof body.terakhir === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.terakhir) ? body.terakhir : null;
  return {
    aktif: body.aktif !== false,
    jam: Number.isInteger(jam) && jam >= 0 && jam <= 23 ? jam : 6,
    setiap: setiap === 3 || setiap === 7 ? setiap : 1,
    terakhir,
    pengiklan: daftarTeks(body.pengiklan, (item) => SUMBER_JADWAL.has(item)),
    affiliate: daftarTeks(body.affiliate, (item) => /^[0-9a-f-]{36}$/i.test(item)),
    shopee: daftarTeks(body.shopee, (item) => /^[0-9a-f-]{36}$/i.test(item)),
    laporan: laporan.length ? laporan : ["pesanan", "klik"],
  };
}

export async function bacaJadwalTarik(): Promise<JadwalTarik | null> {
  const rows = await q<{ nilai: string }>(`select nilai from pengaturan where kunci = 'jadwal_tarik'`);
  if (!rows[0]) return null;
  try {
    return normalJadwal(JSON.parse(rows[0].nilai));
  } catch {
    return null;
  }
}

export async function simpanJadwalTarik(value: unknown): Promise<JadwalTarik> {
  const lama = await bacaJadwalTarik();
  const item = normalJadwal(value);
  item.terakhir = lama?.terakhir ?? item.terakhir;
  await q(
    `insert into pengaturan (kunci, nilai) values ('jadwal_tarik', $1)
     on conflict (kunci) do update set nilai = excluded.nilai`,
    [JSON.stringify(item)],
  );
  return item;
}

function sekarangWib(now = new Date()): { tanggal: string; jam: number } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const ambil = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return { tanggal: `${ambil("year")}-${ambil("month")}-${ambil("day")}`, jam: Number(ambil("hour")) || 0 };
}

function mundurHari(iso: string, hari: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const prev = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, (d ?? 1) - hari));
  return prev.toISOString().slice(0, 10);
}

function selisihHari(dari: string, sampai: string): number {
  const a = Date.parse(`${dari}T00:00:00Z`);
  const b = Date.parse(`${sampai}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

export async function startHarian(request?: Request) {
  const owners = await q<{ id: string; email: string; name: string; role: string }>(
    `select id, email, name, role from admin_users where role = 'owner' order by created_at asc limit 1`,
  );
  const owner = owners[0];
  if (!owner) throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
  const user: SessionUser = { id: owner.id, email: owner.email, name: owner.name, role: "owner" };
  const wib = sekarangWib();
  const day = kemarinWib();
  const jadwal = await bacaJadwalTarik();
  if (!jadwal) {
    if (wib.jam !== 6) return { jobId: null, tanggal: day, status: "belum" };
    const sudah = await q<{ nilai: string }>(`select nilai from pengaturan where kunci = 'tarik_harian_terakhir'`);
    if (sudah[0]?.nilai === wib.tanggal) return { jobId: null, tanggal: day, status: "sudah" };
  } else if (!jadwal.aktif) {
    return { jobId: null, tanggal: day, status: "mati" };
  } else if (wib.jam !== jadwal.jam) {
    return { jobId: null, tanggal: day, status: "belum" };
  } else if (jadwal.terakhir && selisihHari(jadwal.terakhir, wib.tanggal) < jadwal.setiap) {
    return { jobId: null, tanggal: day, status: "belum" };
  }
  const setiap = jadwal?.setiap ?? 1;
  const dari = setiap > 1 ? mundurHari(day, setiap - 1) : day;
  const ads = jadwal
    ? (jadwal.pengiklan.length ? await rowsFor(user, jadwal.pengiklan) : [])
    : await rowsFor(user, "semua");
  const semuaEco = await ecomobiRows(user);
  const eco = jadwal ? semuaEco.filter((row) => jadwal.affiliate.includes(row.id)) : semuaEco;
  const ids = [...ads, ...eco].map((row) => row.id);
  let iklan: { jobId: string | null; status: string } = { jobId: null, status: "kosong" };
  if (ids.length) {
    const opened = await bukaJob(user, "cron", ids, dari, day, request);
    if (!opened.kosong && opened.work) await opened.work;
    const view = await readJob(opened.jobId);
    iklan = { jobId: opened.jobId, status: view?.status ?? (opened.kosong ? "gagal" : "jalan") };
  }
  let shopee: { status: string } | null = null;
  if (jadwal?.shopee.length) {
    const { tarikSemuaAkun } = await import("@/lib/affiliate/service.server");
    const hasil = await tarikSemuaAkun({ role: "owner", ownerId: user.id, akun: jadwal.shopee, dari, sampai: day, laporan: jadwal.laporan, tampilOtomatis: true });
    shopee = { status: hasil.status };
  }
  if (jadwal) {
    await q(
      `update pengaturan set nilai = $1 where kunci = 'jadwal_tarik'`,
      [JSON.stringify({ ...jadwal, terakhir: wib.tanggal })],
    );
  } else {
    await q(
      `insert into pengaturan (kunci, nilai) values ('tarik_harian_terakhir', $1)
       on conflict (kunci) do update set nilai = excluded.nilai`,
      [wib.tanggal],
    );
  }
  return { jobId: iklan.jobId, tanggal: day, dari, status: iklan.status, shopee };
}

export async function ringkasanBiaya(user: SessionUser, dari: string, sampai: string, kurs?: number) {
  assertDateRange(dari, sampai);
  if (kurs != null && (!Number.isFinite(kurs) || kurs <= 0)) {
    throw new AppError(400, "VALIDATION_ERROR", "Kurs tidak valid", { kurs: "Lebih dari 0, tanpa menebak" });
  }
  const params: unknown[] = [dari, sampai];
  let ownerSql = "";
  if (user.role !== "owner") {
    params.push(user.id);
    ownerSql = ` and koneksi_id in (select id from koneksi_api where owner_id = $${params.length})`;
  }
  const biaya = await q<{ tanggal: string; kode: string; jumlah: string }>(
    `select tanggal::text as tanggal, kode_mata_uang as kode, sum(spend) as jumlah
     from ads_daily_stats
     where tanggal >= $1 and tanggal <= $2
       and (zona_id <> '' or not exists (
         select 1 from ads_daily_stats z
         where z.koneksi_id = ads_daily_stats.koneksi_id and z.tanggal = ads_daily_stats.tanggal and z.zona_id <> ''
       ))${ownerSql}
     group by 1, 2`,
    params,
  );
  const masuk = await q<{ tanggal: string; jumlah: string; kode: string }>(
    `select tanggal::text as tanggal, sum(pendapatan) as jumlah, max(kode_mata_uang) as kode
     from affiliate_daily_stats
     where tanggal >= $1 and tanggal <= $2 and advertiser_id = ''${ownerSql}
     group by 1`,
    params,
  );
  const days = new Set<string>([...biaya.map((row) => row.tanggal), ...masuk.map((row) => row.tanggal)]);
  const items = [...days].sort().map((tanggal) => {
    const biayaIklan = biaya
      .filter((row) => row.tanggal === tanggal)
      .map((row) => ({ jumlah: Number(row.jumlah), kode: row.kode }));
    const rev = masuk.find((row) => row.tanggal === tanggal);
    const pendapatanAfiliasi = rev ? Number(rev.jumlah) : 0;
    const kodePendapatan = rev?.kode ?? "IDR";
    const codes = [...new Set(biayaIklan.map((row) => row.kode))];
    let untung: number | null = null;
    if (codes.length === 0) untung = pendapatanAfiliasi;
    else if (codes.length === 1 && codes[0] === kodePendapatan) untung = pendapatanAfiliasi - (biayaIklan[0]?.jumlah ?? 0);
    else if (codes.length === 1 && kurs != null) untung = pendapatanAfiliasi - (biayaIklan[0]?.jumlah ?? 0) * kurs;
    return { tanggal, biayaIklan, pendapatanAfiliasi, kodePendapatan, untung };
  });
  return { dari, sampai, kurs: kurs ?? null, items };
}
