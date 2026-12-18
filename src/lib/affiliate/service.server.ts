import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { AppError, assertDataConfig, assertDateRange } from "./config.server";
import { decryptToken, encryptToken, tokenHint } from "./crypto.server";
import { q, tx } from "./db.server";
import { judgeShopeeResponse, normalizeCookieSitus, normalizeShopeeToken, type ShopeeProbe } from "./shopee-token.ts";
import { SHOPEE_READ_ENDPOINTS } from "./sources";
import { assertShopeeHourlyLimit, buildShopeeHeaders, logShopeeCall, markShopeeExpired, shopeeFetch, type ShopeeCallDetail } from "./shopee-http.ts";
import { rollupJobStatus, PULL_HENTI, konkurensiShopee, PULL_BATAS_MS, SHOPEE_PAGE_SIZE, tulisKonversi, rekapKonversi, type FlatRow, type PullOutcome } from "./shopee-pull.ts";
import { SUMBER_CATATAN } from "./shopee-sumber.ts";
import { menitValid, teksDurasi, type Titik } from "@/lib/status/durasi.ts";
import { pesanGalat } from "@/lib/koneksi/galat.ts";
import { muatRingkas, terapkanStatus, tulisRiwayat, type AsalStatus } from "@/lib/status/riwayat.server.ts";

export type AccountItem = {
  id: string;
  label: string;
  tokenHint: string | null;
  tokenStatus: string;
  tokenCheckedAt: string | null;
  lastPullAt: string | null;
  lastErrorCode: string | null;
  aktifSejak: string | null;
  pertamaValidAt: string | null;
  aktifHari: number | null;
  uptime30: number | null;
  titik14: Titik[];
  barisStatus: string;
  intervalCekMenit: number | null;
  folderId: string | null;
  urutan: number;
  situs?: string | null;
  tarikStatus?: string | null;
  tarikHalaman?: number | null;
  tarikPesanan?: number | null;
  tarikPada?: string | null;
};

type AccountRow = {
  id: string;
  label: string;
  token_enc: string | null;
  token_hint: string | null;
  token_status: string;
  token_checked_at: Date | null;
  last_pull_at: Date | null;
  last_error_code: string | null;
  deleted_at: Date | null;
  aktif_sejak?: Date | null;
  pertama_valid_at?: Date | null;
  interval_cek_menit?: number | null;
  folder_id?: string | null;
  urutan?: number | null;
  situs?: string | null;
};

const hits = new Map<string, number[]>();

async function probeToken(token: string): Promise<ShopeeProbe> {
  const url = SHOPEE_READ_ENDPOINTS[0];
  if (!url) return { kind: "unavailable", detail: { httpStatus: 0, shopeeCode: null, shopeeMsg: "" } };
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
      headers: buildShopeeHeaders(token, "affiliate.shopee.co.id", false),
    });
    const text = await response.text();
    return judgeShopeeResponse(response.status, text);
  } catch {
    return { kind: "unavailable", detail: { httpStatus: 0, shopeeCode: null, shopeeMsg: "" } };
  }
}

function allow(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

function tooMany(): never {
  throw new AppError(429, "RATE_LIMITED", "Terlalu banyak permintaan. Coba lagi nanti.");
}

function iso(value: Date | string | null): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function toItem(row: AccountRow): AccountItem {
  const aktif = row.aktif_sejak ? new Date(row.aktif_sejak) : null;
  const dicek = row.token_checked_at ? new Date(row.token_checked_at) : null;
  const durasi = teksDurasi({
    status: row.token_status,
    aktifSejak: aktif && !Number.isNaN(aktif.getTime()) ? aktif : null,
    dicekPada: dicek && !Number.isNaN(dicek.getTime()) ? dicek : null,
    kode: row.last_error_code,
  });
  return {
    id: row.id,
    label: row.label,
    tokenHint: row.token_hint,
    tokenStatus: row.token_status,
    tokenCheckedAt: iso(row.token_checked_at),
    lastPullAt: iso(row.last_pull_at),
    lastErrorCode: row.last_error_code,
    aktifSejak: iso(row.aktif_sejak ?? null),
    pertamaValidAt: iso(row.pertama_valid_at ?? null),
    aktifHari: durasi.aktifHari,
    uptime30: null,
    titik14: Array.from({ length: 14 }, () => "abu"),
    barisStatus: durasi.baris,
    intervalCekMenit: row.interval_cek_menit ?? null,
    folderId: row.folder_id ?? null,
    urutan: row.urutan ?? 0,
    situs: row.situs ?? null,
  };
}

async function withUptime(items: AccountItem[], timeoutMs?: number): Promise<AccountItem[]> {
  const ringkas = await muatRingkas(items.map((item) => item.id), new Date(), timeoutMs);
  return items.map((item) => {
    const extra = ringkas.get(item.id);
    return extra ? { ...item, titik14: extra.titik14, uptime30: extra.uptime30 } : item;
  });
}

function cleanToken(raw: unknown): string {
  return normalizeShopeeToken(raw);
}

function probeFailure(probe: ShopeeProbe, where: "save" | "check"): AppError | null {
  if (probe.kind === "valid") return null;
  const detail = probe.detail;
  if (probe.kind === "limited") {
    return new AppError(429, "SHOPEE_RATE_LIMITED", "Shopee membatasi permintaan. Coba lagi beberapa menit lagi.", undefined, detail);
  }
  if (probe.kind === "kedaluwarsa") {
    if (where === "check") {
      return new AppError(422, "TOKEN_EXPIRED", "Token akun ini kedaluwarsa. Perbarui di halaman Akun.", undefined, detail);
    }
    return new AppError(400, "TOKEN_INVALID", "Token tidak valid. Ambil token baru lalu tempel ulang.", undefined, detail);
  }
  return new AppError(502, "SHOPEE_UNAVAILABLE", "Shopee sedang tidak bisa dihubungi.", undefined, detail);
}

function cleanLabel(raw: unknown): string {
  const label = String(raw ?? "").trim();
  if (label.length < 1 || label.length > 40) {
    throw new AppError(400, "VALIDATION_ERROR", "Label tidak valid", {
      label: "Label 1–40 karakter",
    });
  }
  return label;
}

async function markDecryptFailure(id: string, asal: AsalStatus = "manual"): Promise<string> {
  await terapkanStatus({ jenis: "shopee", refId: id, status: "error", kode: "TOKEN_INVALID", asal });
  return new Date().toISOString();
}

function rejectProbe(probed: ShopeeProbe): void {
  const err = probeFailure(probed, "save");
  if (err) throw err;
}

export async function listAccounts(ownerId: string): Promise<AccountItem[]> {
  assertDataConfig();
  const rows = await q<AccountRow>(
    `select id, label, token_enc, token_hint, token_status, token_checked_at,
            last_pull_at, last_error_code, deleted_at, aktif_sejak, pertama_valid_at, interval_cek_menit,
            folder_id, urutan, situs
     from affiliate_accounts
     where owner_user_id = $1
     order by urutan, label`,
    [ownerId],
    2_000,
  );
  const items = rows.map(toItem);
  await tempelStatusTarik(items);
  try {
    return await withUptime(items, 1_500);
  } catch (err) {
    const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
    console.error(`daftar akun: uptime dilewati: ${message}`);
    return items;
  }
}

const SITUS_HEADER = {
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "accept-language": "id-ID,id;q=0.9,en;q=0.8",
  "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
};

async function proxyTersimpan(): Promise<string> {
  const rows = await q<{ nilai: string }>(`select nilai from pengaturan where kunci = 'situs_proxy'`);
  return (rows[0]?.nilai ?? "").trim();
}

type HasilSitus = { status: number; url: string; tantangan: boolean };

const HALAMAN_TANTANGAN = /just a moment|cf-challenge|turnstile|checking your browser/i;

type SidikRes = {
  status: number;
  url: string;
  headers: { get(name: string): string | null };
  text(): Promise<string>;
};

let sidikFetch: ((url: string, init: Record<string, unknown>) => Promise<SidikRes>) | null | undefined;

async function ambilSidik() {
  if (sidikFetch !== undefined) return sidikFetch;
  try {
    const nama = "wreq-js";
    const mod = (await import(nama)) as {
      fetch: (url: string, init: Record<string, unknown>) => Promise<SidikRes>;
    };
    sidikFetch = mod.fetch;
  } catch {
    sidikFetch = null;
  }
  return sidikFetch;
}

async function lewatSidik(url: string, cookie: string, proxy: string): Promise<HasilSitus | null> {
  const minta = await ambilSidik();
  if (!minta) return null;
  const jawab = await minta(url, {
    browser: "chrome_149",
    os: "windows",
    proxy,
    redirect: "manual",
    timeout: 20_000,
    headers: {
      cookie,
      "accept-language": "id-ID,id;q=0.9,en;q=0.8",
    },
  });
  const teks = (await jawab.text()).slice(0, 12_000);
  const lokasi = jawab.headers.get("location") ?? "";
  return {
    status: jawab.status,
    url: lokasi ? new URL(lokasi, url).toString() : url,
    tantangan: HALAMAN_TANTANGAN.test(teks),
  };
}

type PwBrowser = {
  close(): Promise<void>;
  newContext(opsi: Record<string, unknown>): Promise<{
    addCookies(kue: Array<{ name: string; value: string; domain: string; path: string }>): Promise<void>;
    newPage(): Promise<{
      goto(alamat: string, opsi: { waitUntil: string; timeout: number }): Promise<{ status(): number } | null>;
      title(): Promise<string>;
      content(): Promise<string>;
      url(): string;
      waitForTimeout(ms: number): Promise<void>;
    }>;
  }>;
};

function pecahProxy(proxy: string): { server: string; username?: string; password?: string } | null {
  try {
    const gerbang = new URL(proxy.includes("://") ? proxy : `http://${proxy}`);
    if (!gerbang.hostname) return null;
    return {
      server: `${gerbang.protocol}//${gerbang.hostname}${gerbang.port ? `:${gerbang.port}` : ""}`,
      username: gerbang.username ? decodeURIComponent(gerbang.username) : undefined,
      password: gerbang.password ? decodeURIComponent(gerbang.password) : undefined,
    };
  } catch {
    return null;
  }
}

async function lewatBrowser(url: string, cookie: string, proxy: string): Promise<HasilSitus | null> {
  const gerbang = pecahProxy(proxy);
  if (!gerbang) return null;
  let browser: PwBrowser | null = null;
  try {
    const nama = "playwright";
    const mod = (await import(nama)) as {
      chromium: { launch(opsi: Record<string, unknown>): Promise<PwBrowser> };
    };
    browser = await mod.chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
      proxy: {
        server: gerbang.server,
        username: gerbang.username,
        password: gerbang.password,
      },
    });
    const host = new URL(url).hostname.replace(/^www\./, "");
    const konteks = await browser.newContext({
      locale: "id-ID",
      userAgent: SITUS_HEADER["user-agent"],
    });
    const kue = cookie
      .split(";")
      .map((bagian) => {
        const potong = bagian.trim();
        const sama = potong.indexOf("=");
        if (sama <= 0) return null;
        return {
          name: potong.slice(0, sama).trim(),
          value: potong.slice(sama + 1).trim(),
          domain: `.${host}`,
          path: "/",
        };
      })
      .filter((item): item is { name: string; value: string; domain: string; path: string } => Boolean(item?.name));
    if (kue.length) await konteks.addCookies(kue);
    const halaman = await konteks.newPage();
    const jawab = await halaman.goto(url, { waitUntil: "domcontentloaded", timeout: 25_000 });
    for (let i = 0; i < 12; i += 1) {
      const judul = await halaman.title();
      if (!HALAMAN_TANTANGAN.test(judul)) break;
      await halaman.waitForTimeout(1_000);
    }
    const judul = await halaman.title();
    const teks = (await halaman.content()).slice(0, 12_000);
    const tantangan = HALAMAN_TANTANGAN.test(`${judul} ${teks}`);
    return {
      status: tantangan ? jawab?.status() || 403 : jawab?.status() || 200,
      url: halaman.url() || url,
      tantangan,
    };
  } catch {
    return null;
  } finally {
    await browser?.close().catch(() => undefined);
  }
}

function lewatProxy(url: string, cookie: string, proxy: string): Promise<{ status: number; location: string }> {
  const tujuan = new URL(url);
  const gerbang = new URL(proxy);
  const auth = gerbang.username
    ? Buffer.from(`${decodeURIComponent(gerbang.username)}:${decodeURIComponent(gerbang.password)}`).toString("base64")
    : "";
  return new Promise((resolve, reject) => {
    const sambung = httpRequest({
      host: gerbang.hostname,
      port: gerbang.port || (gerbang.protocol === "https:" ? 443 : 80),
      method: "CONNECT",
      path: `${tujuan.hostname}:443`,
      headers: auth ? { "Proxy-Authorization": `Basic ${auth}` } : {},
      timeout: 15_000,
    });
    const gagal = (err: Error) => {
      sambung.destroy();
      reject(err);
    };
    sambung.on("error", gagal);
    sambung.on("timeout", () => gagal(new Error("proxy timeout")));
    sambung.on("connect", (res, socket) => {
      if (res.statusCode !== 200) {
        socket.destroy();
        reject(new Error("proxy ditolak"));
        return;
      }
      const minta = httpsRequest(
        {
          host: tujuan.hostname,
          path: `${tujuan.pathname}${tujuan.search}`,
          method: "GET",
          socket,
          agent: false,
          timeout: 15_000,
          headers: { ...SITUS_HEADER, cookie, host: tujuan.hostname },
        } as unknown as Parameters<typeof httpsRequest>[0],
        (jawab) => {
          jawab.resume();
          resolve({ status: jawab.statusCode ?? 0, location: String(jawab.headers.location ?? "") });
        },
      );
      minta.on("error", gagal);
      minta.end();
    });
    sambung.end();
  });
}

async function fetchSitus(urlAwal: string, cookie: string, proxy: string): Promise<HasilSitus> {
  let url = urlAwal;
  for (let langkah = 0; langkah < 5; langkah += 1) {
    if (proxy) {
      try {
        const sidik = await lewatSidik(url, cookie, proxy);
        if (sidik) {
          const macet = sidik.tantangan || sidik.status === 0 || sidik.status === 403 || sidik.status === 503;
          if (macet) {
            const lewat = await lewatBrowser(url, cookie, proxy);
            if (lewat) return lewat;
          }
          if (sidik.tantangan) return sidik;
          if (sidik.status >= 300 && sidik.status < 400 && sidik.url !== url) {
            url = sidik.url;
            continue;
          }
          return { status: sidik.status, url, tantangan: false };
        }
      } catch {
        // Sidik gagal, lanjut lewat koneksi proxy biasa.
      }
    }
    let status = 0;
    let location = "";
    if (proxy) {
      const lewat = await lewatProxy(url, cookie, proxy);
      status = lewat.status;
      location = lewat.location;
    } else {
      const response = await fetch(url, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(15_000),
        headers: { ...SITUS_HEADER, cookie },
      });
      status = response.status;
      location = response.headers.get("location") ?? "";
    }
    if (status >= 300 && status < 400 && location) {
      url = new URL(location, url).toString();
      continue;
    }
    return { status, url, tantangan: false };
  }
  return { status: 0, url, tantangan: false };
}

async function probeSitus(host: string, cookie: string): Promise<ShopeeProbe> {
  const proxy = await proxyTersimpan();
  const daftar = host.startsWith("www.") ? [host] : [host, `www.${host}`];
  let terakhir: ShopeeProbe = { kind: "unavailable", detail: { httpStatus: 0, shopeeCode: null, shopeeMsg: "" } };
  for (const nama of daftar) {
    try {
      const response = await fetchSitus(`https://${nama}/`, cookie, proxy);
      if (response.status === 401 || /\/(login|signin|sign-in|masuk)(\/|$|\?)/i.test(response.url)) {
        return { kind: "kedaluwarsa", detail: { httpStatus: response.status, shopeeCode: null, shopeeMsg: "" } };
      }
      if (response.status === 429) return { kind: "limited", detail: { httpStatus: 429, shopeeCode: null, shopeeMsg: "" } };
      if (response.tantangan) {
        terakhir = { kind: "unavailable", detail: { httpStatus: response.status || 403, shopeeCode: null, shopeeMsg: "" } };
        continue;
      }
      if (response.status >= 200 && response.status < 400) return { kind: "valid", detail: { httpStatus: response.status, shopeeCode: null, shopeeMsg: "" } };
      terakhir = { kind: "unavailable", detail: { httpStatus: response.status, shopeeCode: null, shopeeMsg: "" } };
    } catch {
      terakhir = { kind: "unavailable", detail: { httpStatus: 0, shopeeCode: null, shopeeMsg: "" } };
    }
  }
  return terakhir;
}

export async function createAccount(
  ownerId: string,
  labelRaw: unknown,
  tokenRaw: unknown,
  bebas = false,
): Promise<AccountItem> {
  assertDataConfig();
  if (!allow(`akun:${ownerId}`, 20, 60 * 60 * 1000)) tooMany();
  const label = cleanLabel(labelRaw);
  let situs: { header: string; host: string } | null = null;
  let token = "";
  if (bebas) {
    situs = normalizeCookieSitus(tokenRaw, label);
    token = situs.header;
  } else {
    try {
      token = cleanToken(tokenRaw);
    } catch (err) {
      const pesan = err instanceof Error ? err.message : "";
      if (!/affiliate\.shopee\.co\.id/i.test(pesan)) throw err;
      situs = normalizeCookieSitus(tokenRaw, label);
      token = situs.header;
    }
  }
  let statusAwal = "valid";
  if (situs) {
    const probed = await probeSitus(situs.host, token);
    statusAwal = probed.kind === "valid" ? "valid" : probed.kind === "kedaluwarsa" ? "kedaluwarsa" : "belum_dicek";
  } else {
    rejectProbe(await probeToken(token));
  }
  const enc = encryptToken(token);
  const hint = tokenHint(token);
  const checked = new Date().toISOString();
  try {
    const rows = await q<AccountRow>(
      `insert into affiliate_accounts
         (owner_user_id, label, token_enc, token_hint, token_status, token_checked_at, last_error_code, aktif_sejak, pertama_valid_at, situs)
       values ($1, $2, $3, $4, $7, $5, null, case when $7 = 'valid' then $5::timestamptz else null end, case when $7 = 'valid' then $5::timestamptz else null end, $6)
       returning id, label, token_enc, token_hint, token_status, token_checked_at,
                 last_pull_at, last_error_code, deleted_at, aktif_sejak, pertama_valid_at, interval_cek_menit, situs`,
      [ownerId, label, enc, hint, checked, situs?.host ?? null, statusAwal],
    );
    const item = rows[0]!;
    await tulisRiwayat({ jenis: "shopee", refId: item.id, status: "valid", kode: null, asal: "manual" });
    return toItem(item);
  } catch (err) {
    if (typeof err === "object" && err && "code" in err && err.code === "23505") {
      throw new AppError(409, "LABEL_EXISTS", "Nama akun sudah dipakai.");
    }
    throw err;
  }
}

export async function updateAccount(
  ownerId: string,
  id: string,
  body: { label?: unknown; token?: unknown },
): Promise<AccountItem> {
  assertDataConfig();
  const existing = await q<AccountRow>(
    `select id, situs from affiliate_accounts
     where id = $1 and owner_user_id = $2 and deleted_at is null`,
    [id, ownerId],
  );
  if (!existing.length) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");

  const label = body.label === undefined ? null : cleanLabel(body.label);
  const mentah = body.token === undefined || String(body.token).trim() === "" ? null : body.token;
  const situsBaru = mentah && existing[0]?.situs ? normalizeCookieSitus(mentah, label ?? existing[0].situs) : null;
  const token = mentah == null ? null : situsBaru ? situsBaru.header : cleanToken(mentah);
  if (label === null && token === null) {
    throw new AppError(400, "VALIDATION_ERROR", "Tidak ada yang diubah");
  }
  let enc: string | null = null;
  let hint: string | null = null;
  if (token) {
    const probed = situsBaru ? await probeSitus(situsBaru.host, token) : await probeToken(token);
    const gagal = probeFailure(probed, "save");
    if (gagal) throw gagal;
    enc = encryptToken(token);
    hint = tokenHint(token);
  }
  const checked = new Date().toISOString();
  try {
    const rows = await q<AccountRow>(
      `update affiliate_accounts set
         label = coalesce($3, label),
         token_enc = case when $4::text is null then token_enc else $4 end,
         token_hint = case when $5::text is null then token_hint else $5 end,
         token_status = case when $4::text is null then token_status else 'valid' end,
         token_checked_at = case when $4::text is null then token_checked_at else $6::timestamptz end,
         last_error_code = case when $4::text is null then last_error_code else null end,
         aktif_sejak = case when $4::text is null then aktif_sejak else coalesce(aktif_sejak, $6::timestamptz) end,
         pertama_valid_at = case when $4::text is null then pertama_valid_at else coalesce(pertama_valid_at, $6::timestamptz) end,
         updated_at = now()
       where id = $1 and owner_user_id = $2 and deleted_at is null
       returning id, label, token_enc, token_hint, token_status, token_checked_at,
                 last_pull_at, last_error_code, deleted_at, aktif_sejak, pertama_valid_at, interval_cek_menit`,
      [id, ownerId, label, enc, hint, token ? checked : null],
    );
    if (!rows[0]) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
    if (token) await tulisRiwayat({ jenis: "shopee", refId: id, status: "valid", kode: null, asal: "manual" });
    return toItem(rows[0]);
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (typeof err === "object" && err && "code" in err && err.code === "23505") {
      throw new AppError(409, "LABEL_EXISTS", "Nama akun sudah dipakai.");
    }
    throw err;
  }
}

export async function deleteAccount(ownerId: string, id: string): Promise<void> {
  assertDataConfig();
  const rows = await q(
    `update affiliate_accounts
     set token_enc = null, token_hint = null, token_status = 'dihapus',
         deleted_at = now(), updated_at = now()
     where id = $1 and owner_user_id = $2 and deleted_at is null
     returning id`,
    [id, ownerId],
  );
  if (!rows.length) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
}

export async function checkToken(
  ownerId: string,
  id: string,
  asal: AsalStatus = "manual",
): Promise<{ tokenStatus: string; tokenCheckedAt: string; status: string; kode: string | null }> {
  assertDataConfig();
  if (asal === "manual" && !allow(`cek:${ownerId}`, 20, 60 * 60 * 1000)) tooMany();
  const rows = await q<AccountRow>(
    `select id, token_enc, token_status, situs from affiliate_accounts
     where id = $1 and owner_user_id = $2 and deleted_at is null`,
    [id, ownerId],
  );
  const row = rows[0];
  if (!row) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
  if (!row.token_enc) {
    await markDecryptFailure(id, asal);
    throw new AppError(400, "TOKEN_INVALID", "Token tidak valid. Ambil token baru lalu tempel ulang.");
  }
  let plain: string;
  try {
    plain = decryptToken(row.token_enc);
  } catch {
    await markDecryptFailure(id, asal);
    throw new AppError(400, "TOKEN_INVALID", "Token tidak valid. Ambil token baru lalu tempel ulang.");
  }
  const situsAkun = Boolean(row.situs && !/shopee\.co\.id$/i.test(row.situs));
  const probed = situsAkun ? await probeSitus(row.situs!, plain) : await probeToken(plain);
  const checked = new Date().toISOString();
  if (situsAkun) {
    if (probed.kind === "kedaluwarsa") {
      await terapkanStatus({ jenis: "shopee", refId: id, status: "kedaluwarsa", kode: "TOKEN_EXPIRED", asal });
      throw new AppError(422, "TOKEN_EXPIRED", "Cookie situs ini ditolak. Tempel cookie yang masih login.");
    }
    if (probed.kind !== "valid") {
      await terapkanStatus({ jenis: "shopee", refId: id, status: "error", kode: "SITUS_TIDAK_TERBUKA", asal });
      return { tokenStatus: "error", tokenCheckedAt: checked, status: "error", kode: "SITUS_TIDAK_TERBUKA" };
    }
    await terapkanStatus({ jenis: "shopee", refId: id, status: "valid", kode: null, asal });
    return { tokenStatus: "valid", tokenCheckedAt: checked, status: "valid", kode: null };
  }
  const failure = probeFailure(probed, "check");
  if (failure) {
    if (probed.kind === "kedaluwarsa") {
      await terapkanStatus({ jenis: "shopee", refId: id, status: "kedaluwarsa", kode: "TOKEN_EXPIRED", asal });
    } else {
      await terapkanStatus({ jenis: "shopee", refId: id, status: "error", kode: failure.code, asal, ubahStatus: false });
    }
    throw failure;
  }
  await terapkanStatus({ jenis: "shopee", refId: id, status: "valid", kode: null, asal });
  return { tokenStatus: "valid", tokenCheckedAt: checked, status: "valid", kode: null };
}

export async function checkTokenAuto(id: string) {
  const rows = await q<{ owner_user_id: string }>(
    `select owner_user_id from affiliate_accounts where id = $1 and deleted_at is null`,
    [id],
  );
  const ownerId = rows[0]?.owner_user_id;
  if (!ownerId) return { status: "error", kode: "NOT_FOUND" };
  try {
    const result = await checkToken(ownerId, id, "otomatis");
    return { status: result.status, kode: result.kode };
  } catch (err) {
    const kode = err instanceof AppError ? err.code : "ERROR";
    const status = kode === "TOKEN_EXPIRED" ? "kedaluwarsa" : "error";
    return { status, kode };
  }
}

export async function setIntervalAkun(ownerId: string, id: string, menit: number | null) {
  assertDataConfig();
  if (menit != null && !menitValid(menit)) {
    throw new AppError(400, "VALIDATION_ERROR", "Interval tidak valid", { menit: "15, 30, 60, 120, 360, 720, 1440, atau kosong" });
  }
  const rows = await q<{ id: string }>(
    `update affiliate_accounts set interval_cek_menit = $3, updated_at = now()
     where id = $1 and owner_user_id = $2 and deleted_at is null returning id`,
    [id, ownerId, menit],
  );
  if (!rows[0]) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
  return { id, intervalCekMenit: menit };
}

export type JobHasil = {
  accountId?: string;
  label: string;
  tanggal?: string;
  status: string;
  jumlahBaris: number;
  errorCode: string | null;
  detail?: ShopeeCallDetail | null;
  halaman?: number;
  pageSize?: number;
  total?: number;
};

function hariAntara(dari: string, sampai: string): string[] {
  const out: string[] = [];
  const start = Date.parse(`${dari.slice(0, 10)}T00:00:00Z`);
  const end = Date.parse(`${sampai.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return [];
  for (let t = start; t <= end; t += 86_400_000) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

function bacaHasil(value: unknown): JobHasil[] {
  if (Array.isArray(value)) return value as JobHasil[];
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? (parsed as JobHasil[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function adaTanggalSelesai(hasil: JobHasil[]): boolean {
  return hasil.some((row) => Boolean(row.tanggal) && (row.status === "selesai" || row.status === "sebagian"));
}

function jumlahPesananHasil(hasil: JobHasil[]): number {
  const bertanggal = hasil.filter((row) => row.tanggal);
  const sumber = bertanggal.length ? bertanggal : hasil;
  return sumber.reduce((sum, row) => sum + (Number(row.jumlahBaris) || 0), 0);
}

async function tempelStatusTarik(items: AccountItem[]): Promise<void> {
  if (!items.length) return;
  try {
    const rows = await q<{
      id: string;
      status: string;
      kursor: number;
      pada: Date | null;
      hasil: unknown;
    }>(
      `select distinct on (x.account_id)
         x.account_id::text as id,
         j.status,
         j.kursor,
         coalesce(j.finished_at, j.progress_at, j.started_at) as pada,
         j.hasil
       from pull_jobs j
       cross join lateral unnest(j.account_ids) as x(account_id)
       where x.account_id = any($1::uuid[])
       order by x.account_id, coalesce(j.progress_at, j.finished_at, j.started_at) desc nulls last`,
      [items.map((item) => item.id)],
      2_000,
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    for (const item of items) {
      const row = byId.get(item.id);
      if (!row) continue;
      const hasil = bacaHasil(row.hasil);
      const dariHasil = hasil.reduce((max, entri) => Math.max(max, Number(entri.halaman) || 0), 0);
      const halaman = Math.max(Number(row.kursor) || 0, dariHasil);
      item.tarikStatus = row.status;
      item.tarikHalaman = halaman > 0 ? halaman : null;
      item.tarikPesanan = jumlahPesananHasil(hasil);
      item.tarikPada = iso(row.pada);
    }
  } catch (err) {
    console.error(`status tarik kartu: ${pesanErr(err)}`);
  }
}

async function lepasMacet(): Promise<void> {
  try {
    const rows = await q<{ id: string }>(
      `select id from pull_jobs
       where status = 'jalan'
         and coalesce(progress_at, started_at) < now() - interval '20 minutes'`,
      [],
      3_000,
    );
    for (const row of rows) {
      try {
        await tutupPaksa(row.id, "PULL_TIMEOUT");
      } catch (err) {
        const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
        console.error(`bersih job ${row.id.slice(0, 8)}: ${message}`);
      }
    }
    const antri = await q<{ id: string }>(
      `select id from pull_jobs
       where status = 'antri'
         and coalesce(progress_at, started_at) is not null
         and coalesce(progress_at, started_at) < now() - interval '20 minutes'`,
      [],
      3_000,
    );
    for (const row of antri) {
      try {
        await tutupPaksa(row.id, "PULL_TIMEOUT");
      } catch (err) {
        const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
        console.error(`bersih antre ${row.id.slice(0, 8)}: ${message}`);
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
    console.error(`bersih job macet dilewati: ${message}`);
  }
}

async function adaBarisTersimpan(jobId: string): Promise<boolean> {
  const rows = await q<{ ada: number }>(
    `select 1 as ada
     from pull_jobs j
     join affiliate_conversions c on c.account_id = any(j.account_ids)
     where j.id = $1 and c.tanggal between j.dari and j.sampai
     limit 1`,
    [jobId],
    3_000,
  );
  return Boolean(rows[0]);
}

async function tutupPaksa(jobId: string, code: "PULL_TIMEOUT" | "DIBATALKAN" | "SHOPEE_UNAVAILABLE"): Promise<boolean> {
  const rows = await q<{ hasil: unknown }>(
    `select hasil from pull_jobs where id = $1 and status in ('antri','jalan')`,
    [jobId],
    3_000,
  );
  const row = rows[0];
  if (!row) return false;
  const hasil = bacaHasil(row.hasil);
  const tersimpan = hasil.some((item) => item.jumlahBaris > 0) || (await adaBarisTersimpan(jobId));
  if (!hasil.some((item) => item.errorCode === code)) {
    hasil.push({
      label: code === "PULL_TIMEOUT" ? "batas waktu" : code === "DIBATALKAN" ? "dibatalkan" : "tarikan",
      status: tersimpan ? "sebagian" : "gagal",
      jumlahBaris: 0,
      errorCode: code,
      detail: null,
    });
  }
  const status = adaTanggalSelesai(hasil) || tersimpan ? "sebagian" : "gagal";
  const updated = await q<{ id: string }>(
    `update pull_jobs
     set status = $2, hasil = $3::jsonb, finished_at = now(), lease_until = null
     where id = $1 and status in ('antri','jalan')
     returning id`,
    [jobId, status, JSON.stringify(hasil)],
    3_000,
  );
  return Boolean(updated[0]);
}

async function tulisStatusTerhenti(jobId: string, tambahan: JobHasil[]): Promise<void> {
  const rows = await q<{ hasil: unknown }>(`select hasil from pull_jobs where id = $1`, [jobId]);
  const merged = bacaHasil(rows[0]?.hasil);
  const batal = merged.some((row) => row.errorCode === "DIBATALKAN");
  for (const item of tambahan) {
    if (!item.tanggal) continue;
    const next = batal && item.errorCode === "PULL_TIMEOUT" ? { ...item, errorCode: "DIBATALKAN" } : item;
    const idx = merged.findIndex((row) => row.accountId === next.accountId && row.tanggal === next.tanggal);
    if (idx >= 0) merged[idx] = next;
    else merged.push(next);
  }
  const status = adaTanggalSelesai(merged) || merged.some((row) => Boolean(row.tanggal) && row.jumlahBaris > 0) ? "sebagian" : "gagal";
  const punyaTanggal = new Set(merged.filter((row) => row.tanggal && row.accountId).map((row) => row.accountId));
  const bersih = merged.filter((row) => row.tanggal || !row.accountId || !punyaTanggal.has(row.accountId));
  await q(
    `update pull_jobs
     set status = $2, hasil = $3::jsonb, finished_at = coalesce(finished_at, now()), lease_until = null
     where id = $1 and status in ('antri','jalan','gagal','sebagian')`,
    [jobId, status, JSON.stringify(bersih)],
  );
}

async function jobMasihJalan(jobId: string): Promise<boolean> {
  const rows = await q<{ id: string }>(
    `select id from pull_jobs where id = $1 and status in ('antri','jalan')`,
    [jobId],
  );
  return Boolean(rows[0]);
}

async function tulisHasil(jobId: string, hasil: JobHasil[], selesai: boolean, token?: string): Promise<boolean> {
  const status = selesai ? rollupJobStatus(hasil.map((row) => row.errorCode)) : "jalan";
  const rows = await q<{ id: string }>(
    `update pull_jobs
     set hasil = $2::jsonb, status = $3,
         finished_at = case when $4::boolean then now() else finished_at end,
         lease_until = case when $4::boolean then null else lease_until end
     where id = $1 and status in ('antri','jalan')
       and ($5::uuid is null or lease_token = $5::uuid)
     returning id`,
    [jobId, JSON.stringify(hasil), status, selesai, token ?? null],
  );
  if (selesai && rows[0] && (status === "selesai" || status === "sebagian")) void tampilJikaOtomatis(jobId);
  return Boolean(rows[0]);
}

async function tampilJikaOtomatis(jobId: string): Promise<void> {
  try {
    const meta = await q<{ ids: string[]; dari: string; sampai: string; tampil: boolean }>(
      `select account_ids::text[] as ids, dari::text as dari, sampai::text as sampai, tampil_otomatis as tampil
       from pull_jobs where id = $1`,
      [jobId],
    );
    const row = meta[0];
    if (!row?.tampil || !row.ids?.length) return;
    await tampilkanShopee(row.ids, String(row.dari).slice(0, 10), String(row.sampai).slice(0, 10));
  } catch (err) {
    console.error(`tampil otomatis: ${pesanErr(err)}`);
  }
}

export type LaporanTarik = "pesanan" | "klik";

export function normalLaporan(value: unknown): LaporanTarik[] {
  if (value == null || value === "") return ["pesanan", "klik"];
  const raw = Array.isArray(value) ? value : [value];
  const bersih = raw.map((item) => String(item).trim()).filter(Boolean);
  if (!bersih.length) return ["pesanan", "klik"];
  const out: LaporanTarik[] = [];
  for (const item of bersih) {
    if ((item === "pesanan" || item === "klik") && !out.includes(item)) out.push(item);
  }
  if (!out.length) throw new AppError(400, "VALIDATION_ERROR", "Pilih minimal satu laporan.");
  return out;
}

const LANGKAH_HALAMAN = 1;
const TARIK_TX = { kunciMs: 2_000, pernyataanMs: 15_000 };
const KLAIM_TX = { kunciMs: 2_000, pernyataanMs: 3_000 };
const BALAS_TARIK_MS = 4_000;

function pesanErr(err: unknown): string {
  return err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
}

function leaseKosong(until: Date | string | null | undefined): boolean {
  if (!until) return true;
  const time = new Date(until).getTime();
  return !Number.isFinite(time) || time <= Date.now();
}

type KlaimTarik = { id: string; token: string };

async function klaimLease(jobId?: string): Promise<KlaimTarik | null> {
  try {
    return await tx(async (query) => {
      await query(`select set_config('lock_timeout', '2s', true)`);
      await query(`select set_config('statement_timeout', '3s', true)`);
      const kandidat = await query<{ id: string; account_ids: string[] }>(
        `select p.id::text as id, p.account_ids::text[] as account_ids
         from pull_jobs p
         where (
           ($1::uuid is not null and p.id = $1::uuid and p.status in ('antri','jalan')
             and (p.lease_until is null or p.lease_until < now()))
           or ($1::uuid is null and (
             p.status = 'antri'
             or (
               p.status = 'jalan'
               and (p.lease_until is null or p.lease_until < now())
             )
           ))
         )
         and (
           select count(*)::int from pull_jobs a
           where a.status = 'jalan' and a.lease_until > now() and a.id <> p.id
         ) < $2::int
         and not exists (
           select 1 from pull_jobs o
           where o.id <> p.id
             and o.status = 'jalan'
             and o.lease_until > now()
             and o.account_ids && p.account_ids
         )
         order by p.prioritas desc, p.id
         limit 1
         for update skip locked`,
        [jobId ?? null, konkurensiShopee()],
      );
      const pilih = kandidat[0];
      if (!pilih?.id) return null;
      for (const accountId of pilih.account_ids ?? []) {
        const kunci = await query<{ ok: boolean }>(
          `select pg_try_advisory_xact_lock(hashtext($1)::bigint) as ok`,
          [`tarik:${accountId}`],
        );
        if (!kunci[0]?.ok) return null;
      }
      const bentrok = await query<{ id: string }>(
        `select o.id::text as id
         from pull_jobs o
         where o.id <> $1::uuid
           and o.status = 'jalan'
           and o.lease_until > now()
           and o.account_ids && $2::uuid[]
         limit 1`,
        [pilih.id, pilih.account_ids],
      );
      if (bentrok[0]) return null;
      const claimed = await query<{ id: string; token: string }>(
        `update pull_jobs
         set status = 'jalan',
             started_at = coalesce(started_at, now()),
             progress_at = now(),
             lease_until = now() + interval '45 seconds',
             lease_token = gen_random_uuid()
         where id = $1::uuid
           and status in ('antri','jalan')
           and (lease_until is null or lease_until < now())
         returning id::text as id, lease_token::text as token`,
        [pilih.id],
      );
      const row = claimed[0];
      if (!row?.id || !row.token) return null;
      return { id: row.id, token: row.token };
    }, KLAIM_TX);
  } catch (err) {
    console.error(`klaim tarik: ${pesanErr(err)}`);
    return null;
  }
}

async function lepasLease(id: string, token: string): Promise<void> {
  await q(
    `update pull_jobs set lease_until = null, lease_token = null
     where id = $1 and lease_token = $2::uuid and status = 'jalan'`,
    [id, token],
    3_000,
  ).catch(() => undefined);
}

async function milikLease(id: string, token: string): Promise<boolean> {
  const rows = await q<{ id: string }>(
    `select id from pull_jobs where id = $1 and lease_token = $2::uuid and status in ('antri','jalan')`,
    [id, token],
    3_000,
  );
  return Boolean(rows[0]);
}

async function dorongSekali(jobId: string | undefined, budgetMs: number, tungguMs: number, tahan = true): Promise<boolean> {
  const claimed = await klaimLease(jobId);
  if (!claimed) return false;
  const { id, token } = claimed;
  const kerja = (async () => {
    try {
      await langkahJob(id, Date.now() + Math.max(1_000, budgetMs), LANGKAH_HALAMAN, token);
    } catch (err) {
      console.error(`langkah tarik ${id.slice(0, 8)}: ${pesanErr(err)}`);
    } finally {
      await lepasLease(id, token);
      try {
        const hidup = await q<{ id: string }>(
          `select id from pull_jobs where id = $1 and status in ('antri','jalan')`,
          [id],
          2_000,
        );
        if (hidup[0]) lanjutLatar();
      } catch {
        /* cron 15 menit tetap lanjut */
      }
    }
  })();
  if (tahan) await ikatLatar(kerja);
  else void kerja;
  if (tungguMs > 0) await Promise.race([kerja, pause(tungguMs)]);
  return true;
}

export async function dorongTarik(budgetMs = 20_000): Promise<void> {
  const batas = Date.now() + Math.min(Math.max(budgetMs, 1_000), 25_000);
  let putaran = 0;
  while (Date.now() + 800 < batas && putaran < 8) {
    putaran += 1;
    if (putaran === 1) await lepasMacet();
    const sisa = batas - Date.now();
    const jalan = await dorongSekali(undefined, Math.min(10_000, sisa), Math.min(10_000, sisa));
    if (!jalan) return;
  }
}

function lanjutLatar(): void {
  if (latarAktif) return;
  latarAktif = true;
  const kerja = (async () => {
    try {
      for (let putaran = 0; putaran < 120; putaran++) {
        const hidup = await q<{ id: string }>(
          `select id from pull_jobs where status in ('antri','jalan') limit 1`,
          [],
          2_000,
        );
        if (!hidup[0]) return;
        const mulai = Date.now();
        await dorongTarik(20_000);
        if (Date.now() - mulai < 1_500) await pause(3_000);
      }
    } catch (err) {
      console.error(`lanjut tarik: ${pesanErr(err)}`);
    } finally {
      latarAktif = false;
      try {
        const masih = await q<{ id: string }>(
          `select id from pull_jobs where status in ('antri','jalan') limit 1`,
          [],
          2_000,
        );
        if (masih[0]) lanjutLatar();
      } catch {
        /* cron menit berikut mengambil yang tersisa */
      }
    }
  })();
  void ikatLatar(kerja);
}

let latarAktif = false;

async function sentuhTarik(jobId: string | undefined, t0: number): Promise<void> {
  const sisa = BALAS_TARIK_MS - (Date.now() - t0);
  if (sisa < 400) return;
  // Jangan menahan balasan: daftar akun harus langsung tampil.
  await dorongSekali(jobId, 10_000, 0, false);
}

async function hitungPesanan(accountId: string, dari: string, sampai: string): Promise<number> {
  try {
    const rows = await q<{ n: number }>(
      `select count(distinct order_id)::int as n
       from affiliate_conversions
       where account_id = $1 and tanggal between $2::date and $3::date`,
      [accountId, dari, sampai],
      3_000,
    );
    return Number(rows[0]?.n ?? 0);
  } catch (err) {
    console.error(`hitung pesanan: ${pesanErr(err)}`);
    return -1;
  }
}

async function tempelPesanan(accountId: string, hasil: JobHasil[]): Promise<boolean> {
  const days = [...new Set(hasil.map((row) => row.tanggal).filter((day): day is string => Boolean(day)))];
  if (!days.length) return false;
  try {
    const rows = await q<{ tanggal: string; n: number }>(
      `select tanggal::text as tanggal, count(distinct order_id)::int as n
       from affiliate_conversions
       where account_id = $1 and tanggal = any($2::date[])
       group by tanggal`,
      [accountId, days],
      3_000,
    );
    const map = new Map(rows.map((row) => [String(row.tanggal).slice(0, 10), Number(row.n) || 0]));
    for (const item of hasil) {
      if (item.accountId !== accountId || !item.tanggal) continue;
      const n = map.get(item.tanggal.slice(0, 10));
      if (n != null) item.jumlahBaris = n;
    }
    return true;
  } catch (err) {
    console.error(`tempel pesanan: ${pesanErr(err)}`);
    return false;
  }
}

export type BarisTarikAkun = {
  id: string;
  label: string;
  status: "sukses" | "sebagian" | "gagal" | "dilewati" | "jalan" | "antri";
  jumlahBaris: number;
  komisiBersihIdr: number;
  klik: number | null;
  halaman?: number;
  persen?: number | null;
  pesan: string | null;
};

export type TarikSemuaRingkas = {
  jobId: string | null;
  dari: string;
  sampai: string;
  status: string;
  akun: BarisTarikAkun[];
  total: {
    jumlahBaris: number;
    komisiBersihIdr: number;
    klik: number | null;
    sukses: number;
    sebagian: number;
    gagal: number;
    dilewati: number;
  };
  jobIds?: string[];
  waktuMs?: number | null;
  laporan?: LaporanTarik[];
};

function kemarinWib(now = new Date()): string {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const [year, month, day] = today.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

function pesanAkun(status: BarisTarikAkun["status"], kode: string | null): string | null {
  if (status === "dilewati") return "Sedang ditarik";
  if (status === "sukses" || status === "jalan" || status === "antri") return null;
  if (!kode) return status === "gagal" ? "Tarikan gagal" : null;
  return pesanGalat(kode);
}

export async function ringkasTarik(jobId: string, maju = true): Promise<TarikSemuaRingkas> {
  assertDataConfig();
  if (maju) await dorongSekali(jobId, 25_000, 0);
  const jobs = await q<{
    id: string;
    status: string;
    hasil: unknown;
    dari: string;
    sampai: string;
    account_ids: string[];
    laporan: string[] | null;
    pesanan_selesai: boolean;
    klik_selesai: boolean;
    started_at: Date | null;
    finished_at: Date | null;
  }>(
    `select id, status, hasil, dari::text as dari, sampai::text as sampai, account_ids, laporan,
            pesanan_selesai, klik_selesai, started_at, finished_at
     from pull_jobs where id = $1`,
    [jobId],
    1_500,
  );
  const job = jobs[0];
  if (!job) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
  const dari = String(job.dari).slice(0, 10);
  const sampai = String(job.sampai).slice(0, 10);
  const hasil = bacaHasil(job.hasil);
  const ids = [...new Set([...(job.account_ids ?? []).map(String), ...hasil.map((row) => row.accountId).filter((id): id is string => Boolean(id))])];
  const nama = new Map<string, string>();
  if (ids.length) {
    const rows = await q<{ id: string; label: string }>(
      `select id::text as id, label from affiliate_accounts where id = any($1::uuid[])`,
      [ids],
      1_500,
    );
    for (const row of rows) nama.set(row.id, row.label);
  }
  const hari = Math.max(1, hariAntara(dari, sampai).length);
  const urutan: string[] = [];
  for (const row of hasil) {
    if (row.accountId && !urutan.includes(row.accountId)) urutan.push(row.accountId);
  }
  for (const id of job.account_ids ?? []) {
    const key = String(id);
    if (!urutan.includes(key)) urutan.push(key);
  }
  const hidup = job.status === "antri" || job.status === "jalan";
  const laporan = normalLaporan(job.laporan);
  const mauKlik = laporan.includes("klik");
  const mauPesanan = laporan.includes("pesanan");
  let sudahJalan = false;
  const akun = urutan.map((id) => {
    const rows = hasil.filter((row) => row.accountId === id);
    const dilewati = rows.some((row) => row.status === "dilewati") && !rows.some((row) => row.tanggal);
    const kerja = rows.filter((row) => row.status !== "dilewati");
    const tanggal = kerja.filter((row) => row.tanggal);
    const tutup = dilewati || tanggal.length >= hari || kerja.some((row) => !row.tanggal && row.status === "gagal");
    let status: BarisTarikAkun["status"] = "gagal";
    if (dilewati) status = "dilewati";
    else if (!tutup && hidup) {
      status = sudahJalan ? "antri" : "jalan";
      sudahJalan = true;
    } else if (tanggal.length && tanggal.every((row) => row.status === "selesai") && !kerja.some((row) => row.status === "gagal")) status = "sukses";
    else if (tanggal.some((row) => row.status === "selesai" || row.status === "sebagian") || kerja.some((row) => row.status === "sebagian")) status = "sebagian";
    const klikBelum = mauKlik && !job.klik_selesai;
    if (klikBelum && (status === "sukses" || status === "sebagian")) status = hidup ? "jalan" : "sebagian";
    else if (hidup && mauPesanan && !job.pesanan_selesai && (status === "sukses" || status === "sebagian")) status = "jalan";
    const kode = kerja.find((row) => row.errorCode)?.errorCode ?? (status === "gagal" ? "PULL_TIMEOUT" : null);
    const totalBaris = kerja.reduce((max, row) => Math.max(max, row.total ?? 0), 0);
    const halaman = kerja.reduce((max, row) => Math.max(max, row.halaman ?? 0), 0) || undefined;
    const ukuran = kerja.reduce((max, row) => Math.max(max, row.pageSize ?? 0), 0);
    let persen: number | null = null;
    if (!hidup && (status === "sukses" || status === "gagal" || status === "dilewati" || status === "sebagian")) persen = 100;
    else if (status === "antri") persen = 0;
    else if (hidup) {
      const tahap = (mauPesanan ? 1 : 0) + (mauKlik ? 1 : 0);
      const selesaiTahap = (mauPesanan && job.pesanan_selesai ? 1 : 0) + (mauKlik && job.klik_selesai ? 1 : 0);
      persen = Math.min(90, tahap ? Math.round((selesaiTahap / tahap) * 90) : 10);
      if (persen < 10) persen = 10;
    } else if (totalBaris > 0 && halaman && ukuran) persen = Math.min(99, Math.round((Math.min(halaman * ukuran, totalBaris) / totalBaris) * 100));
    else persen = status === "jalan" ? 10 : 0;
    const pesan = klikBelum && !hidup ? "Klik belum masuk" : pesanAkun(status, status === "dilewati" ? null : kode);
    return {
      id,
      label: rows.find((row) => row.label)?.label || nama.get(id) || id,
      status,
      jumlahBaris: 0,
      komisiBersihIdr: 0,
      klik: null,
      halaman,
      persen,
      pesan,
    };
  });
  const bungkus = bungkusRingkas(job.id, dari, sampai, job.status, akun);
  bungkus.laporan = normalLaporan(job.laporan);
  const mulai = job.started_at ? new Date(job.started_at).getTime() : NaN;
  const akhir = job.finished_at ? new Date(job.finished_at).getTime() : Date.now();
  bungkus.waktuMs = Number.isFinite(mulai) ? Math.max(0, akhir - mulai) : null;
  return bungkus;
}

function bungkusRingkas(jobId: string | null, dari: string, sampai: string, status: string, akun: BarisTarikAkun[]): TarikSemuaRingkas {
  let klik: number | null = 0;
  let komisi = 0;
  let baris = 0;
  const total = { sukses: 0, sebagian: 0, gagal: 0, dilewati: 0 };
  for (const row of akun) {
    if (row.status === "sukses" || row.status === "sebagian" || row.status === "gagal" || row.status === "dilewati") {
      total[row.status] += 1;
    }
    if (row.status === "sukses" || row.status === "sebagian") {
      baris += row.jumlahBaris;
      komisi += row.komisiBersihIdr;
      if (row.klik == null) klik = null;
      else if (klik != null) klik += row.klik;
    }
  }
  return {
    jobId,
    dari,
    sampai,
    status,
    akun,
    total: { jumlahBaris: baris, komisiBersihIdr: komisi, klik, ...total },
  };
}

export async function tarikSemuaAkun(input: {
  role: string;
  ownerId: string;
  akun: string[] | "semua";
  dari?: string;
  sampai?: string;
  semuaPemilik?: boolean;
  laporan?: unknown;
  tampilOtomatis?: boolean;
}): Promise<TarikSemuaRingkas> {
  if (input.role !== "owner" && input.role !== "admin") {
    throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.");
  }
  return mulaiTarik({
    ownerId: input.ownerId,
    akun: input.akun,
    dari: input.dari,
    sampai: input.sampai,
    semuaPemilik: input.semuaPemilik,
    laporan: input.laporan,
    tampilOtomatis: input.tampilOtomatis,
  });
}

async function mulaiTarik(input: {
  ownerId: string;
  akun: string | string[] | "semua";
  dari?: string;
  sampai?: string;
  semuaPemilik?: boolean;
  laporan?: unknown;
  lemparKunci?: boolean;
  tampilOtomatis?: boolean;
}): Promise<TarikSemuaRingkas> {
  assertDataConfig();
  const dari = (input.dari || kemarinWib()).slice(0, 10);
  const sampai = (input.sampai || dari).slice(0, 10);
  assertDateRange(dari, sampai);
  const laporan = normalLaporan(input.laporan);
  if (!allow(`tarik:${input.ownerId}`, 6, 60 * 60 * 1000)) tooMany();
  const t0 = Date.now();
  void lepasMacet();
  const accounts = await q<AccountRow & { ukuran: number }>(
    `select a.id, a.label, a.token_enc, a.token_status, coalesce(sum(s.pesanan), 0)::int as ukuran
     from affiliate_accounts a
     left join affiliate_daily_summary s on s.account_id = a.id
     where a.deleted_at is null and ($1::text is null or a.owner_user_id = $1)
     group by a.id
     order by ukuran desc, a.label`,
    [input.semuaPemilik ? null : input.ownerId],
    1_500,
  );
  const pilihan = input.akun;
  const names = pilihan === "semua" ? null : (Array.isArray(pilihan) ? pilihan : [pilihan]).map((item) => String(item));
  const wanted = names
    ? accounts.filter((row) => names.some((id) => row.id === id || row.label.toLowerCase() === id.toLowerCase()))
    : accounts;
  if (!wanted.length) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
  const berjalan = await q<{ account_ids: string[] }>(
    `select account_ids from pull_jobs where status in ('antri','jalan')`,
    [],
    1_500,
  );
  const terkunci = new Set(berjalan.flatMap((row) => (row.account_ids ?? []).map(String)));
  const dilewati = wanted.filter((row) => terkunci.has(row.id));
  const jalan = wanted.filter((row) => !terkunci.has(row.id));
  if (!jalan.length) {
    const hidup = await q<{ id: string }>(
      `select id from pull_jobs
       where status in ('antri','jalan')
         and account_ids && $1::uuid[]
       order by prioritas desc, id`,
      [wanted.map((row) => row.id)],
      1_500,
    );
    if (hidup.length) {
      await sentuhTarik(hidup[0]?.id, t0);
      try {
        return await ringkasJobs(hidup.map((row) => row.id), false);
      } catch (err) {
        console.error(`ringkas tarik: ${pesanErr(err)}`);
        return {
          jobId: hidup[0]?.id ?? null,
          dari,
          sampai,
          status: "jalan",
          akun: wanted.map((row) => ({
            id: row.id,
            label: row.label,
            status: "jalan" as const,
            jumlahBaris: 0,
            komisiBersihIdr: 0,
            klik: null,
            pesan: null,
          })),
          total: { jumlahBaris: 0, komisiBersihIdr: 0, klik: null, sukses: 0, sebagian: 0, gagal: 0, dilewati: 0 },
          jobIds: hidup.map((row) => row.id),
          waktuMs: null,
          laporan,
        };
      }
    }
    if (input.lemparKunci !== false && wanted.length === 1) {
      throw new AppError(409, "PULL_RUNNING", "Penarikan masih berjalan, tunggu selesai.");
    }
    return {
      ...bungkusRingkas(null, dari, sampai, "selesai", dilewati.map((row) => ({
        id: row.id,
        label: row.label,
        status: "dilewati" as const,
        jumlahBaris: 0,
        komisiBersihIdr: 0,
        klik: null,
        pesan: "Sedang ditarik",
      }))),
      jobIds: [],
      waktuMs: 0,
      laporan,
    };
  }
  const jobIds: string[] = [];
  for (const row of jalan) {
    const created = await q<{ id: string }>(
      `insert into pull_jobs (owner_user_id, account_ids, dari, sampai, status, hasil, prioritas, laporan, tampil_otomatis)
       values ($1, $2::uuid[], $3::date, $4::date, 'antri', '[]'::jsonb, $5, $6::text[], $7)
       returning id`,
      [input.ownerId, [row.id], dari, sampai, row.ukuran, laporan, Boolean(input.tampilOtomatis)],
      1_500,
    );
    if (created[0]) jobIds.push(created[0].id);
  }
  lanjutLatar();
  try {
    const ringkas = await ringkasJobs(jobIds, false);
    if (dilewati.length) {
      ringkas.akun = [
        ...dilewati.map((row) => ({
          id: row.id,
          label: row.label,
          status: "dilewati" as const,
          jumlahBaris: 0,
          komisiBersihIdr: 0,
          klik: null,
          pesan: "Sedang ditarik",
        })),
        ...ringkas.akun,
      ];
    }
    ringkas.laporan = laporan;
    await Promise.all(jobIds.map((id) => dorongSekali(id, 20_000, 0, true)));
    return ringkas;
  } catch (err) {
    console.error(`ringkas tarik: ${pesanErr(err)}`);
    return {
      jobId: jobIds[0] ?? null,
      dari,
      sampai,
      status: "antri",
      akun: [
        ...dilewati.map((row) => ({
          id: row.id,
          label: row.label,
          status: "dilewati" as const,
          jumlahBaris: 0,
          komisiBersihIdr: 0,
          klik: null,
          pesan: "Sedang ditarik",
        })),
        ...jalan.map((row) => ({
          id: row.id,
          label: row.label,
          status: "antri" as const,
          jumlahBaris: 0,
          komisiBersihIdr: 0,
          klik: null,
          pesan: null,
        })),
      ],
      total: { jumlahBaris: 0, komisiBersihIdr: 0, klik: null, sukses: 0, sebagian: 0, gagal: 0, dilewati: dilewati.length },
      jobIds,
      waktuMs: null,
      laporan,
    };
  }
}

export async function ringkasJobs(ids: string[], maju = true): Promise<TarikSemuaRingkas> {
  assertDataConfig();
  const unik = [...new Set(ids.filter(Boolean))];
  if (!unik.length) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
  if (maju) {
    await Promise.all(unik.slice(0, 3).map((id) => dorongSekali(id, 20_000, 0, true)));
  }
  const parts = [];
  for (const id of unik) parts.push(await ringkasTarik(id, false));
  const hidup = parts.some((part) => part.status === "antri" || part.status === "jalan");
  const selesai = parts.every((part) => part.status === "selesai");
  const status = hidup ? "jalan" : selesai ? "selesai" : parts.some((part) => part.status === "gagal") && parts.every((part) => part.status === "gagal") ? "gagal" : "sebagian";
  const akun = parts.flatMap((part) => part.akun);
  const dasar = bungkusRingkas(unik[0] ?? null, parts[0]?.dari ?? "", parts[0]?.sampai ?? "", status, akun);
  const waktu = await q<{ mulai: Date | null; akhir: Date | null }>(
    `select min(started_at) as mulai, max(coalesce(finished_at, now())) as akhir
     from pull_jobs where id = any($1::uuid[])`,
    [unik],
    1_500,
  );
  const mulai = waktu[0]?.mulai ? new Date(waktu[0].mulai).getTime() : NaN;
  const akhir = waktu[0]?.akhir ? new Date(waktu[0].akhir).getTime() : NaN;
  return {
    ...dasar,
    jobIds: unik,
    waktuMs: Number.isFinite(mulai) && Number.isFinite(akhir) ? Math.max(0, akhir - mulai) : null,
    laporan: parts[0]?.laporan,
  };
}

async function ikatLatar(work: Promise<void>): Promise<void> {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest() as Request & {
      waitUntil?: (task: Promise<unknown>) => void;
      runtime?: { vercel?: { context?: { waitUntil?: (task: Promise<unknown>) => void } } };
    };
    const waitUntil = request?.waitUntil ?? request?.runtime?.vercel?.context?.waitUntil;
    if (typeof waitUntil === "function") waitUntil(work);
  } catch {
    /* di luar permintaan HTTP, janji tetap berjalan di proses ini */
  }
}

export async function startPull(
  ownerId: string,
  akun: string | string[],
  dari: string,
  sampai: string,
  laporan?: unknown,
): Promise<{ jobId: string; jobIds: string[] }> {
  const hasil = await mulaiTarik({ ownerId, akun, dari, sampai, laporan, lemparKunci: true });
  return { jobId: hasil.jobId ?? hasil.jobIds?.[0] ?? "", jobIds: hasil.jobIds ?? [] };
}

async function hapusSekali(jobId: string, token: string, accountId: string, dari: string, sampai: string): Promise<boolean> {
  if (!token) return false;
  try {
    return await tx(async (query) => {
      await query(`select set_config('lock_timeout', '2s', true)`);
      await query(`select set_config('statement_timeout', '15s', true)`);
      const job = await query<{ sudah_bersih: boolean; kursor: number }>(
        `select sudah_bersih, kursor
         from pull_jobs
         where id = $1::uuid and lease_token = $2::uuid and status = 'jalan'`,
        [jobId, token],
      );
      const live = job[0];
      if (!live) return false;
      if (live.sudah_bersih || Number(live.kursor) > 0) return true;
      await query(
        `delete from affiliate_conversions
         where account_id = $1::uuid and tanggal between $2::date and $3::date`,
        [accountId, dari, sampai],
      );
      await query(
        `delete from tarik_berkas
         where account_id = $1::uuid and tanggal between $2::date and $3::date`,
        [accountId, dari, sampai],
      );
      const updated = await query<{ id: string }>(
        `update pull_jobs
         set sudah_bersih = true,
             progress_at = now(),
             lease_until = now() + interval '45 seconds'
         where id = $1::uuid and lease_token = $2::uuid and status = 'jalan'
         returning id`,
        [jobId, token],
      );
      return Boolean(updated[0]);
    }, TARIK_TX);
  } catch (err) {
    console.error(`hapus tarik: ${pesanErr(err)}`);
    return false;
  }
}

async function simpanProgres(input: {
  jobId: string;
  token: string;
  account: AccountRow;
  rows: FlatRow[];
  halaman: number;
  pesanan: number;
  total?: number | null;
}): Promise<void> {
  const hasil = [{
    accountId: input.account.id,
    label: input.account.label,
    status: "jalan",
    jumlahBaris: input.pesanan,
    halaman: input.halaman,
    pageSize: SHOPEE_PAGE_SIZE,
    ...(input.total != null && input.total > 0 ? { total: input.total } : {}),
    errorCode: null,
  }];
  await tx(async (query) => {
    await query(`select set_config('lock_timeout', '2s', true)`);
    await query(`select set_config('statement_timeout', '15s', true)`);
    if (input.rows.length) {
      await tulisKonversi((text, params) => query(text, params ?? []), input.account.id, input.rows);
      const { tulisBarisPesanan } = await import("./baris.server");
      await tulisBarisPesanan((text, params) => query(text, params ?? []), input.account.id, input.rows);
    }
    const updated = await query<{ id: string }>(
      `update pull_jobs
       set progress_at = now(),
           lease_until = now() + interval '45 seconds',
           kursor = $2,
           hasil = $3::jsonb
       where id = $1::uuid and lease_token = $4::uuid and status = 'jalan'
       returning id`,
      [input.jobId, input.halaman, JSON.stringify(hasil), input.token],
    );
    if (!updated[0]) throw new Error(PULL_HENTI);
  }, TARIK_TX);
}

async function langkahJob(jobId: string, stepDeadline: number, maxHalaman: number, token = ""): Promise<number> {
  if (token && !(await milikLease(jobId, token))) return 0;
  const meta = await q<{
    dari: string;
    sampai: string;
    hasil: unknown;
    started_at: Date | null;
    owner_user_id: string;
    laporan: string[] | null;
    account_ids: string[];
    kursor: number;
    sudah_bersih: boolean;
    pesanan_selesai: boolean;
    klik_selesai: boolean;
  }>(
    `select dari::text as dari, sampai::text as sampai, hasil, started_at, owner_user_id, laporan, account_ids, kursor, sudah_bersih,
            pesanan_selesai, klik_selesai
     from pull_jobs where id = $1 and status = 'jalan'`,
    [jobId],
  );
  const row = meta[0];
  if (!row) return 0;
  const dari = String(row.dari ?? "").slice(0, 10);
  const sampai = String(row.sampai ?? "").slice(0, 10);
  const laporan = normalLaporan(row.laporan);
  const mulai = row.started_at ? new Date(row.started_at).getTime() : Date.now();
  if (Date.now() - mulai > PULL_BATAS_MS) {
    await tutupPaksa(jobId, "PULL_TIMEOUT");
    return 0;
  }
  const deadline = mulai + PULL_BATAS_MS;
  const kursor = Math.max(0, Number(row.kursor) || 0);
  const accounts = await q<AccountRow>(
    `select id, label, token_enc, token_status from affiliate_accounts where id = any($1::uuid[]) and deleted_at is null`,
    [row.account_ids ?? []],
  );
  const hasil: JobHasil[] = [];
  let nHalaman = 0;
  const mauKlik = laporan.includes("klik");
  if (row.pesanan_selesai) {
    if (!mauKlik || row.klik_selesai) {
      await tulisHasil(jobId, bacaHasil(row.hasil), true, token);
      return 0;
    }
    for (const account of accounts) {
      if (!account.token_enc) continue;
      let plain = "";
      try {
        plain = decryptToken(account.token_enc);
      } catch {
        continue;
      }
      const { tarikKlikBurst } = await import("./klik-tarik.server");
      const klik = await tarikKlikBurst({
        jobId,
        token,
        accountId: account.id,
        cookie: plain,
        dari,
        sampai,
        deadline: stepDeadline,
        jobDeadline: deadline,
      });
      nHalaman += klik.halaman;
      if (klik.errorCode === "TOKEN_EXPIRED") {
        await catatAkunTarik(account.id, "kedaluwarsa", "TOKEN_EXPIRED", true);
        await tulisStatusTerhenti(jobId, [gagal(account, "TOKEN_EXPIRED", null)]);
        return nHalaman;
      }
      if (!klik.selesai) return nHalaman;
    }
    await tulisHasil(jobId, bacaHasil(row.hasil), true, token);
    return nHalaman;
  }
  for (const account of accounts) {
    if (!(await jobMasihJalan(jobId)) || Date.now() > deadline) {
      await tulisStatusTerhenti(jobId, hasil);
      return nHalaman;
    }
    if (!account.token_enc) {
      await catatAkunTarik(account.id, "error", "TOKEN_INVALID", true);
      hasil.push(gagal(account, "TOKEN_INVALID", null));
      if (!(await tulisHasil(jobId, hasil, false, token))) return nHalaman;
      continue;
    }
    let plain: string;
    try {
      plain = decryptToken(account.token_enc);
    } catch {
      await markDecryptFailure(account.id, "tarik");
      hasil.push(gagal(account, "TOKEN_INVALID", null));
      if (!(await tulisHasil(jobId, hasil, false, token))) return nHalaman;
      continue;
    }
    const profil: ShopeeCallDetail = {
      endpoint: "GET /api/v1/report/download",
      httpStatus: 0,
      shopeeCode: null,
      shopeeMsg: "",
    };
    if (kursor === 0 && !row.sudah_bersih) {
      const bersih = await hapusSekali(jobId, token, account.id, dari, sampai);
      if (!bersih) return nHalaman;
    }
    let pesanan = jumlahPesananHasil(bacaHasil(row.hasil).filter((item) => !item.accountId || item.accountId === account.id));
    const mauPesanan = laporan.includes("pesanan");
    let outcome: PullOutcome;
    try {
      if (!mauPesanan) {
        outcome = {
          ok: true,
          stopJob: false,
          jumlahBaris: 0,
          errorCode: null,
          detail: null,
          peringatan: null,
          perHari: [],
          halaman: 0,
          pageSize: 0,
        };
      } else {
        const { tarikPesananBurst } = await import("./pesanan-tarik.server");
        const ekspor = await tarikPesananBurst({
          jobId,
          token,
          accountId: account.id,
          cookie: plain,
          dari,
          sampai,
          deadline: stepDeadline,
          jobDeadline: deadline,
        });
        nHalaman += ekspor.halaman;
        if (!ekspor.selesai && !ekspor.errorCode) return nHalaman;
        const hariEkspor: PullOutcome["perHari"] = [];
        const awal = Date.parse(`${dari}T00:00:00Z`);
        const akhir = Date.parse(`${sampai}T00:00:00Z`);
        for (let t = awal; t <= akhir; t += 86_400_000) {
          hariEkspor.push({ tanggal: new Date(t).toISOString().slice(0, 10), jumlahBaris: 0, curiga: false, klik: null });
        }
        outcome = {
          ok: !ekspor.errorCode,
          stopJob: false,
          jumlahBaris: ekspor.pesanan,
          errorCode: ekspor.errorCode,
          detail: ekspor.errorCode
            ? { endpoint: "GET /api/v1/report/download", httpStatus: 0, shopeeCode: null, shopeeMsg: "" }
            : null,
          peringatan: null,
          perHari: hariEkspor,
          halaman: ekspor.halaman,
          pageSize: 0,
        };
      }
    } catch (err) {
      if (err instanceof Error && err.message === PULL_HENTI) {
        if (await milikLease(jobId, token)) await tulisStatusTerhenti(jobId, hasil);
        return nHalaman;
      }
      console.error(`langkah tarik ${jobId.slice(0, 8)}: ${pesanErr(err)}`);
      return nHalaman;
    }
    if (outcome.lanjut) return nHalaman;
    const hari = outcome.perHari.length ? outcome.perHari : [{ tanggal: dari, jumlahBaris: pesanan, curiga: false, klik: null as number | null }];
    for (const day of hari) {
      const salinan: PullOutcome = {
        ...outcome,
        jumlahBaris: hari.length === 1 ? pesanan : 0,
        ok: outcome.ok && !day.curiga && outcome.errorCode !== "PULL_TIMEOUT" && outcome.errorCode !== "SHOPEE_RATE_LIMITED" && outcome.errorCode !== "TOKEN_EXPIRED",
        errorCode: day.curiga ? "SHOPEE_EMPTY_SUSPECT" : outcome.errorCode,
      };
      hasil.push({ ...hasilHari(account, day.tanggal, salinan, profil), halaman: outcome.halaman, pageSize: outcome.pageSize });
    }
    const terhitung = await tempelPesanan(account.id, hasil);
    if (!terhitung) {
      let pertama = true;
      for (const item of hasil) {
        if (item.accountId !== account.id || !item.tanggal) continue;
        item.jumlahBaris = pertama ? pesanan : 0;
        pertama = false;
      }
    }
    if (outcome.errorCode === "PULL_TIMEOUT" || outcome.errorCode === "SHOPEE_RATE_LIMITED") {
      await tulisStatusTerhenti(jobId, hasil);
      return nHalaman;
    }
    if (!(await tulisHasil(jobId, hasil, false, token))) return nHalaman;
    if (outcome.errorCode === "TOKEN_EXPIRED") {
      await catatAkunTarik(account.id, "kedaluwarsa", "TOKEN_EXPIRED", true);
      await tulisHasil(jobId, hasil, true, token);
      return nHalaman;
    }
    if (outcome.ok || outcome.errorCode === "SHOPEE_EMPTY_SUSPECT" || outcome.peringatan) {
      const soft = outcome.errorCode === "SHOPEE_EMPTY_SUSPECT" || Boolean(outcome.peringatan);
      if (outcome.ok && !soft) await catatAkunTarik(account.id, "valid", null, true);
      else await catatAkunTarik(account.id, "error", outcome.peringatan?.code ?? outcome.errorCode, false);
    } else {
      await catatAkunTarik(account.id, "error", outcome.errorCode ?? "SHOPEE_UNAVAILABLE", false);
    }
    const bolehKlik = mauKlik && (outcome.ok || outcome.errorCode === "SHOPEE_EMPTY_SUSPECT" || Boolean(outcome.peringatan));
    if (bolehKlik) {
      await q(
        `update pull_jobs set pesanan_selesai = true
         where id = $1::uuid and lease_token = $2::uuid and status = 'jalan'`,
        [jobId, token],
        2_000,
      );
      const { tarikKlikBurst } = await import("./klik-tarik.server");
      const klik = await tarikKlikBurst({
          jobId,
          token,
          accountId: account.id,
          cookie: plain,
          dari,
          sampai,
          deadline: stepDeadline,
          jobDeadline: deadline,
        });
      nHalaman += klik.halaman;
      if (klik.errorCode === "TOKEN_EXPIRED") {
        await catatAkunTarik(account.id, "kedaluwarsa", "TOKEN_EXPIRED", true);
        await tulisStatusTerhenti(jobId, [gagal(account, "TOKEN_EXPIRED", null)]);
        return nHalaman;
      }
      if (!klik.selesai) return nHalaman;
    }
  }
  if (!(await jobMasihJalan(jobId))) return nHalaman;
  await tulisHasil(jobId, hasil, true, token);
  return nHalaman;
}

function hasilHari(account: AccountRow, day: string, outcome: PullOutcome, profil: ShopeeCallDetail): JobHasil {
  if (!outcome.ok) {
    if (outcome.errorCode === "SHOPEE_EMPTY_SUSPECT") {
      return {
        accountId: account.id,
        label: account.label,
        tanggal: day,
        status: "sebagian",
        jumlahBaris: 0,
        errorCode: "SHOPEE_EMPTY_SUSPECT",
        detail: outcome.detail,
      };
    }
    if (outcome.errorCode === "PULL_TIMEOUT" || outcome.errorCode === "SHOPEE_RATE_LIMITED") {
      const ada = outcome.jumlahBaris > 0 || outcome.errorCode === "SHOPEE_RATE_LIMITED";
      return {
        accountId: account.id,
        label: account.label,
        tanggal: day,
        status: ada ? "sebagian" : "gagal",
        jumlahBaris: outcome.jumlahBaris,
        errorCode: outcome.errorCode,
        detail: outcome.detail,
        halaman: outcome.halaman,
        pageSize: outcome.pageSize,
      };
    }
    return {
      accountId: account.id,
      label: account.label,
      tanggal: day,
      status: "gagal",
      jumlahBaris: 0,
      errorCode: outcome.errorCode ?? "SHOPEE_UNAVAILABLE",
      detail: outcome.detail ?? profil,
    };
  }
  if (outcome.peringatan) {
    return {
      accountId: account.id,
      label: account.label,
      tanggal: day,
      status: "sebagian",
      jumlahBaris: outcome.jumlahBaris,
      errorCode: outcome.peringatan.code,
      detail: outcome.peringatan.detail,
    };
  }
  return {
    accountId: account.id,
    label: account.label,
    tanggal: day,
    status: "selesai",
    jumlahBaris: outcome.jumlahBaris,
    errorCode: null,
    detail: null,
  };
}

async function catatAkunTarik(
  id: string,
  status: "valid" | "error" | "kedaluwarsa",
  kode: string | null,
  ubahStatus: boolean,
) {
  await terapkanStatus({ jenis: "shopee", refId: id, status, kode, asal: "tarik", ubahStatus });
}

function gagal(account: AccountRow, errorCode: string, detail: ShopeeCallDetail | null): JobHasil {
  return {
    accountId: account.id,
    label: account.label,
    status: "gagal",
    jumlahBaris: 0,
    errorCode,
    detail,
  };
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function jobStatus(jobId: string): Promise<{
  id: string;
  status: string;
  hasil: JobHasil[];
  startedAt: string | null;
  finishedAt: string | null;
}> {
  assertDataConfig();
  const rows = await q<{
    id: string;
    status: string;
    hasil: JobHasil[] | null;
    started_at: Date | null;
    finished_at: Date | null;
    lease_until: Date | null;
  }>(
    `select id, status, hasil, started_at, finished_at, lease_until from pull_jobs where id = $1`,
    [jobId],
    1_500,
  );
  const row = rows[0];
  if (!row) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
  if ((row.status === "antri" || row.status === "jalan") && leaseKosong(row.lease_until)) {
    await dorongSekali(jobId, 10_000, 0);
  }
  return {
    id: row.id,
    status: row.status,
    hasil: bacaHasil(row.hasil),
    startedAt: iso(row.started_at),
    finishedAt: iso(row.finished_at),
  };
}

export async function batalTarik(input: { akun?: string; jobId?: string; jobIds?: string[]; akunIds?: string[] }): Promise<{ jobId: string; status: string; n?: number }> {
  assertDataConfig();
  await lepasMacet();
  const ids = [...new Set([...(input.jobIds ?? []).map(String), ...(input.jobId ? [input.jobId] : [])].filter(Boolean))];
  const akunIds = (input.akunIds ?? []).map(String).filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (akunIds.length) {
    const rows = await q<{ id: string }>(
      `select id::text as id from pull_jobs
       where status in ('antri','jalan') and account_ids && $1::uuid[]`,
      [akunIds],
      3_000,
    );
    for (const id of rows.map((row) => row.id)) {
      if (!ids.includes(id)) ids.push(id);
    }
  }
  if (!ids.length && akunIds.length) return { jobId: "", status: "gagal", n: 0 };
  if (ids.length) {
    let n = 0;
    for (const id of ids) {
      if (await tutupPaksa(id, "DIBATALKAN")) n += 1;
    }
    return { jobId: ids[0] ?? "", status: n ? "sebagian" : "gagal", n };
  }
  if (input.akun === "semua" && !input.jobId) {
    const rows = await q<{ id: string }>(`select id from pull_jobs where status in ('antri','jalan')`);
    for (const row of rows) await tutupPaksa(row.id, "DIBATALKAN");
    return { jobId: rows[0]?.id ?? "", status: rows.length ? "sebagian" : "gagal", n: rows.length };
  }
  const target = await cariTarikJalan(input);
  if (target) {
    const still = await q<{ id: string; hasil: unknown }>(
      `select id, hasil from pull_jobs where id = $1 and status in ('antri','jalan')`,
      [target.id],
    );
    const live = still[0];
    if (live) {
      const status = adaTanggalSelesai(bacaHasil(live.hasil)) ? "sebagian" : "gagal";
      const closed = await tutupPaksa(live.id, "DIBATALKAN");
      return { jobId: live.id, status: closed ? status : await statusJob(live.id) };
    }
    return { jobId: target.id, status: await statusJob(target.id) };
  }
  throw new AppError(404, "NOT_FOUND", "Tidak ada tarikan berjalan.");
}

async function statusJob(jobId: string): Promise<string> {
  const rows = await q<{ status: string }>(`select status from pull_jobs where id = $1`, [jobId]);
  return rows[0]?.status ?? "gagal";
}

async function cariTarikJalan(input: { akun?: string; jobId?: string }): Promise<{ id: string; hasil: unknown } | undefined> {
  if (input.jobId) {
    const rows = await q<{ id: string; hasil: unknown }>(
      `select id, hasil from pull_jobs where id = $1 and status in ('antri','jalan')`,
      [input.jobId],
    );
    if (rows[0]) return rows[0];
  }
  const akun = input.akun?.trim();
  if (akun && akun !== "semua") {
    const rows = await q<{ id: string; hasil: unknown }>(
      `select j.id, j.hasil
       from pull_jobs j
       where j.status in ('antri','jalan')
         and exists (
           select 1 from affiliate_accounts a
           where a.id = any(j.account_ids)
             and (a.id::text = $1 or lower(a.label) = lower($1))
         )
       limit 1`,
      [akun],
    );
    return rows[0];
  }
  const rows = await q<{ id: string; hasil: unknown }>(
    `select id, hasil from pull_jobs where status in ('antri','jalan') limit 1`,
  );
  return rows[0];
}

function daftarAkun(akun?: string | string[] | null): string[] | null {
  if (akun == null || akun === "" || akun === "semua") return null;
  const list = (Array.isArray(akun) ? akun : [akun]).map((item) => String(item).trim()).filter(Boolean);
  return list.length ? list : null;
}

function num(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function numNull(value: unknown): number | null {
  if (value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function tambahKlik(sum: number | null, value: number | null): number | null {
  if (value == null) return sum;
  return (sum ?? 0) + value;
}

export async function tampilkanShopee(akun: string[], dari: string, sampai: string): Promise<{ akun: number }> {
  assertDataConfig();
  assertDateRange(dari, sampai);
  const ids = akun.map((item) => String(item)).filter(Boolean);
  if (!ids.length) throw new AppError(400, "VALIDATION_ERROR", "Pilih akun dulu.");
  await q(
    `insert into shopee_tampil (account_id, tanggal)
     select a.id, d::date
     from affiliate_accounts a
     cross join generate_series($2::date, $3::date, interval '1 day') d
     where a.id = any($1::uuid[]) and a.deleted_at is null
     on conflict do nothing`,
    [ids, dari, sampai],
    5_000,
  );
  return { akun: ids.length };
}

export async function ringkasan(
  ownerId: string | null,
  dari: string,
  sampai: string,
  akun?: string | string[],
  laporan?: LaporanTarik[],
) {
  assertDataConfig();
  assertDateRange(dari, sampai);
  const rows = await q<{
    tanggal: string;
    account_id: string;
    label: string;
    klik: number | null;
    pesanan: number;
    komisi_kotor_idr: string;
    produk_terjual: number;
    total_pembelian_idr: string;
    pembeli_baru: number;
    last_pull_at: Date | null;
  }>(
    `select s.tanggal::text as tanggal, s.account_id, a.label,
            s.klik, s.pesanan, s.komisi_kotor_idr, s.produk_terjual,
            s.total_pembelian_idr, s.pembeli_baru, a.last_pull_at
     from affiliate_daily_summary s
     join affiliate_accounts a on a.id = s.account_id
     where s.tanggal between $1 and $2
       and ($3::text is null or a.owner_user_id = $3)
       and exists (
         select 1 from shopee_tampil t
         where t.account_id = s.account_id and t.tanggal = s.tanggal
       )
       and (
         $4::text[] is null
         or exists (
           select 1 from unnest($4::text[]) nama
           where a.id::text = nama or lower(a.label) = lower(nama)
         )
       )
     order by s.tanggal desc, a.label`,
    [dari, sampai, ownerId, daftarAkun(akun)],
  );
  let klikPeta = new Map<string, number>();
  try {
    const { klikMentah } = await import("./baris.server");
    klikPeta = await klikMentah(dari, sampai);
  } catch (err) {
    console.error(`klik mentah: ${pesanErr(err)}`);
  }
  for (const row of rows) {
    const n = klikPeta.get(`${row.account_id}|${String(row.tanggal).slice(0, 10)}`);
    if (n != null && n > 0) row.klik = n;
  }
  const mauPesanan = !laporan || laporan.includes("pesanan");
  const mauKlik = !laporan || laporan.includes("klik");
  const perHariPerAkun = rows.map((row) => ({
    tanggal: row.tanggal,
    accountId: row.account_id,
    label: row.label,
    klik: mauKlik ? numNull(row.klik) : null,
    pesanan: mauPesanan ? num(row.pesanan) : 0,
    komisiKotorIdr: mauPesanan ? num(row.komisi_kotor_idr) : 0,
    produkTerjual: mauPesanan ? num(row.produk_terjual) : 0,
    totalPembelianIdr: mauPesanan ? num(row.total_pembelian_idr) : 0,
    pembeliBaru: mauPesanan ? num(row.pembeli_baru) : 0,
  }));
  const total = perHariPerAkun.reduce(
    (sum, row) => ({
      klik: tambahKlik(sum.klik, row.klik),
      pesanan: sum.pesanan + row.pesanan,
      komisiKotorIdr: sum.komisiKotorIdr + row.komisiKotorIdr,
      produkTerjual: sum.produkTerjual + row.produkTerjual,
      totalPembelianIdr: sum.totalPembelianIdr + row.totalPembelianIdr,
      pembeliBaru: sum.pembeliBaru + row.pembeliBaru,
    }),
    {
      klik: null as number | null,
      pesanan: 0,
      komisiKotorIdr: 0,
      produkTerjual: 0,
      totalPembelianIdr: 0,
      pembeliBaru: 0,
    },
  );
  const byAccount = new Map<string, (typeof perHariPerAkun)[number] & { lastPullAt: string | null }>();
  for (const row of rows) {
    const key = row.account_id;
    const prev = byAccount.get(key);
    const piece = perHariPerAkun.find((item) => item.accountId === key && item.tanggal === row.tanggal)!;
    if (!prev) {
      byAccount.set(key, { ...piece, lastPullAt: iso(row.last_pull_at) });
    } else {
      prev.klik = tambahKlik(prev.klik, piece.klik);
      prev.pesanan += piece.pesanan;
      prev.komisiKotorIdr += piece.komisiKotorIdr;
      prev.produkTerjual += piece.produkTerjual;
      prev.totalPembelianIdr += piece.totalPembelianIdr;
      prev.pembeliBaru += piece.pembeliBaru;
    }
  }
  return { total, perAkun: [...byAccount.values()], perHariPerAkun };
}

export async function konversi(input: {
  ownerId: string | null;
  dari: string;
  sampai: string;
  akun?: string | string[];
  status?: string;
  q?: string;
  cursor?: string;
  limit?: number;
  laporan?: LaporanTarik[];
}) {
  assertDataConfig();
  assertDateRange(input.dari, input.sampai);
  if (input.laporan && !input.laporan.includes("pesanan")) {
    return { items: [], nextCursor: null };
  }
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);
  const offset = Math.max(Number(input.cursor ?? 0) || 0, 0);
  const rows = await q<{
    account_id: string;
    label: string;
    order_id: string;
    waktu_pesan: Date | null;
    tanggal: string;
    status_pesanan: string | null;
    nama_produk: string;
    jumlah: number;
    total_pembelian_idr: string;
    komisi_idr: string;
    status_komisi: string | null;
    tag_link1: string | null;
    tag_link2: string | null;
    tag_link3: string | null;
    tag_link4: string | null;
    tag_link5: string | null;
    komisi_bersih_idr: string;
    komisi_barang_idr: string;
    order_status_mentah: string | null;
  }>(
    `select c.account_id, a.label, c.order_id, c.waktu_pesan, c.tanggal::text as tanggal,
            c.status_pesanan, c.nama_produk, c.jumlah, c.total_pembelian_idr, c.komisi_idr, c.status_komisi,
            c.tag_link1, c.tag_link2, c.tag_link3, c.tag_link4, c.tag_link5, c.komisi_bersih_idr, c.komisi_barang_idr,
            c.order_status_mentah
     from affiliate_conversions c
     join affiliate_accounts a on a.id = c.account_id
     where c.tanggal between $1 and $2
       and ($3::text is null or a.owner_user_id = $3)
       and (
         $4::text[] is null
         or exists (
           select 1 from unnest($4::text[]) nama
           where a.id::text = nama or lower(a.label) = lower(nama)
         )
       )
       and ($5::text is null or c.status_pesanan = $5 or c.status_komisi = $5)
       and ($6::text is null or c.nama_produk ilike '%' || $6 || '%' or c.order_id ilike '%' || $6 || '%')
     order by c.waktu_pesan desc nulls last, c.order_id
     offset $7 limit $8`,
    [
      input.dari,
      input.sampai,
      input.ownerId,
      daftarAkun(input.akun),
      input.status || null,
      input.q?.trim() || null,
      offset,
      limit + 1,
    ],
  );
  const page = rows.slice(0, limit);
  return {
    items: page.map((row) => ({
      accountId: row.account_id,
      label: row.label,
      tanggal: row.tanggal,
      orderId: row.order_id,
      waktuPesan: iso(row.waktu_pesan),
      namaProduk: row.nama_produk,
      jumlah: num(row.jumlah),
      totalPembelianIdr: num(row.total_pembelian_idr),
      komisiIdr: num(row.komisi_idr),
      komisiBersihIdr: num(row.komisi_bersih_idr),
      komisiBarangIdr: num(row.komisi_barang_idr),
      statusPesanan: row.status_pesanan,
      orderStatusMentah: row.order_status_mentah,
      statusKomisi: row.status_komisi,
      tagLink1: row.tag_link1,
      tagLink2: row.tag_link2,
      tagLink3: row.tag_link3,
      tagLink4: row.tag_link4,
      tagLink5: row.tag_link5,
    })),
    nextCursor: rows.length > limit ? String(offset + limit) : null,
  };
}

function hostSama(situs: string, host: string): boolean {
  return situs.replace(/^www\./i, "").toLowerCase() === host.replace(/^www\./i, "").toLowerCase();
}

export async function bukaSitusAkun(akun: string, pathRaw: string, metodeRaw?: string, query?: Record<string, unknown>) {
  assertDataConfig();
  const nama = akun.trim();
  const path = pathRaw.trim();
  if (!nama || !path) throw new AppError(400, "BAD_ARGS", "Nama akun dan path wajib diisi.");
  const metode = (metodeRaw ?? "GET").toUpperCase();
  if (metode !== "GET" && metode !== "POST") throw new AppError(400, "BAD_ARGS", "Metode hanya GET atau POST.");
  const rows = await q<AccountRow>(
    `select id, label, token_enc, situs from affiliate_accounts
     where deleted_at is null and situs is not null and (id::text = $1 or lower(label) = lower($1) or lower(situs) = lower($1))
     limit 1`,
    [nama],
  );
  const row = rows[0];
  if (!row?.situs || !row.token_enc) throw new AppError(404, "NOT_FOUND", "Akun situs tidak ditemukan. Simpan cookie-nya dulu di folder.");
  let url: URL;
  try {
    url = /^https:\/\//i.test(path) ? new URL(path) : new URL(path.startsWith("/") ? path : `/${path}`, `https://${row.situs}`);
  } catch {
    throw new AppError(400, "BAD_ARGS", "Path tidak valid.");
  }
  if (url.protocol !== "https:" || !hostSama(row.situs, url.hostname)) {
    throw new AppError(400, "HOST_DITOLAK", "Hanya halaman di situs akun ini yang boleh dibuka.");
  }
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value != null) url.searchParams.set(key, String(value));
    }
  }
  const cookie = decryptToken(row.token_enc);
  let response: Response;
  try {
    response = await fetch(url, {
      method: metode,
      redirect: "follow",
      signal: AbortSignal.timeout(20_000),
      headers: {
        cookie,
        accept: "text/html,application/json;q=0.9,*/*;q=0.8",
        "accept-language": "id-ID,id;q=0.9,en;q=0.8",
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      },
    });
  } catch {
    throw new AppError(502, "SITUS_TIDAK_TERHUBUNG", "Situs tidak membalas. Cookie tetap tersimpan.");
  }
  const jenis = response.headers.get("content-type") ?? "";
  const teks = (await response.text()).slice(0, 80_000);
  return {
    akun: row.label,
    situs: row.situs,
    status: response.status,
    url: response.url || url.toString(),
    jenis,
    potongan: teks,
  };
}

export async function listAccountsForMcp(filter?: { cari?: string; status?: string; folder?: string; urut?: string }): Promise<AccountItem[]> {
  assertDataConfig();
  const rows = await q<AccountRow>(
    `select id, label, token_enc, token_hint, token_status, token_checked_at,
            last_pull_at, last_error_code, deleted_at, aktif_sejak, pertama_valid_at, interval_cek_menit, folder_id, urutan, situs
     from affiliate_accounts
     where deleted_at is null
     order by label`,
  );
  let items = await withUptime(rows.map(toItem));
  const cari = filter?.cari?.trim().toLowerCase() ?? "";
  if (cari) items = items.filter((item) => item.label.toLowerCase().includes(cari));
  if (filter?.folder) {
    const folder = filter.folder.trim();
    const cocok = await q<{ id: string }>(
      `select id::text as id from folder_koneksi where id::text = $1 or lower(nama) = lower($1)`,
      [folder],
    );
    const ids = new Set(cocok.map((row) => row.id));
    items = items.filter((item) => (item.folderId != null && ids.has(item.folderId)) || item.folderId === folder);
  }
  if (filter?.status === "valid") items = items.filter((item) => item.tokenStatus === "valid");
  else if (filter?.status === "perlu_kunci") items = items.filter((item) => item.tokenStatus === "kedaluwarsa" || item.tokenStatus === "invalid");
  else if (filter?.status === "galat") items = items.filter((item) => item.tokenStatus === "error" && item.lastErrorCode !== "SOURCE_UNAVAILABLE");
  else if (filter?.status === "belum_dicek") items = items.filter((item) => item.tokenStatus === "belum_dicek");
  if (filter?.urut === "cek") items.sort((a, b) => (b.tokenCheckedAt ?? "").localeCompare(a.tokenCheckedAt ?? ""));
  else if (filter?.urut === "status") {
    const rank = (status: string) => (status === "valid" ? 0 : status === "error" ? 1 : status === "kedaluwarsa" || status === "invalid" ? 2 : 3);
    items.sort((a, b) => rank(a.tokenStatus) - rank(b.tokenStatus) || a.label.localeCompare(b.label, "id"));
  } else items.sort((a, b) => a.label.localeCompare(b.label, "id"));
  return items;
}

export async function checkTokenByName(akun: string) {
  assertDataConfig();
  const rows = await q<{ id: string; label: string; owner_user_id: string }>(
    `select id, label, owner_user_id from affiliate_accounts
     where deleted_at is null and (id::text = $1 or lower(label) = lower($1))
     limit 1`,
    [akun],
  );
  const row = rows[0];
  if (!row) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
  const checked = await checkToken(row.owner_user_id, row.id, "manual");
  return { label: row.label, tokenStatus: checked.tokenStatus, tokenCheckedAt: checked.tokenCheckedAt };
}

export async function startPullForMcp(akun: string | string[], dari: string, sampai: string, laporan?: unknown) {
  const hasil = await mulaiTarik({
    ownerId: "mcp",
    akun,
    dari,
    sampai,
    laporan,
    semuaPemilik: true,
    lemparKunci: true,
  });
  return { jobId: hasil.jobId, status: hasil.status, jobIds: hasil.jobIds ?? [], akun: hasil.akun };
}

export async function statusTarikMcp(input: { jobId?: string; akun?: string }) {
  assertDataConfig();
  if (input.jobId) return jobStatus(input.jobId);
  if (input.akun && input.akun !== "semua") {
    const rows = await q<{ id: string }>(
      `select j.id from pull_jobs j
       where exists (
         select 1 from affiliate_accounts a
         where a.id = any(j.account_ids) and (a.id::text = $1 or lower(a.label) = lower($1))
       )
       order by coalesce(j.started_at, j.finished_at) desc nulls last
       limit 1`,
      [input.akun],
      1_500,
    );
    if (!rows[0]) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
    return jobStatus(rows[0].id);
  }
  const aktif = await q<{ id: string; status: string; hasil: unknown; account_ids: string[]; lease_until: Date | null; kursor: number }>(
    `select id, status, hasil, account_ids, lease_until, kursor from pull_jobs
     where status in ('antri','jalan')
     order by prioritas desc, started_at nulls last`,
    [],
    1_500,
  );
  if (aktif.some((row) => leaseKosong(row.lease_until))) await dorongSekali(undefined, 10_000, 0);
  return {
    aktif: aktif.map((row) => {
      const hasil = bacaHasil(row.hasil);
      const halaman = Math.max(Number(row.kursor) || 0, hasil.reduce((max, item) => Math.max(max, item.halaman ?? 0), 0));
      const baris = jumlahPesananHasil(hasil);
      return { jobId: row.id, status: row.status, akun: row.account_ids, halaman, jumlahBaris: baris };
    }),
  };
}

export function infoSumberShopee(): { catatan: string } {
  return { catatan: SUMBER_CATATAN };
}

export async function panggilShopee(args: Record<string, unknown>, ownerId: string) {
  assertDataConfig();
  const akun = String(args.akun ?? "").trim();
  const path = typeof args.path === "string" ? args.path : "";
  if (!akun || !path) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
  const metode = String(args.metode ?? "GET");
  const hostKey = String(args.host ?? "affiliate");
  const rows = await q<AccountRow>(
    `select id, label, token_enc from affiliate_accounts
     where deleted_at is null and (id::text = $1 or lower(label) = lower($1))
     limit 1`,
    [akun],
  );
  const row = rows[0];
  if (!row) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
  if (!row.token_enc) {
    await markDecryptFailure(row.id);
    throw new AppError(400, "TOKEN_INVALID", "Token tidak valid. Ambil token baru lalu tempel ulang.");
  }
  let plain: string;
  try {
    plain = decryptToken(row.token_enc);
  } catch {
    await markDecryptFailure(row.id);
    throw new AppError(400, "TOKEN_INVALID", "Token tidak valid. Ambil token baru lalu tempel ulang.");
  }
  await assertShopeeHourlyLimit(row.id);
  const started = Date.now();
  const loggedPath = path.startsWith("/") ? path.split("?")[0]!.slice(0, 512) : "/";
  try {
    const result = await shopeeFetch({
      cookie: plain,
      hostKey,
      metode,
      path,
      query: args.query,
      body: args.body,
      header: args.header,
      timeoutMs: 30_000,
    });
    const tokenGone = result.expired && statusTokenPath(loggedPath);
    if (tokenGone) await markShopeeExpired(row.id);
    await logShopeeCall({
      ownerId,
      accountId: row.id,
      label: row.label,
      asal: "shopee",
      metode: metode.trim().toUpperCase(),
      host: hostOf(hostKey),
      path: loggedPath,
      statusHttp: result.httpStatus,
      durasiMs: Date.now() - started,
      kodeError: tokenGone ? "TOKEN_EXPIRED" : result.limited ? "SHOPEE_RATE_LIMITED" : null,
    }).catch(() => undefined);
    return { httpStatus: result.httpStatus, header: result.header, body: result.body };
  } catch (err) {
    const code = err instanceof AppError ? err.code : "SHOPEE_UNAVAILABLE";
    if (code === "SOURCE_TIMEOUT" || code === "SHOPEE_UNAVAILABLE") {
      await logShopeeCall({
        ownerId,
        accountId: row.id,
        label: row.label,
        asal: "shopee",
        metode: metode.trim().toUpperCase() || "GET",
        host: hostOf(hostKey),
        path: loggedPath,
        statusHttp: null,
        durasiMs: Date.now() - started,
        kodeError: code,
      }).catch(() => undefined);
    }
    throw err;
  }
}

function statusTokenPath(path: string): boolean {
  const clean = path.split("?")[0]?.replace(/\/+$/, "") ?? "";
  return clean === "/api/v3/user/profile" || clean === "/api/v3/report/list";
}

function hostOf(hostKey: string): string {
  const key = hostKey.trim().toLowerCase();
  if (key === "seller") return "seller.shopee.co.id";
  if (key === "shopee") return "shopee.co.id";
  return "affiliate.shopee.co.id";
}
