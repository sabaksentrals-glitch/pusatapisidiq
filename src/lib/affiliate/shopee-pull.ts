import { AppError } from "./config.server.ts";
import { bersihRaw } from "./bersih.ts";
import { markShopeeExpired, shopeeFetch, type ShopeeCallDetail, type ShopeeCallResult } from "./shopee-http.ts";

export type PullOutcome = {
  ok: boolean;
  stopJob: boolean;
  jumlahBaris: number;
  errorCode: string | null;
  detail: ShopeeCallDetail | null;
  peringatan: { code: "CLICK_REPORT_UNAVAILABLE"; detail: ShopeeCallDetail } | null;
  perHari: HariTarik[];
  halaman: number;
  pageSize: number;
  /** Masih ada halaman. Berhenti karena anggaran langkah, bukan batas waktu job. */
  lanjut?: boolean;
};

type Metrics = {
  klik: number | null;
  pesanan: number;
  komisi: number;
  produk: number;
  pembelian: number;
  pembeli: number;
};

export type FlatRow = {
  orderId: string;
  checkoutId: string | null;
  waktu: Date | null;
  tanggal: string;
  statusPesanan: string | null;
  orderStatusMentah: string | null;
  namaProduk: string;
  jumlah: number;
  harga: number;
  total: number;
  komisi: number;
  komisiBersih: number;
  komisiBarang: number;
  netRaw: number;
  bawaBersih: boolean;
  statusKomisi: string | null;
  tagLink: Array<string | null>;
  itemId?: string;
  modelId?: string;
  raw?: unknown;
};

const KNOWN_KEYS = [
  "clicks",
  "click",
  "click_count",
  "orders",
  "order",
  "order_count",
  "est_commission",
  "estimated_commission",
  "commission",
  "item_sold",
  "items_sold",
  "order_amount",
  "gmv",
  "new_buyers",
  "new_buyer",
];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function num(value: unknown): number {
  if (typeof value === "string") value = value.replace(/[^\d.-]/g, "");
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export const SHOPEE_PAGE_SIZE = 500;
export const PAGE_SIZE_TURUN = [500, 200, 50] as const;
export const REPORT_PAGE_SIZE = SHOPEE_PAGE_SIZE;
export const REPORT_PATH = "/api/v3/report/list";
export const CLICK_PATH = "/api/v1/click_report/list";
/** Daftar di situs dipotong di sini (500 halaman × 20, atau 20 × 500). Selebihnya lewat Export CSV. */
export const KLIK_OFFSET_MAKS = 10_000;
export const KONKUREN_SHOPEE = 3;
export function konkurensiShopee(): number {
  const raw = Number(process.env.KONKUREN_SHOPEE ?? KONKUREN_SHOPEE);
  if (raw === 1 || raw === 2 || raw === 3) return raw;
  return KONKUREN_SHOPEE;
}
export const JEDA_HALAMAN_MS = 300;
export const JEDA_MAKS_MS = 2_000;
export const BACKOFF_429_MS = 30_000;
export const COBA_429 = 2;
export const PULL_BATAS_MS = 20 * 60 * 1000;
export const KLIK_CURIGA = 50;

export function idr(value: unknown): number {
  const n = num(value);
  if (!n) return 0;
  return Math.round(n / 100_000);
}

function text(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function eachDay(dari: string, sampai: string): string[] {
  const out: string[] = [];
  const start = Date.parse(`${dari}T00:00:00Z`);
  const end = Date.parse(`${sampai}T00:00:00Z`);
  for (let t = start; t <= end; t += 86_400_000) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

function bounds(day: string): { start: number; end: number } {
  return {
    start: Math.floor(new Date(`${day}T00:00:00+07:00`).getTime() / 1000),
    end: Math.floor(new Date(`${day}T23:59:59+07:00`).getTime() / 1000),
  };
}

function wibDateFromMs(ms: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(ms));
}

function timeMs(value: unknown): number | null {
  const n = num(value);
  if (!n) return null;
  return n > 10_000_000_000 ? n : n * 1000;
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Jeda dipecah supaya batas 20 menit tetap dihitung saat menunggu 429. */
async function tunggu(ms: number, lewat: () => boolean): Promise<boolean> {
  let left = Math.max(0, ms);
  while (left > 0) {
    if (lewat()) return false;
    const slice = Math.min(200, left);
    await pause(slice);
    left -= slice;
  }
  return !lewat();
}

function codeOk(result: ShopeeCallResult): boolean {
  return result.httpStatus === 200 && result.detail.shopeeCode === 0;
}

function fail(result: ShopeeCallResult, stopJob = false): PullOutcome {
  let errorCode = "SHOPEE_UNAVAILABLE";
  if (result.expired) errorCode = "TOKEN_EXPIRED";
  else if (result.limited || result.detail.shopeeCode === 90309999) errorCode = "SHOPEE_RATE_LIMITED";
  return {
    ok: false,
    stopJob: stopJob || result.limited,
    jumlahBaris: 0,
    errorCode,
    detail: result.detail,
    peringatan: null,
    perHari: [],
    halaman: 0,
    pageSize: SHOPEE_PAGE_SIZE,
  };
}

function listOf(body: unknown): unknown[] {
  const root = asRecord(body);
  const data = root && "data" in root ? root.data : body;
  if (Array.isArray(data)) return data;
  const rec = asRecord(data);
  if (!rec) return [];
  for (const key of ["list", "orders", "items", "reports", "conversions", "order_list"]) {
    if (Array.isArray(rec[key])) return rec[key] as unknown[];
  }
  return [];
}

function totalCount(body: unknown): number | null {
  const data = asRecord(asRecord(body)?.data) ?? asRecord(body);
  const n = Number(data?.total_count ?? data?.total ?? data?.totalCount);
  return Number.isFinite(n) ? n : null;
}

export function reportListQuery(page: number, dari: string, sampai: string, pageSize = SHOPEE_PAGE_SIZE) {
  return {
    page_num: page,
    page_size: (PAGE_SIZE_TURUN as readonly number[]).includes(pageSize) ? pageSize : SHOPEE_PAGE_SIZE,
    purchase_time_s: bounds(dari).start,
    purchase_time_e: bounds(sampai).end,
    version: 1,
  };
}

export function clickReportQuery(day: string) {
  const span = bounds(day);
  return {
    click_time_s: span.start,
    click_time_e: span.end,
    page_num: 1,
    page_size: 1,
  };
}

/** Halaman klik penuh. Jangan dipakai untuk hitung total_count (itu tetap page_size 1). */
export function clickReportPageQuery(day: string, page: number, pageSize = SHOPEE_PAGE_SIZE) {
  const span = bounds(day);
  const size = pageSize > 0 && pageSize <= SHOPEE_PAGE_SIZE ? pageSize : SHOPEE_PAGE_SIZE;
  return {
    click_time_s: span.start,
    click_time_e: span.end,
    page_num: Math.max(1, Math.trunc(page) || 1),
    page_size: size,
  };
}

export type BarisKlik = {
  clickId: string;
  waktu: Date | null;
  tanggal: string;
  tagLink: Array<string | null>;
  raw: unknown;
};

export function rowsFromClicks(body: unknown, fallbackDay: string): BarisKlik[] {
  const out: BarisKlik[] = [];
  const seen = new Set<string>();
  for (const entry of listOf(body)) {
    const rec = asRecord(entry);
    if (!rec) continue;
    const clickId = text(rec.click_id ?? rec.clickId ?? rec.clickid ?? rec.trace_id ?? rec.id).slice(0, 120);
    if (!clickId || seen.has(clickId)) continue;
    seen.add(clickId);
    const waktu = purchaseDate(rec.click_time ?? rec.clickTime ?? rec.time);
    out.push({
      clickId,
      waktu,
      tanggal: waktu ? wibDateFromMs(waktu.getTime()) : fallbackDay,
      tagLink: tagFrom([rec]),
      raw: bersihRaw(rec),
    });
  }
  return out;
}

/** true bila daftar API tidak akan mengembalikan semua klik. Shopee memotong offset di 10.000, termasuk bila total_count dilaporkan pas 10.000. */
export function klikPerluCsv(total: number | null, page = 1, pageSize = SHOPEE_PAGE_SIZE): boolean {
  if (total != null && total >= KLIK_OFFSET_MAKS) return true;
  return page * pageSize >= KLIK_OFFSET_MAKS && (total == null || total >= page * pageSize);
}

export function clickExportQuery(day: string): { click_time_s: number; click_time_e: number } {
  const span = bounds(day);
  return { click_time_s: span.start, click_time_e: span.end };
}

export function pesananExportQuery(day: string): { purchase_time_s: number; purchase_time_e: number; version: number } {
  const span = bounds(day);
  return { purchase_time_s: span.start, purchase_time_e: span.end, version: 1 };
}

function kunciKolomCsv(header: string): string {
  return header.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function pecahCsv(text: string, pemisah = ","): string[][] {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text.replace(/^\uFEFF/, "");
  const baris: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let kutip = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i] ?? "";
    if (kutip) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else kutip = false;
      } else cur += ch;
    } else if (ch === '"') kutip = true;
    else if (ch === pemisah) {
      row.push(cur);
      cur = "";
    } else if (ch === "\n") {
      row.push(cur);
      if (row.some((cell) => cell.trim())) baris.push(row);
      row = [];
      cur = "";
    } else if (ch !== "\r") cur += ch;
  }
  if (cur.length || row.length) {
    row.push(cur);
    if (row.some((cell) => cell.trim())) baris.push(row);
  }
  return baris;
}

function indeksNama(header: string[], nama: string[]): number {
  for (const cari of nama) {
    const i = header.indexOf(cari);
    if (i >= 0) return i;
  }
  return -1;
}

type JenisKolom = "persen" | "status" | "uang" | "waktu" | "id" | "teks";

function jenisKolom(nama: string): JenisKolom {
  if (/persen|percent|rate|persentase/.test(nama)) return "persen";
  if (/status/.test(nama)) return "status";
  if (/waktu|time|date|tanggal/.test(nama)) return "waktu";
  if (/commission|komisi|harga|price|amount|nilai|fee|pembelian|refund|pengembalian|value/.test(nama)) return "uang";
  if (/(^|[^a-z])id$|idpesanan|orderid|ordersn|itemid|modelid|shopid|checkout|clickid|idklik/.test(nama) || nama.endsWith("id")) return "id";
  return "teks";
}

function bentukSel(sel: string): JenisKolom | "kosong" {
  const s = sel.trim();
  if (!s || s === "-") return "kosong";
  if (s.includes("%")) return "persen";
  if (/^(pending|tertunda|completed|selesai|cancelled|canceled|dibatalkan|unpaid|paid|invalid|valid)$/i.test(s)) return "status";
  if (/^\d{4}[-/]\d{2}[-/]\d{2}/.test(s) || /^\d{2}[-/]\d{2}[-/]\d{4}/.test(s)) return "waktu";
  if (/^-?\d[\d.,]*$/.test(s)) return "uang";
  return "teks";
}

function skorBaris(tipe: JenisKolom[], cells: string[]): number {
  let skor = 0;
  for (let i = 0; i < tipe.length; i++) {
    const bentuk = bentukSel(cells[i] ?? "");
    const kolom = tipe[i] ?? "teks";
    if (bentuk === "kosong") skor += 1;
    else if (kolom === "uang" && bentuk === "persen") skor -= 8;
    else if (kolom === "persen" && bentuk === "persen") skor += 4;
    else if (kolom === "status" && bentuk === "status") skor += 4;
    else if (kolom === "uang" && bentuk === "uang") skor += 3;
    else if (kolom === "id" && bentuk === "uang") skor += 2;
    else if (kolom === "waktu" && bentuk === "waktu") skor += 3;
    else if (kolom === "teks") skor += 1;
    else skor -= 1;
  }
  return skor;
}

function gabungTeks(cells: string[], di: number, lebih: number, n: number): string[] | null {
  const baris = [...cells.slice(0, di), cells.slice(di, di + lebih + 1).map((sel) => sel.trim()).join(", "), ...cells.slice(di + lebih + 1)];
  return baris.length === n ? baris : null;
}

function persenDiUang(tipe: JenisKolom[], cells: string[]): boolean {
  for (let i = 0; i < tipe.length; i++) {
    if (tipe[i] === "uang" && (cells[i] ?? "").includes("%")) return true;
  }
  return false;
}

function rapikanBaris(tipe: JenisKolom[], cells: string[]): string[] {
  const n = tipe.length;
  if (cells.length === n) return cells;
  if (cells.length < n) return [...cells, ...Array(n - cells.length).fill("")];
  const lebih = cells.length - n;
  const batasUang = tipe.findIndex((kolom) => kolom === "uang" || kolom === "persen");
  const teks = tipe.flatMap((kolom, i) => (kolom === "teks" && (batasUang < 0 || i < batasUang) ? [i] : []));
  const urut = (teks.length ? teks : [0]).reverse();
  const cepat = gabungTeks(cells, urut[0] ?? 0, lebih, n);
  if (cepat && !persenDiUang(tipe, cepat)) return cepat;
  let terbaik = cepat ?? cells.slice(0, n);
  let nilai = cepat ? skorBaris(tipe, cepat) : -1_000;
  for (let k = 1; k < urut.length && k < 4; k++) {
    const baris = gabungTeks(cells, urut[k] ?? 0, lebih, n);
    if (!baris) continue;
    const skor = skorBaris(tipe, baris);
    if (skor > nilai) {
      nilai = skor;
      terbaik = baris;
    }
  }
  return terbaik;
}

/** Parse CSV lalu rapikan baris yang koma di nama barang menggeser kolom. */
export function tabelCsv(csv: string): string[][] {
  const kepala = csv.slice(0, csv.indexOf("\n") < 0 ? csv.length : csv.indexOf("\n"));
  const koma = (kepala.match(/,/g) ?? []).length;
  const titikKoma = (kepala.match(/;/g) ?? []).length;
  const tabel = pecahCsv(csv, titikKoma > koma ? ";" : ",");
  if (tabel.length < 2) return tabel;
  const tipe = tabel[0]!.map((sel) => jenisKolom(kunciKolomCsv(sel)));
  return [tabel[0]!, ...tabel.slice(1).map((row) => rapikanBaris(tipe, row))];
}

const ARTI_HEADER: Record<string, string> = {
  affiliatenetcommission: "Komisi Bersih",
  affiliatenetcommissionrp: "Komisi Bersih",
  komisibersih: "Komisi Bersih",
  komisibersihaffiliate: "Komisi Bersih",
  komisibersihaffiliaterp: "Komisi Bersih",
  affiliateitemcommission: "Komisi Barang",
  affiliateitemcommissionrp: "Komisi Barang",
  affiliateordercommission: "Komisi Pesanan",
  affiliateordercommissionrp: "Komisi Pesanan",
  affiliateitemstatus: "Status Komisi",
  affiliatecommissionstatus: "Status Komisi",
  orderid: "ID Pesanan",
  ordersn: "ID Pesanan",
  idpesanan: "ID Pesanan",
  orderstatus: "Status Pesanan",
  statuspesanan: "Status Pesanan",
  itemname: "Nama Barang",
  productname: "Nama Barang",
  namabarang: "Nama Barang",
  shopname: "Nama Toko",
  namatoko: "Nama Toko",
  purchasevalue: "Nilai Pembelian",
  nilaipembelian: "Nilai Pembelian",
  nilaipembelianrp: "Nilai Pembelian",
  clickid: "ID Klik",
  idklik: "ID Klik",
  clicktime: "Waktu Klik",
  waktuklik: "Waktu Klik",
  subid1: "Tag link 1",
  subid2: "Tag link 2",
  subid3: "Tag link 3",
  subid4: "Tag link 4",
  subid5: "Tag link 5",
};

function tulisAngka(raw: string): string {
  let s = raw.trim().replace(/rp/gi, "").replace(/\s/g, "");
  if (!s || s === "-") return raw.trim();
  const persen = s.endsWith("%");
  if (persen) s = s.slice(0, -1);
  const negatif = s.startsWith("-");
  if (negatif) s = s.slice(1);
  const koma = s.lastIndexOf(",");
  const titik = s.lastIndexOf(".");
  if (koma >= 0 && titik >= 0) s = koma > titik ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (koma >= 0) {
    const pecah = s.split(",");
    const ekor = pecah[pecah.length - 1] ?? "";
    s = pecah.length === 2 && ekor.length !== 3 ? `${pecah[0]}.${ekor}` : pecah.join("");
  } else if (titik >= 0) {
    const pecah = s.split(".");
    s = pecah.length > 2 ? pecah.join("") : `${pecah[0]}.${pecah[1] ?? ""}`;
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return raw.trim();
  const abs = Math.abs(n);
  const tetap = persen ? abs.toFixed(2) : abs.toFixed(4).replace(/\.?0+$/, "");
  const [utuh, pecah = ""] = tetap.split(".");
  const ribuan = (utuh || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const teks = `${negatif ? "-" : ""}${pecah ? `${ribuan},${pecah}` : ribuan}`;
  return persen ? `${teks}%` : teks;
}

function tulisStatus(raw: string): string {
  const kunci = kunciKolomCsv(raw);
  if (kunci === "pending" || kunci === "unpaid") return "Tertunda";
  if (kunci === "completed" || kunci === "paid") return "Selesai";
  if (kunci === "cancelled" || kunci === "canceled") return "Dibatalkan";
  return raw.trim();
}

/** Tabel untuk Excel: kolom rata, judul Indonesia, angka memakai koma desimal. */
export function tabelExcel(csv: string): string[][] {
  const tabel = tabelCsv(csv);
  if (!tabel.length) return [];
  const tipe = tabel[0]!.map((sel) => jenisKolom(kunciKolomCsv(sel)));
  const kepala = tabel[0]!.map((sel) => ARTI_HEADER[kunciKolomCsv(sel)] ?? sel.trim());
  const isi = tabel.slice(1).map((row) => row.map((sel, i) => {
    const kolom = tipe[i] ?? "teks";
    if (kolom === "uang" && sel.includes("%")) return "";
    if (kolom === "uang" || kolom === "persen") return tulisAngka(sel);
    if (kolom === "status") return tulisStatus(sel);
    return sel.trim();
  }));
  return [kepala, ...isi];
}

function waktuCsv(value: string): Date | null {
  const trimmed = value.trim();
  if (/^\d{10,13}$/.test(trimmed)) {
    const n = Number(trimmed);
    return new Date(n > 10_000_000_000 ? n : n * 1000);
  }
  const iso = /^(\d{4})[-/](\d{2})[-/](\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(trimmed);
  if (iso) return new Date(`${iso[1]}-${iso[2]}-${iso[3]}T${iso[4]}:${iso[5]}:${iso[6]}+07:00`);
  const dmy = /^(\d{2})[-/](\d{2})[-/](\d{4})[ T](\d{2}):(\d{2}):(\d{2})/.exec(trimmed);
  if (dmy) return new Date(`${dmy[3]}-${dmy[2]}-${dmy[1]}T${dmy[4]}:${dmy[5]}:${dmy[6]}+07:00`);
  return null;
}

/** Baris dari CSV tombol Export di Laporan Klik. Header Inggris atau Indonesia. */
export function rowsFromClickCsv(csv: string, fallbackDay: string): BarisKlik[] {
  const tabel = tabelCsv(csv);
  if (!tabel.length) return [];
  const header = tabel[0]!.map(kunciKolomCsv);
  const idx = (nama: string[]) => indeksNama(header, nama);
  const iId = idx(["clickid", "idklik", "clicksid", "klikid"]);
  const iWaktu = idx(["clicktime", "waktuklik", "waktu", "time"]);
  const iSub = [1, 2, 3, 4, 5].map((n) => idx([`subid${n}`, `taglink${n}`]));
  const iGabung = idx(["subid", "subids"]);
  const iRegion = idx(["clickregion", "wilayahklik", "region"]);
  const iRef = idx(["referrer", "sumber", "lastexternalsource"]);
  const data = iId >= 0 ? tabel.slice(1) : tabel;
  const idCol = iId >= 0 ? iId : 0;
  const out: BarisKlik[] = [];
  const seen = new Set<string>();
  for (const cells of data) {
    const clickId = (cells[idCol] ?? "").trim().slice(0, 120);
    if (!clickId || seen.has(clickId) || kunciKolomCsv(clickId) === "clickid") continue;
    seen.add(clickId);
    const waktuTeks = iWaktu >= 0 ? (cells[iWaktu] ?? "") : "";
    const waktu = waktuCsv(waktuTeks);
    const subLangsung = iSub.map((col) => (col >= 0 ? (cells[col] ?? "").trim() : ""));
    const sub = subLangsung.some(Boolean) ? "" : (iGabung >= 0 ? (cells[iGabung] ?? "").trim() : "");
    const rec: Record<string, unknown> = {
      click_id: clickId,
      click_time: waktuTeks,
      sub_id: sub,
      sub_id1: subLangsung[0] ?? "",
      sub_id2: subLangsung[1] ?? "",
      sub_id3: subLangsung[2] ?? "",
      sub_id4: subLangsung[3] ?? "",
      sub_id5: subLangsung[4] ?? "",
      click_region: iRegion >= 0 ? (cells[iRegion] ?? "").trim() : "",
      referrer: iRef >= 0 ? (cells[iRef] ?? "").trim() : "",
    };
    out.push({
      clickId,
      waktu,
      tanggal: waktu ? wibDateFromMs(waktu.getTime()) : fallbackDay,
      tagLink: tagFrom([rec]),
      raw: bersihRaw(rec),
    });
  }
  return out;
}

function rupiahCsv(raw: string): number {
  let s = raw.trim().replace(/rp/gi, "").replace(/\s/g, "");
  if (!s || s === "-" || s.includes("%")) return 0;
  const negatif = s.startsWith("-");
  if (negatif) s = s.slice(1);
  const koma = s.lastIndexOf(",");
  const titik = s.lastIndexOf(".");
  if (koma >= 0 && titik >= 0) {
    s = koma > titik ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (koma >= 0) {
    const pecah = s.split(",");
    const ekor = pecah[pecah.length - 1] ?? "";
    s = pecah.length === 2 && ekor.length !== 3 ? `${pecah[0]}.${ekor}` : pecah.join("");
  } else if (titik >= 0) {
    const pecah = s.split(".");
    s = pecah.length > 2 ? pecah.join("") : `${pecah[0]}.${pecah[1] ?? ""}`;
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return 0;
  const hasil = Math.round(n);
  return negatif ? -hasil : hasil;
}

function labelStatusCsv(raw: string): string | null {
  const teks = raw.trim();
  if (!teks) return null;
  if (/^\d+$/.test(teks)) return displayLabel(Number(teks));
  const kunci = kunciKolomCsv(teks);
  if (kunci === "tertunda" || kunci === "pending" || kunci === "unpaid") return "Tertunda";
  if (kunci === "dibatalkan" || kunci === "cancelled" || kunci === "canceled") return "Dibatalkan";
  if (kunci === "belumdibayar") return "Belum Dibayar";
  if (kunci === "selesai" || kunci === "completed" || kunci === "paid") return "Selesai";
  return teks.slice(0, 80);
}

/** Baris dari CSV tombol Export di Laporan Konversi. Uang sudah rupiah, tidak dibagi 100.000. null bila ini bukan file pesanan. */
export function rowsFromPesananCsv(csv: string, fallbackDay: string): FlatRow[] | null {
  const tabel = tabelCsv(csv);
  if (!tabel.length) return null;
  const header = tabel[0]!.map(kunciKolomCsv);
  const data = tabel.slice(1);
  const idx = (nama: string[]) => indeksNama(header, nama);
  const iOrder = idx(["idpesanan", "orderid", "ordersn", "nomorpesanan"]);
  if (iOrder < 0) return null;
  const iStatus = idx(["statuspesanan", "orderstatus"]);
  const iWaktu = idx(["waktupemesanan", "purchasetime", "conversiontime", "waktupesan", "ordertime"]);
  const iNama = idx(["namabarang", "namaproduk", "itemname", "productname"]);
  const iBarang = idx(["idbarang", "itemid"]);
  const iModel = idx(["idmodel", "modelid"]);
  const iQty = idx(["jumlah", "qty", "quantity"]);
  const iHarga = idx(["hargarp", "harga", "itemprice", "price", "pricerp"]);
  const iNilai = idx(["nilaipembelianrp", "nilaipembelian", "purchasevalue", "actualamount", "orderamount"]);
  const iBarangKom = idx(["komisibarangaffiliaterp", "komisibarangaffiliate", "affiliateitemcommissionrp", "affiliateitemcommission"]);
  const iOrderKom = idx(["komisipesananaffiliaterp", "komisipesananaffiliate", "affiliateordercommissionrp", "affiliateordercommission"]);
  const iBersih = idx(["affiliatenetcommission", "affiliatenetcommissionrp", "komisibersihaffiliaterp", "komisibersihaffiliate", "komisibersih"]);
  const iStatusKom = idx(["statuskomisiaffiliate", "statuskomisi", "affiliateitemstatus", "affiliatecommissionstatus"]);
  const iCheckout = idx(["idcheckout", "checkoutid"]);
  const iSub = [1, 2, 3, 4, 5].map((n) => idx([`subid${n}`, `taglink${n}`]));
  const out: FlatRow[] = [];
  const pertama = new Set<string>();
  for (const cells of data) {
    const orderId = (cells[iOrder] ?? "").trim().slice(0, 80);
    if (!orderId || kunciKolomCsv(orderId) === "idpesanan") continue;
    const waktuTeks = iWaktu >= 0 ? (cells[iWaktu] ?? "") : "";
    const waktu = waktuCsv(waktuTeks);
    const nama = ((iNama >= 0 ? cells[iNama] : "") ?? "").trim().slice(0, 500) || "(tanpa nama)";
    const itemId = ((iBarang >= 0 ? cells[iBarang] : "") ?? "").trim().slice(0, 80);
    const modelId = ((iModel >= 0 ? cells[iModel] : "") ?? "").trim().slice(0, 80);
    const sub: Record<string, string> = {};
    iSub.forEach((col, i) => {
      if (col >= 0) sub[`sub_id${i + 1}`] = (cells[col] ?? "").trim();
    });
    const baru = !pertama.has(orderId);
    if (baru) pertama.add(orderId);
    const bersih = iBersih >= 0 ? rupiahCsv(cells[iBersih] ?? "") : 0;
    const rec: Record<string, unknown> = { ...sub, order_sn: orderId };
    out.push({
      orderId,
      checkoutId: iCheckout >= 0 ? ((cells[iCheckout] ?? "").trim().slice(0, 80) || null) : null,
      waktu,
      tanggal: waktu ? wibDateFromMs(waktu.getTime()) : fallbackDay,
      statusPesanan: iStatus >= 0 ? labelStatusCsv(cells[iStatus] ?? "") : null,
      orderStatusMentah: iStatus >= 0 ? ((cells[iStatus] ?? "").trim().slice(0, 40) || null) : null,
      namaProduk: nama,
      jumlah: iQty >= 0 ? Math.max(0, Math.round(rupiahCsv(cells[iQty] ?? ""))) || 1 : 1,
      harga: iHarga >= 0 ? rupiahCsv(cells[iHarga] ?? "") : 0,
      total: iNilai >= 0 ? rupiahCsv(cells[iNilai] ?? "") : 0,
      komisi: baru && iOrderKom >= 0 ? rupiahCsv(cells[iOrderKom] ?? "") : 0,
      komisiBersih: bersih,
      komisiBarang: iBarangKom >= 0 ? rupiahCsv(cells[iBarangKom] ?? "") : 0,
      netRaw: bersih * 100_000,
      bawaBersih: bersih !== 0,
      statusKomisi: iStatusKom >= 0 ? ((cells[iStatusKom] ?? "").trim().slice(0, 80) || null) : null,
      tagLink: tagFrom([rec]),
      itemId: itemId || undefined,
      modelId: modelId || undefined,
      raw: bersihRaw({ order_id: orderId, item_id: itemId, model_id: modelId, nama }),
    });
  }
  return lengkapiId(dedupeNames(out));
}

const NAMA_BERSIH = ["affiliatenetcommission", "affiliatenetcommissionrp", "komisibersihaffiliaterp", "komisibersihaffiliate", "komisibersih"];
const NAMA_PESANAN = ["idpesanan", "orderid", "ordersn", "nomorpesanan"];

/** Hitung pesanan dan komisi bersih tanpa menyusun ulang seluruh baris. */
export function ringkasPesananCek(csv: string): { pesanan: number; komisi: number; tag: Map<string, { pesanan: number; komisi: number }> } | null {
  const tabel = tabelCsv(csv);
  if (!tabel.length) return null;
  const header = tabel[0]!.map(kunciKolomCsv);
  const iOrder = indeksNama(header, NAMA_PESANAN);
  if (iOrder < 0) return null;
  const iBersih = indeksNama(header, NAMA_BERSIH);
  const iSub = indeksNama(header, ["subid1", "taglink1"]);
  const unik = new Set<string>();
  const tag = new Map<string, { pesanan: number; komisi: number }>();
  let pesanan = 0;
  let komisi = 0;
  for (let i = 1; i < tabel.length; i++) {
    const cells = tabel[i] ?? [];
    const orderId = (cells[iOrder] ?? "").trim();
    if (!orderId || NAMA_PESANAN.includes(kunciKolomCsv(orderId))) continue;
    const bersih = iBersih >= 0 ? rupiahCsv(cells[iBersih] ?? "") : 0;
    const nama = iSub >= 0 ? (cells[iSub] ?? "").trim() : "";
    const baru = !unik.has(orderId);
    if (baru) {
      unik.add(orderId);
      pesanan += 1;
    }
    komisi += bersih;
    const slot = tag.get(nama) ?? { pesanan: 0, komisi: 0 };
    if (baru) slot.pesanan += 1;
    slot.komisi += bersih;
    tag.set(nama, slot);
  }
  return { pesanan, komisi, tag };
}

/** Hitung klik dari nama kolom, tanpa menyimpan tiap baris. */
export function ringkasKlikCek(csv: string): { klik: number; tag: Map<string, number> } {
  const tabel = tabelCsv(csv);
  const tag = new Map<string, number>();
  if (tabel.length < 2) return { klik: 0, tag };
  const header = tabel[0]!.map(kunciKolomCsv);
  const iId = indeksNama(header, ["clickid", "idklik", "clicksid", "klikid"]);
  const iSub = indeksNama(header, ["subid1", "taglink1"]);
  const iGabung = indeksNama(header, ["subid", "subids"]);
  const unik = iId >= 0 ? new Set<string>() : null;
  let klik = 0;
  for (let i = 1; i < tabel.length; i++) {
    const cells = tabel[i] ?? [];
    if (unik) {
      const id = (cells[iId] ?? "").trim();
      if (!id || unik.has(id) || kunciKolomCsv(id) === "clickid") continue;
      unik.add(id);
    } else if (!cells.some((sel) => sel.trim())) continue;
    klik += 1;
    const nama = iSub >= 0 ? (cells[iSub] ?? "").trim() : iGabung >= 0 ? ((cells[iGabung] ?? "").split("-")[0] ?? "").trim() : "";
    tag.set(nama, (tag.get(nama) ?? 0) + 1);
  }
  return { klik, tag };
}

export function klikMasihAda(body: unknown, page: number, pageSize: number): boolean {
  const data = asRecord(asRecord(body)?.data) ?? asRecord(body);
  if (data && typeof data.has_more === "boolean") return data.has_more;
  if (data && typeof data.hasMore === "boolean") return data.hasMore;
  const total = totalCount(body);
  if (total != null && page * pageSize >= total) return false;
  return listOf(body).length >= pageSize;
}

export function clicksFromReport(body: unknown): number | null {
  const data = asRecord(asRecord(body)?.data);
  if (!data || data.total_count == null || data.total_count === "") return null;
  const n = Number(data.total_count);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

function arrayOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function purchaseDate(value: unknown): Date | null {
  const ms = timeMs(value);
  return ms ? new Date(ms) : null;
}

function displayCode(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    if (Number.isFinite(n)) return Math.trunc(n);
  }
  return null;
}

/** Label hanya dari display_order_status. order_status tidak dipakai. */
function displayLabel(value: unknown): string | null {
  if (value == null || value === "") return null;
  const code = displayCode(value);
  if (code === 1) return "Tertunda";
  if (code === 3) return "Dibatalkan";
  if (code === 4) return "Belum Dibayar";
  if (code != null) return `Status ${code}`;
  const raw = text(value);
  return raw ? `Status ${raw}`.slice(0, 80) : null;
}

function orderDisplay(order: Record<string, unknown>, checkout: Record<string, unknown>): unknown {
  if (order.display_order_status != null && order.display_order_status !== "") return order.display_order_status;
  for (const item of arrayOf(order.items ?? order.item_list)) {
    const rec = asRecord(item);
    if (rec && rec.display_order_status != null && rec.display_order_status !== "") return rec.display_order_status;
  }
  if (checkout.display_order_status != null && checkout.display_order_status !== "") return checkout.display_order_status;
  return null;
}

function orderStatusMentah(order: Record<string, unknown>, checkout: Record<string, unknown>): string | null {
  const raw = text(order.order_status ?? checkout.order_status);
  return raw ? raw.slice(0, 40) : null;
}

function tagFrom(sources: unknown[]): Array<string | null> {
  for (const source of sources) {
    const rec = asRecord(source);
    if (!rec) continue;
    const direct = [1, 2, 3, 4, 5].map((i) => text(rec[`tag_link${i}`] ?? rec[`Tag_link${i}`] ?? rec[`sub_id${i}`] ?? rec[`subId${i}`]));
    if (direct.some(Boolean)) return direct.map((part) => part || null);
    const raw = rec.utm_content ?? rec.sub_id ?? rec.sub_ids;
    if (Array.isArray(raw)) {
      const parts = raw.map((part) => text(part));
      while (parts.length < 5) parts.push("");
      return parts.slice(0, 5).map((part) => part || null);
    }
    const joined = text(raw);
    if (!joined) continue;
    const parts = joined.split("-");
    while (parts.length < 5) parts.push("");
    return parts.slice(0, 5).map((part) => part.trim() || null);
  }
  return [null, null, null, null, null];
}

function itemCommission(item: Record<string, unknown>): number {
  return idr(item.item_commission ?? item.itemCommission ?? 0);
}

function buildRow(input: {
  orderId: string;
  checkoutId: string | null;
  waktu: Date | null;
  fallbackDay: string;
  status: string | null;
  orderStatusMentah: string | null;
  item: Record<string, unknown>;
  komisi: number;
  komisiBersih: number;
  komisiBarang: number;
  netRaw: number;
  bawaBersih: boolean;
  tags: Array<string | null>;
}): FlatRow {
  const nama = (text(input.item.item_name ?? input.item.itemName ?? input.item.product_name ?? input.item.model_name) || "(tanpa nama)").slice(0, 500);
  const jumlah = input.item.qty != null || input.item.quantity != null || input.item.item_qty != null
    ? Math.max(0, Math.round(num(input.item.qty ?? input.item.quantity ?? input.item.item_qty)))
    : 1;
  const harga = idr(input.item.item_price ?? input.item.price ?? 0);
  const total = input.item.actual_amount != null && input.item.actual_amount !== "" ? idr(input.item.actual_amount) : harga * jumlah;
  return {
    orderId: input.orderId.slice(0, 80),
    checkoutId: input.checkoutId ? input.checkoutId.slice(0, 80) : null,
    waktu: input.waktu,
    tanggal: input.waktu ? wibDateFromMs(input.waktu.getTime()) : input.fallbackDay,
    statusPesanan: input.status,
    orderStatusMentah: input.orderStatusMentah,
    namaProduk: nama,
    jumlah,
    harga,
    total,
    komisi: input.komisi,
    komisiBersih: input.komisiBersih,
    komisiBarang: input.komisiBarang,
    netRaw: input.netRaw ?? 0,
    bawaBersih: Boolean(input.bawaBersih),
    statusKomisi: text(input.item.affiliate_item_status ?? input.item.commission_status ?? input.item.item_status) || null,
    tagLink: input.tags,
  };
}

export function rowsFromReport(body: unknown, fallbackDay: string): FlatRow[] {
  const flat: FlatRow[] = [];
  for (const entry of listOf(body)) {
    const checkout = asRecord(entry);
    if (!checkout) continue;
    const orders = arrayOf(checkout.orders ?? checkout.order_list);
    const itemNamed = text(checkout.item_name ?? checkout.itemName ?? checkout.product_name);
    if (orders.length && !itemNamed) {
      const checkoutId = text(checkout.checkout_id ?? checkout.checkoutId) || null;
      const waktu = purchaseDate(checkout.purchase_time ?? checkout.place_order_time);
      const netRaw = num(checkout.affiliate_net_commission ?? checkout.net_commission ?? 0);
      const prepared = orders.map((orderValue) => {
        const order = asRecord(orderValue) ?? {};
        const items = (arrayOf(order.items ?? order.item_list).length ? arrayOf(order.items ?? order.item_list) : [order]).map((value) => asRecord(value) ?? {});
        const display = orderDisplay(order, checkout);
        return {
          order,
          items,
          status: displayLabel(display),
          earns: displayCode(display) === 1,
          gross: items.reduce((sum, item) => sum + itemCommission(item), 0),
          orderId: text(order.order_sn ?? order.order_id ?? order.orderId) || `checkout-${checkoutId ?? flat.length}`,
          mentah: orderStatusMentah(order, checkout),
        };
      });
      const earnsAny = prepared.some((order) => order.earns);
      let firstOfCheckout = true;
      for (const order of prepared) {
        order.items.forEach((item, itemIndex) => {
          const built = buildRow({
            orderId: order.orderId,
            checkoutId,
            waktu,
            fallbackDay,
            status: order.status,
            orderStatusMentah: order.mentah,
            item,
            komisi: itemIndex === 0 && order.earns ? order.gross : 0,
            komisiBersih: 0,
            komisiBarang: itemCommission(item),
            netRaw: firstOfCheckout && earnsAny ? netRaw : 0,
            bawaBersih: firstOfCheckout && earnsAny,
            tags: tagFrom([item, order.order, checkout]),
          });
          built.itemId = (text(item.item_id ?? item.itemId ?? item.itemid) || `i${itemIndex}`).slice(0, 80);
          built.modelId = text(item.model_id ?? item.modelId ?? item.modelid).slice(0, 80);
          built.raw = bersihRaw(item);
          flat.push(built);
          firstOfCheckout = false;
        });
      }
      continue;
    }
    const display = checkout.display_order_status;
    const earns = displayCode(display) === 1;
    const barang = itemCommission(checkout);
    const netRaw = num(checkout.affiliate_net_commission ?? checkout.net_commission ?? checkout.item_commission ?? checkout.commission ?? 0);
    const satu = buildRow({
      orderId: text(checkout.order_sn ?? checkout.order_id) || `baris-${flat.length}`,
      checkoutId: text(checkout.checkout_id ?? checkout.checkoutId) || null,
      waktu: purchaseDate(checkout.purchase_time ?? checkout.place_order_time),
      fallbackDay,
      status: displayLabel(display),
      orderStatusMentah: orderStatusMentah(checkout, checkout),
      item: checkout,
      komisi: earns ? barang || Math.round(netRaw / 100_000) : 0,
      komisiBersih: 0,
      komisiBarang: barang,
      netRaw: earns ? netRaw : 0,
      bawaBersih: earns,
      tags: tagFrom([checkout]),
    });
    satu.itemId = (text(checkout.item_id ?? checkout.itemId) || "i0").slice(0, 80);
    satu.modelId = text(checkout.model_id ?? checkout.modelId).slice(0, 80);
    satu.raw = bersihRaw(checkout);
    flat.push(satu);
  }
  return bulatkanKomisi(lengkapiId(dedupeNames(flat)));
}

function lengkapiId(rows: FlatRow[]): FlatRow[] {
  const seen = new Set<string>();
  return rows.map((row, index) => {
    let itemId = (row.itemId || `i${index}`).slice(0, 80);
    const modelId = (row.modelId || "").slice(0, 80);
    let n = 2;
    while (seen.has(`${row.orderId}\0${itemId}\0${modelId}`)) {
      itemId = `${itemId}#${n++}`.slice(0, 80);
    }
    seen.add(`${row.orderId}\0${itemId}\0${modelId}`);
    return itemId === row.itemId && modelId === (row.modelId || "") ? row : { ...row, itemId, modelId };
  });
}

function pick(data: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (data[key] != null && data[key] !== "") return data[key];
  }
  return undefined;
}

export function metricsFrom(body: unknown): Metrics | null {
  const root = asRecord(body);
  const data = asRecord(root && "data" in root ? root.data : root);
  if (!data) return null;
  if (!KNOWN_KEYS.some((key) => data[key] != null && data[key] !== "")) return null;
  const klikRaw = pick(data, ["clicks", "click", "click_count"]);
  return {
    klik: klikRaw == null ? null : num(klikRaw),
    pesanan: num(pick(data, ["orders", "order", "order_count"])),
    komisi: idr(pick(data, ["est_commission", "estimated_commission", "commission"])),
    produk: num(pick(data, ["item_sold", "items_sold"])),
    pembelian: idr(pick(data, ["order_amount", "gmv"])),
    pembeli: num(pick(data, ["new_buyers", "new_buyer"])),
  };
}

/** Jumlahkan affiliate_net_commission mentah, bagi 1e5, bulatkan sekali. */
function bulatkanKomisi(rows: FlatRow[]): FlatRow[] {
  let raw = 0;
  let assigned = 0;
  return rows.map((row) => {
    if (!row.bawaBersih) return { ...row, komisiBersih: 0 };
    raw += row.netRaw;
    const target = Math.round(raw / 100_000);
    const komisiBersih = target - assigned;
    assigned = target;
    return { ...row, komisiBersih };
  });
}

function bulatkanPerHari(rows: FlatRow[]): FlatRow[] {
  const groups = new Map<string, FlatRow[]>();
  const order: string[] = [];
  for (const row of rows) {
    if (!groups.has(row.tanggal)) order.push(row.tanggal);
    const bag = groups.get(row.tanggal) ?? [];
    bag.push(row);
    groups.set(row.tanggal, bag);
  }
  const out: FlatRow[] = [];
  for (const day of order) out.push(...bulatkanKomisi(groups.get(day) ?? []));
  return out;
}

function dedupeNames(rows: FlatRow[]): FlatRow[] {
  const seen = new Set<string>();
  return rows.map((row) => {
    let name = row.namaProduk;
    let n = 2;
    while (seen.has(`${row.orderId}\0${name}`)) name = `${row.namaProduk} #${n++}`.slice(0, 500);
    seen.add(`${row.orderId}\0${name}`);
    return name === row.namaProduk ? row : { ...row, namaProduk: name };
  });
}

async function saveSummary(
  accountId: string,
  tanggal: string,
  metrics: Metrics,
  bagian: "semua" | "klik" | "pesanan" = "semua",
): Promise<void> {
  const { q } = await import("./db.server.ts");
  if (bagian === "klik") {
    await q(
      `insert into affiliate_daily_summary
        (account_id, tanggal, klik, pesanan, komisi_kotor_idr, produk_terjual, total_pembelian_idr, pembeli_baru, ditarik_at)
       values ($1, $2::date, $3, 0, 0, 0, 0, 0, now())
       on conflict (account_id, tanggal) do update set
         klik = excluded.klik,
         ditarik_at = now()`,
      [accountId, tanggal, metrics.klik],
      2_000,
    );
    return;
  }
  if (bagian === "pesanan") {
    await q(
      `insert into affiliate_daily_summary
        (account_id, tanggal, klik, pesanan, komisi_kotor_idr, produk_terjual, total_pembelian_idr, pembeli_baru, ditarik_at)
       values ($1, $2::date, null, $3, $4, $5, $6, $7, now())
       on conflict (account_id, tanggal) do update set
         pesanan = excluded.pesanan,
         komisi_kotor_idr = excluded.komisi_kotor_idr,
         produk_terjual = excluded.produk_terjual,
         total_pembelian_idr = excluded.total_pembelian_idr,
         pembeli_baru = excluded.pembeli_baru,
         ditarik_at = now()`,
      [accountId, tanggal, metrics.pesanan, metrics.komisi, metrics.produk, metrics.pembelian, metrics.pembeli],
      2_000,
    );
    return;
  }
  await q(
    `insert into affiliate_daily_summary
      (account_id, tanggal, klik, pesanan, komisi_kotor_idr, produk_terjual, total_pembelian_idr, pembeli_baru, ditarik_at)
     values ($1, $2::date, $3, $4, $5, $6, $7, $8, now())
     on conflict (account_id, tanggal) do update set
       klik = coalesce(excluded.klik, affiliate_daily_summary.klik),
       pesanan = excluded.pesanan,
       komisi_kotor_idr = excluded.komisi_kotor_idr,
       produk_terjual = excluded.produk_terjual,
       total_pembelian_idr = excluded.total_pembelian_idr,
       pembeli_baru = excluded.pembeli_baru,
       ditarik_at = now()`,
    [accountId, tanggal, metrics.klik, metrics.pesanan, metrics.komisi, metrics.produk, metrics.pembelian, metrics.pembeli],
    2_000,
  );
}

async function rekapDariDb(
  accountId: string,
  dari: string,
  sampai: string,
  klikHari: Map<string, number | null>,
  bagian: "semua" | "klik" | "pesanan",
): Promise<void> {
  const { q } = await import("./db.server.ts");
  const rows = await q<{ tanggal: string; pesanan: number; komisi: string; produk: string; pembelian: string }>(
    `select tanggal::text as tanggal,
            count(distinct order_id)::int as pesanan,
            coalesce(sum(komisi_bersih_idr), 0)::text as komisi,
            coalesce(sum(jumlah), 0)::text as produk,
            coalesce(sum(total_pembelian_idr), 0)::text as pembelian
     from affiliate_conversions
     where account_id = $1 and tanggal between $2::date and $3::date
     group by tanggal`,
    [accountId, dari, sampai],
    3_000,
  );
  for (const row of rows) {
    await saveSummary(accountId, row.tanggal.slice(0, 10), {
      klik: klikHari.has(row.tanggal.slice(0, 10)) ? (klikHari.get(row.tanggal.slice(0, 10)) ?? null) : null,
      pesanan: Number(row.pesanan) || 0,
      komisi: Number(row.komisi) || 0,
      produk: Number(row.produk) || 0,
      pembelian: Number(row.pembelian) || 0,
      pembeli: 0,
    }, bagian === "klik" ? "pesanan" : bagian);
  }
}

/** Rekap harian sekali di akhir job, bukan di tiap halaman. */
export async function rekapKonversi(accountId: string, dari: string, sampai: string): Promise<void> {
  await rekapDariDb(accountId, dari, sampai, new Map(), "pesanan");
}

type SqlQuery = (text: string, params?: unknown[]) => Promise<unknown>;

/** Satu statement upsert untuk paling banyak 500 baris. Tanpa DELETE. */
export async function tulisKonversi(query: SqlQuery, accountId: string, rows: FlatRow[]): Promise<void> {
  for (let i = 0; i < rows.length; i += SHOPEE_PAGE_SIZE) {
    const slice = rows.slice(i, i + SHOPEE_PAGE_SIZE);
    if (!slice.length) continue;
    await query(
      `insert into affiliate_conversions
        (account_id, order_id, checkout_id, waktu_pesan, tanggal, status_pesanan, nama_produk,
         jumlah, harga_idr, total_pembelian_idr, komisi_idr, status_komisi,
         tag_link1, tag_link2, tag_link3, tag_link4, tag_link5, komisi_bersih_idr, komisi_barang_idr, order_status_mentah, ditarik_at)
       select $1::uuid, u.order_id, u.checkout_id, u.waktu_pesan, u.tanggal, u.status_pesanan, u.nama_produk,
         u.jumlah, u.harga_idr, u.total_pembelian_idr, u.komisi_idr, u.status_komisi,
         u.tag_link1, u.tag_link2, u.tag_link3, u.tag_link4, u.tag_link5, u.komisi_bersih_idr, u.komisi_barang_idr, u.order_status_mentah, now()
       from unnest(
         $2::text[], $3::text[], $4::timestamptz[], $5::date[], $6::text[], $7::text[],
         $8::int[], $9::bigint[], $10::bigint[], $11::bigint[], $12::text[],
         $13::text[], $14::text[], $15::text[], $16::text[], $17::text[],
         $18::bigint[], $19::bigint[], $20::text[]
       ) as u(order_id, checkout_id, waktu_pesan, tanggal, status_pesanan, nama_produk,
         jumlah, harga_idr, total_pembelian_idr, komisi_idr, status_komisi,
         tag_link1, tag_link2, tag_link3, tag_link4, tag_link5, komisi_bersih_idr, komisi_barang_idr, order_status_mentah)
       on conflict (account_id, order_id, nama_produk) do update set
         checkout_id = excluded.checkout_id,
         waktu_pesan = excluded.waktu_pesan,
         tanggal = excluded.tanggal,
         status_pesanan = excluded.status_pesanan,
         jumlah = excluded.jumlah,
         harga_idr = excluded.harga_idr,
         total_pembelian_idr = excluded.total_pembelian_idr,
         komisi_idr = excluded.komisi_idr,
         status_komisi = excluded.status_komisi,
         tag_link1 = excluded.tag_link1,
         tag_link2 = excluded.tag_link2,
         tag_link3 = excluded.tag_link3,
         tag_link4 = excluded.tag_link4,
         tag_link5 = excluded.tag_link5,
         komisi_bersih_idr = excluded.komisi_bersih_idr,
         komisi_barang_idr = excluded.komisi_barang_idr,
         order_status_mentah = excluded.order_status_mentah,
         ditarik_at = now()`,
      [
        accountId,
        slice.map((row) => row.orderId),
        slice.map((row) => row.checkoutId),
        slice.map((row) => (row.waktu ? row.waktu.toISOString() : null)),
        slice.map((row) => row.tanggal),
        slice.map((row) => row.statusPesanan),
        slice.map((row) => row.namaProduk),
        slice.map((row) => row.jumlah),
        slice.map((row) => row.harga),
        slice.map((row) => row.total),
        slice.map((row) => row.komisi),
        slice.map((row) => row.statusKomisi),
        slice.map((row) => row.tagLink[0] ?? null),
        slice.map((row) => row.tagLink[1] ?? null),
        slice.map((row) => row.tagLink[2] ?? null),
        slice.map((row) => row.tagLink[3] ?? null),
        slice.map((row) => row.tagLink[4] ?? null),
        slice.map((row) => row.komisiBersih),
        slice.map((row) => row.komisiBarang),
        slice.map((row) => row.orderStatusMentah),
      ],
    );
  }
}

async function saveRows(
  accountId: string,
  _dari: string,
  _sampai: string,
  rows: FlatRow[],
  _beat?: () => Promise<void> | void,
  _mode: "timpa" | "tambah" = "timpa",
): Promise<void> {
  if (!rows.length) return;
  const { tx } = await import("./db.server.ts");
  const batas = { kunciMs: 2_000, pernyataanMs: 15_000 };
  await tx(async (query) => {
    await query(`select set_config('lock_timeout', '2s', true)`);
    await query(`select set_config('statement_timeout', '15s', true)`);
    if (rows.length) {
      const { tulisBarisPesanan } = await import("./baris.server.ts");
      await tulisBarisPesanan((text, params) => query(text, params ?? []), accountId, rows);
    }
    await tulisKonversi((text, params) => query(text, params ?? []), accountId, rows);
  }, batas);
}

function aggregate(rows: FlatRow[]): Map<string, Metrics> {
  const map = new Map<string, Metrics>();
  const orders = new Map<string, Set<string>>();
  for (const row of rows) {
    const prev = map.get(row.tanggal) ?? { klik: 0, pesanan: 0, komisi: 0, produk: 0, pembelian: 0, pembeli: 0 };
    prev.produk += row.jumlah;
    prev.pembelian += row.total;
    prev.komisi += row.komisiBersih;
    map.set(row.tanggal, prev);
    const set = orders.get(row.tanggal) ?? new Set<string>();
    set.add(row.orderId);
    orders.set(row.tanggal, set);
  }
  for (const [day, set] of orders) {
    const metrics = map.get(day);
    if (metrics) metrics.pesanan = set.size;
  }
  return map;
}

export function summarizeConversions(rows: FlatRow[]): {
  baris: number;
  pesanan: number;
  komisi: number;
  produk: number;
  pembelian: number;
} {
  let pesanan = 0;
  let komisi = 0;
  let produk = 0;
  let pembelian = 0;
  for (const metrics of aggregate(rows).values()) {
    pesanan += metrics.pesanan;
    komisi += metrics.komisi;
    produk += metrics.produk;
    pembelian += metrics.pembelian;
  }
  return { baris: rows.length, pesanan, komisi, produk, pembelian };
}

export function rollupJobStatus(codes: Array<string | null>): "selesai" | "sebagian" | "gagal" {
  if (!codes.length) return "gagal";
  let hard = 0;
  let bad = 0;
  for (const code of codes) {
    if (!code) continue;
    bad += 1;
    if (code !== "SHOPEE_EMPTY_SUSPECT" && code !== "DASHBOARD_UNAVAILABLE" && code !== "CLICK_REPORT_UNAVAILABLE") hard += 1;
  }
  if (hard === codes.length) return "gagal";
  if (bad) return "sebagian";
  return "selesai";
}

async function markEmptySuspect(accountId: string): Promise<void> {
  const { q } = await import("./db.server.ts");
  await q(
    `update affiliate_accounts
     set token_status = 'valid', last_error_code = 'SHOPEE_EMPTY_SUSPECT', updated_at = now()
     where id = $1 and deleted_at is null`,
    [accountId],
  );
}

async function markPullOk(accountId: string): Promise<void> {
  const { q } = await import("./db.server.ts");
  await q(
    `update affiliate_accounts
     set last_pull_at = now(), token_status = 'valid', last_error_code = null, updated_at = now()
     where id = $1 and deleted_at is null`,
    [accountId],
  );
}

export type HariTarik = {
  tanggal: string;
  jumlahBaris: number;
  curiga: boolean;
  klik: number | null;
};

export type PullHooks = {
  saveRows?: (accountId: string, dari: string, sampai: string, rows: FlatRow[]) => Promise<void>;
  saveSummary?: (accountId: string, tanggal: string, metrics: Metrics, bagian?: "semua" | "klik" | "pesanan") => Promise<void>;
  markExpired?: (accountId: string) => Promise<void>;
  markEmpty?: (accountId: string) => Promise<void>;
  markOk?: (accountId: string) => Promise<void>;
  onTick?: () => Promise<void> | void;
  onPage?: (info: {
    halaman: number;
    baris: number;
    jedaMs: number;
    httpStatus: number;
    kode: string | null;
    path: string;
    tersimpan: boolean;
  }) => Promise<void> | void;
  deadline?: number;
  mulaiHalaman?: number;
  /** Maksimum halaman baru pada pemanggilan ini. Sisanya kembali dengan lanjut. */
  maxHalaman?: number;
  /** Batas waktu langkah (epoch ms). Lewat dari ini mengembalikan lanjut, bukan PULL_TIMEOUT. */
  batasLangkah?: number;
  pageSize?: number;
  laporan?: Array<"pesanan" | "klik">;
  timpa?: boolean;
  onCommit?: (info: { mode: "timpa" | "tambah"; baris: number }) => Promise<void> | void;
  /** Satu halaman (≤500 baris) disimpan pemanggil. Cursor ikut transaksi yang sama. */
  simpanHalaman?: (info: { rows: FlatRow[]; mode: "timpa" | "tambah"; halaman: number; total?: number | null }) => Promise<void> | void;
};

export const PULL_HENTI = "PULL_HENTI";

async function tick(hooks?: PullHooks) {
  if (!hooks?.onTick) return;
  try {
    await hooks.onTick();
  } catch (err) {
    if (err instanceof Error && err.message === PULL_HENTI) throw err;
  }
}

async function heartbeat(hooks?: PullHooks): Promise<boolean> {
  try {
    await tick(hooks);
    return true;
  } catch (err) {
    if (err instanceof Error && err.message === PULL_HENTI) return false;
    throw err;
  }
}

function outcomeHenti(jumlahBaris: number, halaman = 0, pageSize = SHOPEE_PAGE_SIZE): PullOutcome {
  return {
    ok: false,
    stopJob: false,
    jumlahBaris,
    errorCode: "PULL_TIMEOUT",
    detail: {
      endpoint: `GET ${REPORT_PATH}`,
      httpStatus: 0,
      shopeeCode: null,
      shopeeMsg: "",
    },
    peringatan: null,
    perHari: [],
    halaman,
    pageSize,
  };
}

function outcomeLanjut(jumlahBaris: number, halaman: number, pageSize: number, perHari: HariTarik[]): PullOutcome {
  return {
    ok: false,
    stopJob: false,
    lanjut: true,
    jumlahBaris,
    errorCode: null,
    detail: null,
    peringatan: null,
    perHari,
    halaman,
    pageSize,
  };
}

export async function pullShopeeRange(
  accountId: string,
  cookie: string,
  dari: string,
  sampai: string,
  fetchImpl?: typeof fetch,
  hooks?: PullHooks,
): Promise<PullOutcome> {
  const customRows = Boolean(hooks?.saveRows);
  const saveSummaryIo = hooks?.saveSummary ?? saveSummary;
  const markExpiredIo = hooks?.markExpired ?? markShopeeExpired;
  const markEmptyIo = hooks?.markEmpty ?? markEmptySuspect;
  const markOkIo = hooks?.markOk ?? markPullOk;
  const jeda = fetchImpl ? 0 : JEDA_HALAMAN_MS;
  const backoff = fetchImpl ? 0 : BACKOFF_429_MS;
  const mauPesanan = !hooks?.laporan || hooks.laporan.includes("pesanan");
  const mauKlik = !hooks?.laporan || hooks.laporan.includes("klik");
  const bagian: "semua" | "klik" | "pesanan" = mauPesanan && mauKlik ? "semua" : mauKlik ? "klik" : "pesanan";
  const days = eachDay(dari, sampai);
  const klikHari = new Map<string, number | null>();
  let peringatan: PullOutcome["peringatan"] = null;
  const lewat = () => hooks?.deadline != null && Date.now() > hooks.deadline;
  const langkahLewat = () => hooks?.batasLangkah != null && Date.now() > hooks.batasLangkah;
  let modeSimpan: "timpa" | "tambah" =
    hooks?.timpa === false || (hooks?.timpa == null && (hooks?.mulaiHalaman ?? 1) > 1) ? "tambah" : "timpa";
  let sudahUnik = 0;
  const pakaiKlik = (day: string, metrics: Metrics) => {
    if (!mauKlik) return;
    metrics.klik = klikHari.has(day) ? (klikHari.get(day) ?? null) : null;
  };
  const simpan = async (terkumpul: FlatRow[], halaman = 0, totalBaris: number | null = null): Promise<number> => {
    const unique = bulatkanPerHari(collapse(terkumpul));
    const baru = unique.slice(sudahUnik);
    sudahUnik = unique.length;
    const mode = modeSimpan;
    if (baru.length) {
      await hooks?.onCommit?.({ mode, baris: baru.length });
      if (hooks?.simpanHalaman) await hooks.simpanHalaman({ rows: baru, mode, halaman, total: totalBaris });
      else if (hooks?.saveRows) await hooks.saveRows(accountId, dari, sampai, baru);
      else await saveRows(accountId, dari, sampai, baru, undefined, mode);
      modeSimpan = "tambah";
    } else if (hooks?.simpanHalaman && halaman > 0) {
      await hooks.simpanHalaman({ rows: [], mode, halaman, total: totalBaris });
    }
    // Halaman yang disimpan pemanggil tidak boleh memindai affiliate_conversions di sini.
    if (!hooks?.simpanHalaman && !customRows && mauPesanan && baru.length) {
      await rekapDariDb(accountId, dari, sampai, klikHari, bagian);
    } else if (!hooks?.simpanHalaman && mauPesanan && baru.length) {
      const summed = aggregate(unique);
      for (const [day, metrics] of summed) {
        pakaiKlik(day, metrics);
        await saveSummaryIo(accountId, day, metrics, bagian);
      }
    }
    return unique.length;
  };
  const rinci = (terkumpul: FlatRow[]): HariTarik[] => {
    const hitung = new Map<string, number>();
    for (const row of terkumpul) hitung.set(row.tanggal, (hitung.get(row.tanggal) ?? 0) + 1);
    return days.map((day) => {
      const jumlahBaris = hitung.get(day) ?? 0;
      const klik = klikHari.has(day) ? (klikHari.get(day) ?? null) : null;
      return { tanggal: day, jumlahBaris, klik, curiga: mauPesanan && jumlahBaris === 0 && klik != null && klik >= KLIK_CURIGA };
    });
  };

  if (mauKlik && (hooks?.mulaiHalaman ?? 1) <= 1) {
    for (const day of days) {
      if (lewat()) return outcomeHenti(0);
      if (langkahLewat()) break;
      let tries = 0;
      let settled = false;
      while (!settled) {
        let result: ShopeeCallResult;
        try {
          result = await shopeeFetch({
            cookie,
            hostKey: "affiliate",
            metode: "GET",
            path: CLICK_PATH,
            query: clickReportQuery(day),
            timeoutMs: hooks?.batasLangkah != null ? Math.max(3_000, Math.min(12_000, hooks.batasLangkah - Date.now())) : 30_000,
            fetchImpl,
          });
        } catch (err) {
          if (err instanceof Error && err.message === PULL_HENTI) return outcomeHenti(0);
          klikHari.set(day, null);
          peringatan = {
            code: "CLICK_REPORT_UNAVAILABLE",
            detail: thrown(err, `GET ${CLICK_PATH}`).detail ?? {
              endpoint: `GET ${CLICK_PATH}`,
              httpStatus: 0,
              shopeeCode: null,
              shopeeMsg: "",
            },
          };
          settled = true;
          break;
        }
        const anti = result.limited || result.detail.shopeeCode === 90309999;
        if (anti) {
          tries += 1;
          try {
            await hooks?.onPage?.({
              halaman: tries,
              baris: 0,
              jedaMs: backoff,
              httpStatus: result.httpStatus,
              kode: "SHOPEE_RATE_LIMITED",
              path: CLICK_PATH,
              tersimpan: false,
            });
          } catch (err) {
            if (err instanceof Error && err.message === PULL_HENTI) return outcomeHenti(0);
          }
          if (tries > COBA_429 || lewat()) {
            klikHari.set(day, null);
            peringatan = { code: "CLICK_REPORT_UNAVAILABLE", detail: result.detail };
            settled = true;
            break;
          }
          if (!(await tunggu(backoff, lewat))) return outcomeHenti(0);
          continue;
        }
        if (!codeOk(result)) {
          klikHari.set(day, null);
          peringatan = { code: "CLICK_REPORT_UNAVAILABLE", detail: result.detail };
          settled = true;
          break;
        }
        const klik = clicksFromReport(result.body);
        if (klik == null) {
          klikHari.set(day, null);
          peringatan = {
            code: "CLICK_REPORT_UNAVAILABLE",
            detail: { endpoint: `GET ${CLICK_PATH}`, httpStatus: result.httpStatus, shopeeCode: result.detail.shopeeCode, shopeeMsg: result.detail.shopeeMsg },
          };
        } else klikHari.set(day, klik);
        settled = true;
      }
      if (day !== days[days.length - 1] && !(await tunggu(Math.min(jeda, JEDA_MAKS_MS), lewat))) return outcomeHenti(0);
    }
  }

  if (!mauPesanan) {
    for (const day of days) {
      await saveSummaryIo(accountId, day, {
        klik: klikHari.has(day) ? (klikHari.get(day) ?? null) : null,
        pesanan: 0,
        komisi: 0,
        produk: 0,
        pembelian: 0,
        pembeli: 0,
      }, "klik");
    }
    await markOkIo(accountId);
    return {
      ok: true,
      stopJob: false,
      jumlahBaris: 0,
      errorCode: peringatan ? "CLICK_REPORT_UNAVAILABLE" : null,
      detail: peringatan?.detail ?? null,
      peringatan,
      perHari: rinci([]),
      halaman: 0,
      pageSize: SHOPEE_PAGE_SIZE,
    };
  }

  const awal = Math.max(1, hooks?.mulaiHalaman ?? 1);
  let sizeIndex = Math.max(0, PAGE_SIZE_TURUN.indexOf((hooks?.pageSize ?? SHOPEE_PAGE_SIZE) as (typeof PAGE_SIZE_TURUN)[number]));
  let size: number = PAGE_SIZE_TURUN[sizeIndex] ?? SHOPEE_PAGE_SIZE;
  let page = awal;
  let total: number | null = null;
  let rateTries = 0;
  let lastGap = 0;
  const rows: FlatRow[] = [];
  const resume = awal > 1;
  let halamanLangkah = 0;

  while (page <= 200) {
    if (lewat()) return { ...outcomeHenti(await simpan(rows), Math.max(0, page - 1), size), perHari: rinci(rows) };
    let result: ShopeeCallResult;
    try {
      result = await shopeeFetch({
        cookie,
        hostKey: "affiliate",
        metode: "GET",
        path: REPORT_PATH,
        query: reportListQuery(page, dari, sampai, size),
        timeoutMs: hooks?.batasLangkah != null ? Math.max(3_000, Math.min(12_000, hooks.batasLangkah - Date.now())) : 30_000,
        fetchImpl,
      });
    } catch (err) {
      if (err instanceof Error && err.message === PULL_HENTI) {
        return { ...outcomeHenti(await simpan(rows), Math.max(0, page - 1), size), perHari: rinci(rows) };
      }
      const gagal = thrown(err, `GET ${REPORT_PATH}`);
      return { ...gagal, halaman: Math.max(0, page - 1), pageSize: size, perHari: rinci(rows) };
    }
    const anti = result.limited || result.detail.shopeeCode === 90309999;
    if (anti) {
      rateTries += 1;
      try {
        await hooks?.onPage?.({
          halaman: page,
          baris: rows.length,
          jedaMs: backoff,
          httpStatus: result.httpStatus,
          kode: "SHOPEE_RATE_LIMITED",
          path: REPORT_PATH,
          tersimpan: false,
        });
      } catch (err) {
        if (err instanceof Error && err.message === PULL_HENTI) {
          return { ...outcomeHenti(await simpan(rows), Math.max(0, page - 1), size), perHari: rinci(rows) };
        }
      }
      if (rateTries > COBA_429 || lewat()) {
        const jumlah = await simpan(rows);
        return {
          ok: false,
          stopJob: false,
          jumlahBaris: jumlah,
          errorCode: "SHOPEE_RATE_LIMITED",
          detail: result.detail,
          peringatan,
          perHari: rinci(rows),
          halaman: Math.max(0, page - 1),
          pageSize: size,
        };
      }
      if (!(await tunggu(backoff, lewat))) {
        return { ...outcomeHenti(await simpan(rows), Math.max(0, page - 1), size), perHari: rinci(rows) };
      }
      continue;
    }
    rateTries = 0;
    if (result.expired) {
      await markExpiredIo(accountId);
      return { ...fail(result), halaman: Math.max(0, page - 1), pageSize: size };
    }
    if (!codeOk(result)) {
      if (!resume && rows.length === 0 && sizeIndex < PAGE_SIZE_TURUN.length - 1) {
        sizeIndex += 1;
        size = PAGE_SIZE_TURUN[sizeIndex] ?? 50;
        page = 1;
        total = null;
        continue;
      }
      return { ...fail(result), halaman: Math.max(0, page - 1), pageSize: size, perHari: rinci(rows) };
    }
    const entries = listOf(result.body);
    if (!entries.length && rows.length === 0 && !resume && sizeIndex < PAGE_SIZE_TURUN.length - 1 && (totalCount(result.body) ?? 0) !== 0) {
      sizeIndex += 1;
      size = PAGE_SIZE_TURUN[sizeIndex] ?? 50;
      page = 1;
      total = null;
      continue;
    }
    if (!entries.length && rows.length === 0 && !resume && sizeIndex < PAGE_SIZE_TURUN.length - 1 && page === 1 && (totalCount(result.body) ?? 0) === 0 && size > 50) {
      sizeIndex += 1;
      size = PAGE_SIZE_TURUN[sizeIndex] ?? 50;
      page = 1;
      continue;
    }
    if (total == null) total = totalCount(result.body);
    rows.push(...rowsFromReport(result.body, dari));
    if (!(await heartbeat(hooks))) {
      const jumlah = await simpan(rows, page, total);
      return { ...outcomeHenti(jumlah, page, size), perHari: rinci(rows) };
    }
    const jumlah = await simpan(rows, page, total);
    try {
      await hooks?.onPage?.({
        halaman: page,
        baris: jumlah,
        jedaMs: lastGap,
        httpStatus: result.httpStatus,
        kode: null,
        path: REPORT_PATH,
        tersimpan: entries.length > 0,
      });
    } catch (err) {
      if (err instanceof Error && err.message === PULL_HENTI) {
        return { ...outcomeHenti(jumlah, page, size), perHari: rinci(rows) };
      }
    }
    halamanLangkah += 1;
    const covered = total != null && page * size >= total;
    const adaLagi = entries.length > 0 && entries.length >= size && !covered;
    if (!adaLagi) break;
    if (langkahLewat() || (hooks?.maxHalaman != null && halamanLangkah >= hooks.maxHalaman)) {
      return { ...outcomeLanjut(jumlah, page, size, rinci(rows)), peringatan };
    }
    page += 1;
    lastGap = Math.min(jeda, JEDA_MAKS_MS);
    if (!(await tunggu(lastGap, lewat))) {
      return { ...outcomeHenti(jumlah, page - 1, size), perHari: rinci(rows) };
    }
  }

  const jumlah = rows.length ? bulatkanPerHari(collapse(rows)).length : 0;
  const hari = rinci(bulatkanPerHari(collapse(rows)));
  if (lewat()) return { ...outcomeHenti(jumlah, page, size), perHari: hari };
  if (!jumlah) {
    const curiga = hari.some((day) => day.curiga);
    for (const day of days) {
      await saveSummaryIo(accountId, day, {
        klik: klikHari.has(day) ? (klikHari.get(day) ?? null) : null,
        pesanan: 0,
        komisi: 0,
        produk: 0,
        pembelian: 0,
        pembeli: 0,
      }, bagian);
    }
    if (curiga) {
      await markEmptyIo(accountId);
      return {
        ok: false,
        stopJob: false,
        jumlahBaris: 0,
        errorCode: "SHOPEE_EMPTY_SUSPECT",
        detail: { endpoint: `GET ${REPORT_PATH}`, httpStatus: 200, shopeeCode: 0, shopeeMsg: "" },
        peringatan,
        perHari: hari,
        halaman: page,
        pageSize: size,
      };
    }
    await markOkIo(accountId);
    return {
      ok: true,
      stopJob: false,
      jumlahBaris: 0,
      errorCode: null,
      detail: peringatan?.detail ?? null,
      peringatan,
      perHari: hari,
      halaman: page,
      pageSize: size,
    };
  }
  if (hari.some((day) => day.curiga)) {
    await markEmptyIo(accountId);
    return {
      ok: false,
      stopJob: false,
      jumlahBaris: jumlah,
      errorCode: "SHOPEE_EMPTY_SUSPECT",
      detail: { endpoint: `GET ${REPORT_PATH}`, httpStatus: 200, shopeeCode: 0, shopeeMsg: "" },
      peringatan,
      perHari: hari,
      halaman: page,
      pageSize: size,
    };
  }
  await markOkIo(accountId);
  return {
    ok: true,
    stopJob: false,
    jumlahBaris: jumlah,
    errorCode: null,
    detail: null,
    peringatan,
    perHari: hari,
    halaman: page,
    pageSize: size,
  };
}

function collapse(rows: FlatRow[]): FlatRow[] {
  const seen = new Set<string>();
  const out: FlatRow[] = [];
  for (const row of rows) {
    let name = row.namaProduk;
    let n = 2;
    while (seen.has(`${row.orderId}\0${name}`)) name = `${row.namaProduk} #${n++}`.slice(0, 500);
    seen.add(`${row.orderId}\0${name}`);
    out.push({ ...row, namaProduk: name });
  }
  return out;
}

function thrown(err: unknown, endpoint: string): PullOutcome {
  if (err instanceof AppError) {
    const stopJob = err.code === "SHOPEE_RATE_LIMITED" || err.code === "RATE_LIMITED";
    return {
      ok: false,
      stopJob,
      jumlahBaris: 0,
      errorCode: err.code === "SOURCE_TIMEOUT" ? "SOURCE_TIMEOUT" : err.code === "RATE_LIMITED" ? "SHOPEE_RATE_LIMITED" : err.code,
      detail: {
        endpoint,
        httpStatus: err.detail?.httpStatus ?? 0,
        shopeeCode: err.detail?.shopeeCode ?? null,
        shopeeMsg: err.detail?.shopeeMsg ?? "",
      },
      peringatan: null,
      perHari: [],
      halaman: 0,
      pageSize: SHOPEE_PAGE_SIZE,
    };
  }
  return {
    ok: false,
    stopJob: false,
    jumlahBaris: 0,
    errorCode: "SHOPEE_UNAVAILABLE",
    detail: { endpoint, httpStatus: 0, shopeeCode: null, shopeeMsg: "" },
    peringatan: null,
    perHari: [],
    halaman: 0,
    pageSize: SHOPEE_PAGE_SIZE,
  };
}

