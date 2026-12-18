import { bersihRaw } from "../affiliate/bersih.ts";

export const GALAKSION_PAGE = 5000;

const BARIS = ["rows", "items", "statistics", "stats", "list", "data", "result"];

export function putusanAuth(row: { jenis: string; cara_kunci: string }, status: number): "ulang" | "tolak" | "lain" {
  if (row.cara_kunci === "login" && (status === 401 || (row.jenis === "galaksion" && status === 403))) return "ulang";
  if (status === 401 || status === 403) return "tolak";
  return "lain";
}

export function kunciHeaderGalaksion(headers: Headers, token: string | null): void {
  headers.delete("authorization");
  headers.set("Accept", "application/json");
  headers.set("Content-Type", "application/json");
  if (token) headers.set("X-Auth-Token", token);
}

export function susunQueryGalaksion(day: string, zona: boolean): Record<string, string> {
  const tanggal = day.slice(0, 10);
  const query: Record<string, string> = {
    dateFrom: `${tanggal} 00:00:00`,
    dateTo: `${tanggal} 23:59:59`,
    "groupBy[0]": "campaign",
    "orderBy[field]": "impressions",
    "orderBy[direction]": "desc",
  };
  if (zona) query["groupBy[1]"] = "zone";
  return query;
}

function buka(data: unknown): unknown {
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

function objek(value: unknown): Record<string, unknown>[] | null {
  if (!Array.isArray(value)) return null;
  const rows: Record<string, unknown>[] = [];
  for (const item of value) {
    if (item && typeof item === "object" && !Array.isArray(item)) rows.push(item as Record<string, unknown>);
  }
  return rows;
}

function cariBaris(data: unknown, depth = 0): Record<string, unknown>[] {
  if (data == null || depth > 5) return [];
  const langsung = objek(data);
  if (langsung) return langsung;
  if (typeof data !== "object") return [];
  const rec = data as Record<string, unknown>;
  for (const key of BARIS) {
    if (!Object.prototype.hasOwnProperty.call(rec, key)) continue;
    const arr = objek(rec[key]);
    if (arr) return arr;
    const anak = rec[key];
    if (anak && typeof anak === "object" && !Array.isArray(anak)) {
      const nested = cariBaris(anak, depth + 1);
      if (nested.length > 0 || adaArrayBaris(anak as Record<string, unknown>)) return nested;
    }
  }
  return [];
}

function adaArrayBaris(rec: Record<string, unknown>): boolean {
  return BARIS.some((key) => Array.isArray(rec[key]));
}

export function halamanGalaksion(data: unknown, limit: number): { rows: Record<string, unknown>[]; lanjut: boolean } {
  const rows = cariBaris(buka(data));
  return { rows, lanjut: limit > 0 && rows.length === limit };
}

function idText(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(Math.trunc(value));
  if (typeof value === "string") {
    const text = value.trim();
    if (!text || text === "undefined" || text === "null") return "";
    return text;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const rec = value as Record<string, unknown>;
  const nested = rec.id ?? rec.campaignId ?? rec.campaign_id ?? rec.zoneId ?? rec.zone_id ?? rec.value;
  if (nested != null && nested !== value) return idText(nested);
  return "";
}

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
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const rec = value as Record<string, unknown>;
  for (const key of ["amount", "value", "money", "usd", "spent"]) {
    const inner = rec[key];
    if (typeof inner === "number" || typeof inner === "string") return asMoney(inner);
  }
  return null;
}

function biaya(rec: Record<string, unknown>): number {
  const money = asMoney(rec.money);
  if (money != null) return money;
  const spent = asMoney(rec.spent);
  if (spent != null) return spent;
  return num(rec.revenue ?? rec.cost);
}

export type BarisZonaGalaksion = {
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
  raw?: unknown;
};

export function petaZonaGalaksion(rows: Record<string, unknown>[], day: string): BarisZonaGalaksion[] {
  const tanggal = day.slice(0, 10);
  const out: BarisZonaGalaksion[] = [];
  for (const rec of rows) {
    const kampanyeId = idText(rec.campaignId ?? rec.campaignID ?? rec.campaign_id);
    const zonaId = idText(rec.zone ?? rec.zoneId ?? rec.zoneID ?? rec.zone_id);
    if (!kampanyeId || !zonaId) continue;
    const kodeRaw = rec.currency ?? rec.currencyCode;
    out.push({
      tanggal,
      kampanyeId,
      zonaId,
      negara: String(rec.geo ?? rec.country ?? rec.country_iso ?? ""),
      tayangan: num(rec.impressions ?? rec.impression),
      klik: num(rec.clicks ?? rec.click),
      konversi: num(rec.conversions ?? rec.conversion),
      spend: biaya(rec),
      kode: typeof kodeRaw === "string" && /^[A-Za-z]{3}$/.test(kodeRaw.trim()) ? kodeRaw.trim().toUpperCase() : "USD",
      cpm: rec.cpm == null ? null : num(rec.cpm),
      raw: bersihRaw(rec),
    });
  }
  return out;
}
