export const INTERVAL_CEK = [15, 30, 60, 120, 360, 720, 1440] as const;

export type Titik = "hijau" | "merah" | "abu";

export function menitValid(value: number): boolean {
  return (INTERVAL_CEK as readonly number[]).includes(value);
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** WIB tetap (UTC+7, tanpa DST). Sama di server dan peramban, tanpa Intl. */
export function pecahWib(value: Date | string | number | null | undefined): {
  dd: string;
  mm: string;
  yy: string;
  hh: string;
  mi: string;
  ss: string;
} | null {
  if (value == null || value === "") return null;
  const ms = value instanceof Date ? value.getTime() : typeof value === "number" ? value : Date.parse(value);
  if (!Number.isFinite(ms)) return null;
  const wib = new Date(ms + 7 * 60 * 60 * 1000);
  return {
    dd: pad2(wib.getUTCDate()),
    mm: pad2(wib.getUTCMonth() + 1),
    yy: String(wib.getUTCFullYear()),
    hh: pad2(wib.getUTCHours()),
    mi: pad2(wib.getUTCMinutes()),
    ss: pad2(wib.getUTCSeconds()),
  };
}

export function formatWib(value: Date): string {
  const p = pecahWib(value);
  if (!p) return "—";
  return `${p.dd}/${p.mm}/${p.yy} ${p.hh}.${p.mi}`;
}

export function formatWibPenuh(value: Date | string | number | null | undefined): string {
  const p = pecahWib(value);
  if (!p) return "—";
  return `${p.dd}/${p.mm}/${p.yy}, ${p.hh}.${p.mi}.${p.ss}`;
}

export function wibDayKey(value: Date): string {
  const p = pecahWib(value);
  if (!p) return "";
  return `${p.yy}-${p.mm}-${p.dd}`;
}

export function hariKunci(now: Date, count: number): string[] {
  const today = wibDayKey(now);
  const [year, month, day] = today.split("-").map(Number);
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(Date.UTC(year!, (month ?? 1) - 1, day ?? 1));
    date.setUTCDate(date.getUTCDate() - i);
    const yy = date.getUTCFullYear();
    const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(date.getUTCDate()).padStart(2, "0");
    keys.push(`${yy}-${mm}-${dd}`);
  }
  return keys;
}

function gangguanPenyedia(kode: string | null): boolean {
  return kode === "SOURCE_UNAVAILABLE" || /^SOURCE_HTTP_5\d\d$/.test(kode ?? "");
}

export function teksDurasi(input: {
  status: string;
  aktifSejak: Date | null;
  dicekPada: Date | null;
  kode: string | null;
  now?: Date;
}): { baris: string; aktifHari: number | null } {
  const now = input.now ?? new Date();
  if (input.status === "valid" && input.aktifSejak && !Number.isNaN(input.aktifSejak.getTime())) {
    const ms = Math.max(0, now.getTime() - input.aktifSejak.getTime());
    const hari = Math.floor(ms / 86_400_000);
    const sejak = formatWib(input.aktifSejak);
    if (hari >= 1) return { baris: `Aktif ${hari} hari (sejak ${sejak})`, aktifHari: hari };
    const jam = Math.floor(ms / 3_600_000);
    return { baris: `Aktif ${jam} jam (sejak ${sejak})`, aktifHari: 0 };
  }
  if ((input.status === "error" || input.status === "kedaluwarsa") && !gangguanPenyedia(input.kode)) {
    const waktu = input.dicekPada && !Number.isNaN(input.dicekPada.getTime()) ? formatWib(input.dicekPada) : "—";
    const kode = input.kode ? ` · ${input.kode}` : "";
    return { baris: `Mati sejak ${waktu}${kode}`, aktifHari: null };
  }
  return { baris: "", aktifHari: null };
}

export function ringkasCek(
  events: Array<{ at: Date; status: string }>,
  now = new Date(),
): { titik14: Titik[]; uptime30: number | null } {
  const keys = hariKunci(now, 14);
  const byDay = new Map<string, string[]>();
  const cutoff = now.getTime() - 30 * 86_400_000;
  let valid = 0;
  let total = 0;
  for (const event of events) {
    const time = event.at.getTime();
    if (Number.isNaN(time)) continue;
    if (time >= cutoff && time <= now.getTime() + 1_000) {
      total += 1;
      if (event.status === "valid") valid += 1;
    }
    const bag = byDay.get(wibDayKey(event.at)) ?? [];
    bag.push(event.status);
    byDay.set(wibDayKey(event.at), bag);
  }
  const titik14 = keys.map((key) => {
    const bag = byDay.get(key);
    if (!bag?.length) return "abu" as const;
    return bag.every((status) => status === "valid") ? ("hijau" as const) : ("merah" as const);
  });
  return { titik14, uptime30: total === 0 ? null : Math.round((100 * valid) / total) };
}

/** Agregat harian (satu baris per tanggal) menjadi titik 14 hari dan uptime 30 hari. */
export function ringkasHarian(
  days: Array<{ hari: string; total: number; valid: number }>,
  now = new Date(),
): { titik14: Titik[]; uptime30: number | null } {
  const keys = hariKunci(now, 14);
  const byDay = new Map<string, { total: number; valid: number }>();
  let total = 0;
  let valid = 0;
  for (const day of days) {
    if (!day.hari || day.total <= 0) continue;
    const prev = byDay.get(day.hari) ?? { total: 0, valid: 0 };
    prev.total += day.total;
    prev.valid += Math.max(0, day.valid);
    byDay.set(day.hari, prev);
    total += day.total;
    valid += Math.max(0, day.valid);
  }
  const titik14 = keys.map((key) => {
    const bag = byDay.get(key);
    if (!bag || bag.total <= 0) return "abu" as const;
    return bag.valid === bag.total ? ("hijau" as const) : ("merah" as const);
  });
  return { titik14, uptime30: total === 0 ? null : Math.round((100 * valid) / total) };
}

export function jatuhTempo(dicekPada: Date | null, intervalMenit: number, now = new Date()): boolean {
  if (!dicekPada || Number.isNaN(dicekPada.getTime())) return true;
  return dicekPada.getTime() + intervalMenit * 60_000 <= now.getTime();
}

export function pilihJatuhTempo<T extends { dicekPada: Date | null; intervalMenit: number | null }>(
  rows: T[],
  globalMenit: number,
  paksa: boolean,
  now = new Date(),
): T[] {
  if (paksa) return rows.slice();
  return rows.filter((row) => jatuhTempo(row.dicekPada, row.intervalMenit ?? globalMenit, now));
}
