import { cloneElement, Component, isValidElement, useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Activity, AlertCircle, ChevronDown, ChevronLeft, ChevronRight, Database, KeyRound, MoreVertical, Plus, Search, ShoppingBag, Wifi } from "lucide-react";
import { afiliasiRingkas, afiliasiTarik, akunCek, akunDelete, akunUpdate, barisLihat, bersihkanRetensi, cekIsiBerkas, dataRingkas, hapusDataTanggal, iklanBatal, iklanKampanye, iklanRingkas, iklanSaldo, iklanSinkron, iklanTarik, iklanTarikStatus, iklanUlang, jadwalTarikBaca, jadwalTarikSimpan, modalSinkronBaca, modalSinkronSimpan, tampilkanShopee, tarikBatal, tarikSemua, tarikSemuaStatus } from "@/lib/affiliate/fns";
import { formatWibPenuh, pecahWib } from "@/lib/status/durasi";

type Folder = { id: string; nama: string; urutan: number; jumlahKoneksi: number };
type Koneksi = {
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
  titik14?: Array<"hijau" | "merah" | "abu">;
  barisStatus?: string;
  intervalCekMenit?: number | null;
  urutan?: number;
};
type Template = {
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

function when(value: string | null) {
  return formatWibPenuh(value);
}

function AngkaChip({ nilai, aktif }: { nilai: number; aktif: boolean }) {
  return (
    <span className={`nums inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[11px] font-semibold leading-none ${aktif ? "bg-bg text-ink" : "bg-line text-ink"}`}>
      {nilai}
    </span>
  );
}

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

function parseIso(iso: string): { y: number; m: number; d: number } | null {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!cocok) return null;
  return { y: Number(cocok[1]), m: Number(cocok[2]), d: Number(cocok[3]) };
}

function isoDari(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function geserIso(iso: string, hari: number): string {
  const p = parseIso(iso);
  if (!p) return iso;
  const dt = new Date(Date.UTC(p.y, p.m - 1, p.d));
  dt.setUTCDate(dt.getUTCDate() + hari);
  return dt.toISOString().slice(0, 10);
}

function labelPendek(iso: string): string {
  const p = parseIso(iso);
  if (!p) return "Pilih";
  return `${p.d} ${BULAN_PENDEK[p.m - 1]}`;
}

function dalamBatas(iso: string, min?: string, max?: string): boolean {
  if (min && iso < min) return false;
  if (max && iso > max) return false;
  return true;
}

export function PilihTanggal({
  label,
  value,
  onChange,
  min,
  max,
  senyap = false,
  rapat = false,
  diAlur = false,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  min?: string;
  max?: string;
  senyap?: boolean;
  rapat?: boolean;
  diAlur?: boolean;
}) {
  const [buka, setBuka] = useState(false);
  const akar = useRef<HTMLDivElement>(null);
  const awal = parseIso(value);
  const [lihat, setLihat] = useState(() => (awal ? { y: awal.y, m: awal.m } : { y: 2026, m: 11 }));

  useEffect(() => {
    if (!buka) return;
    const p = parseIso(value);
    if (p) setLihat({ y: p.y, m: p.m });
    function tutup(event: PointerEvent) {
      if (!akar.current?.contains(event.target as Node)) setBuka(false);
    }
    function kunci(event: KeyboardEvent) {
      if (event.key === "Escape") setBuka(false);
    }
    document.addEventListener("pointerdown", tutup);
    document.addEventListener("keydown", kunci);
    return () => {
      document.removeEventListener("pointerdown", tutup);
      document.removeEventListener("keydown", kunci);
    };
  }, [buka, value]);

  function pilih(iso: string) {
    if (!dalamBatas(iso, min, max)) return;
    onChange(iso);
    setBuka(false);
  }

  function geser(hari: number) {
    if (!value) return;
    const next = geserIso(value, hari);
    if (dalamBatas(next, min, max)) onChange(next);
  }

  function geserBulan(delta: number) {
    setLihat((now) => {
      const dt = new Date(Date.UTC(now.y, now.m - 1 + delta, 1));
      return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1 };
    });
  }

  const awalMinggu = new Date(Date.UTC(lihat.y, lihat.m - 1, 1)).getUTCDay();
  const offset = (awalMinggu + 6) % 7;
  const jumlah = new Date(Date.UTC(lihat.y, lihat.m, 0)).getUTCDate();
  const sel: Array<number | null> = [...Array(offset).fill(null), ...Array.from({ length: jumlah }, (_, i) => i + 1)];

  return (
    <div ref={akar} className="relative min-w-0">
      {senyap ? null : <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>}
      <div className="flex h-8 items-center">
        {senyap ? <span className={`${rapat ? "w-12" : "w-11"} shrink-0 text-[12px] text-muted`}>{label}</span> : null}
        <button type="button" aria-label={`${label}, hari sebelumnya`} className={`grid shrink-0 place-items-center rounded-lg text-ink ${rapat ? "size-7" : "size-8"}`} onClick={() => geser(-1)}>
          <ChevronLeft size={16} aria-hidden />
        </button>
        <button type="button" aria-expanded={buka} aria-label={`${label} ${labelPendek(value)}, buka kalender`} className={`${rapat ? "w-[3.25rem] shrink-0" : "min-w-0 flex-1"} truncate px-0.5 text-center text-sm font-medium`} onClick={() => setBuka((nyala) => !nyala)}>
          {labelPendek(value)}
        </button>
        <button type="button" aria-label={`${label}, hari berikutnya`} className={`grid shrink-0 place-items-center rounded-lg text-ink ${rapat ? "size-7" : "size-8"}`} onClick={() => geser(1)}>
          <ChevronRight size={16} aria-hidden />
        </button>
      </div>
      {buka ? (
        <div className={`${diAlur ? "relative mt-1 w-full" : "absolute left-0 z-40 mt-1 w-64"} rounded-xl border border-line bg-surface p-2`}>
          <div className="flex items-center">
            <button type="button" aria-label="Bulan sebelumnya" className="grid size-8 place-items-center rounded-lg" onClick={() => geserBulan(-1)}>
              <ChevronLeft size={16} aria-hidden />
            </button>
            <p className="flex-1 text-center text-sm font-medium">{BULAN[lihat.m - 1]} {lihat.y}</p>
            <button type="button" aria-label="Bulan berikutnya" className="grid size-8 place-items-center rounded-lg" onClick={() => geserBulan(1)}>
              <ChevronRight size={16} aria-hidden />
            </button>
          </div>
          <div className="mt-1 grid grid-cols-7 text-center text-[11px] text-muted">
            {["Sn", "Sl", "Rb", "Km", "Jm", "Sb", "Mg"].map((hari) => <span key={hari} className="py-1">{hari}</span>)}
          </div>
          <div className="grid grid-cols-7">
            {sel.map((hari, index) => {
              if (!hari) return <span key={`kosong-${index}`} />;
              const iso = isoDari(lihat.y, lihat.m, hari);
              const aktif = iso === value;
              const mati = !dalamBatas(iso, min, max);
              return (
                <button key={iso} type="button" disabled={mati} className={`grid h-8 place-items-center rounded-lg text-sm ${aktif ? "bg-accent text-accent-ink" : ""} disabled:opacity-30`} onClick={() => pilih(iso)}>
                  {hari}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function teksPenuh(iso: string): string {
  const p = parseIso(iso);
  if (!p) return "—";
  return `${String(p.d).padStart(2, "0")}-${String(p.m).padStart(2, "0")}-${p.y}`;
}

const WARNA_AWAL = { pengiklan: "#7A4B2A", affiliate: "#2F6B4F", shopee: "#5E3920" };
const WARNA_KEY = "warna-grup-v1";

function bacaWarna(): typeof WARNA_AWAL {
  try {
    const raw = JSON.parse(localStorage.getItem(WARNA_KEY) || "") as Partial<typeof WARNA_AWAL>;
    return { ...WARNA_AWAL, ...raw };
  } catch {
    return WARNA_AWAL;
  }
}

function simpanWarna(next: typeof WARNA_AWAL) {
  try {
    localStorage.setItem(WARNA_KEY, JSON.stringify(next));
  } catch {
    /* mode privat */
  }
}

export function RentangTanggal({ dari, sampai, onChange }: { dari: string; sampai: string; onChange: (dari: string, sampai: string) => void }) {
  const [buka, setBuka] = useState(false);
  const [sempit, setSempit] = useState(false);
  const akar = useRef<HTMLDivElement>(null);
  const lembar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 959px)");
    const sync = () => setSempit(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (!buka) return;
    function tutup(event: PointerEvent) {
      const target = event.target as Node;
      if (akar.current?.contains(target) || lembar.current?.contains(target)) return;
      setBuka(false);
    }
    document.addEventListener("pointerdown", tutup);
    return () => document.removeEventListener("pointerdown", tutup);
  }, [buka]);
  useEffect(() => {
    if (!buka || !sempit) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [buka, sempit]);
  const bidang = (
    <>
      <PilihTanggal label="Dari" value={dari} max={sampai || undefined} diAlur={sempit} onChange={(next) => onChange(next, sampai && next > sampai ? next : sampai)} />
      <PilihTanggal label="Sampai" value={sampai} min={dari || undefined} diAlur={sempit} onChange={(next) => onChange(dari, next)} />
    </>
  );
  return (
    <div ref={akar} className="relative">
      <button type="button" className="flex h-8 w-full min-w-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-line bg-white px-2 text-[13px] font-semibold text-ink" onClick={() => setBuka((nyala) => !nyala)}>
        <span className="truncate">{teksPenuh(dari)}</span>
        <span className="shrink-0 font-normal text-muted">~</span>
        <span className="truncate">{teksPenuh(sampai)}</span>
      </button>
      {buka && sempit && typeof document !== "undefined" ? createPortal(
        <div className="fixed inset-0 z-[80] flex items-end bg-[#21170f]/45">
          <div ref={lembar} className="max-h-[85dvh] w-full overflow-y-auto rounded-t-2xl border border-line bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-line" />
            {bidang}
          </div>
        </div>,
        document.body,
      ) : null}
      {buka && !sempit ? (
        <div className="absolute left-0 z-40 mt-2 w-64 rounded-xl border border-line bg-surface p-2">
          {bidang}
        </div>
      ) : null}
    </div>
  );
}

const NAMA_AWAL = { pengiklan: "Tarik pengiklan", affiliate: "Tarik affiliate", shopee: "Tarik Shopee" };
const NAMA_KEY = "nama-grup-v1";

function bacaNama(): typeof NAMA_AWAL {
  try {
    const raw = JSON.parse(localStorage.getItem(NAMA_KEY) || "") as Partial<typeof NAMA_AWAL>;
    return {
      pengiklan: typeof raw.pengiklan === "string" && raw.pengiklan.trim() ? raw.pengiklan.trim().slice(0, 40) : NAMA_AWAL.pengiklan,
      affiliate: typeof raw.affiliate === "string" && raw.affiliate.trim() ? raw.affiliate.trim().slice(0, 40) : NAMA_AWAL.affiliate,
      shopee: typeof raw.shopee === "string" && raw.shopee.trim() ? raw.shopee.trim().slice(0, 40) : NAMA_AWAL.shopee,
    };
  } catch {
    return NAMA_AWAL;
  }
}

function simpanNamaGrup(next: typeof NAMA_AWAL) {
  try {
    localStorage.setItem(NAMA_KEY, JSON.stringify(next));
  } catch {
    /* mode privat */
  }
}

function MenuGrup({ nama, warna, onNama, onWarna }: { nama: string; warna: string; onNama: (nama: string) => void; onWarna: (warna: string) => void }) {
  const [buka, setBuka] = useState(false);
  const [draft, setDraft] = useState(nama);
  const akar = useRef<HTMLDivElement>(null);
  useEffect(() => { setDraft(nama); }, [nama]);
  useEffect(() => {
    if (!buka) return;
    function tutup(event: PointerEvent) {
      if (!akar.current?.contains(event.target as Node)) setBuka(false);
    }
    document.addEventListener("pointerdown", tutup);
    return () => document.removeEventListener("pointerdown", tutup);
  }, [buka]);
  return (
    <div ref={akar} className="relative">
      <button type="button" aria-label="Menu grup" aria-expanded={buka} className="grid size-7 place-items-center rounded-lg text-ink" onClick={() => setBuka((nyala) => !nyala)}>
        <MoreVertical size={14} aria-hidden />
      </button>
      {buka ? (
        <div className="absolute right-0 z-40 mt-1 w-56 rounded-xl border border-line bg-surface p-2 shadow-sm">
          <label className="block text-[12px] text-muted">
            Nama
            <input value={draft} maxLength={40} onChange={(event) => setDraft(event.target.value)} className="field field-padat mt-1 w-full" />
          </label>
          <button type="button" className="padat mt-2 w-full border border-line bg-white" onClick={() => { const next = draft.trim(); if (next) onNama(next); setBuka(false); }}>Simpan nama</button>
          <label className="mt-2 flex items-center justify-between text-sm">
            Warna
            <input type="color" aria-label="Warna grup" value={warna} onChange={(event) => onWarna(event.target.value)} className="size-7 cursor-pointer rounded-full border border-line bg-transparent p-0" />
          </label>
        </div>
      ) : null}
    </div>
  );
}

async function simpanBerkas(url: string, nama: string) {
  const tujuan = new URL(url, window.location.origin);
  const response = await fetch(`${tujuan.pathname}${tujuan.search}`, { credentials: "same-origin" });
  if (!response.ok) throw new Error("Unduhan gagal");
  const blob = await response.blob();
  const file = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = file;
  link.download = nama;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(file), 60_000);
}

function uang(value: number | null, kode?: string | null) {
  if (value == null || Number.isNaN(Number(value))) return { text: "—", neg: false };
  const n = Number(value);
  const neg = n < 0;
  const body = angkaId(Math.abs(n), 2);
  const unit = !kode || kode === "IDR" ? "Rp " : `${kode} `;
  return { text: `${neg ? "−" : ""}${unit}${body}`, neg };
}

function gangguanPenyedia(kode: string | null | undefined): boolean {
  return kode === "SOURCE_UNAVAILABLE" || /^SOURCE_HTTP_5\d\d$/.test(kode ?? "");
}

function badge(status: string, kode?: string | null) {
  if (gangguanPenyedia(kode)) return { text: "Gangguan", className: "bg-warn-bg text-warn" };
  if (kode === "SOURCE_AUTH_FAILED") return { text: "Kunci ditolak", className: "bg-bad-bg text-bad" };
  if (kode === "SITUS_TIDAK_TERBUKA") return { text: "Tidak terbukti", className: "bg-wait-bg text-wait" };
  if (status === "valid") return { text: "Aktif", className: "bg-ok-bg text-ok" };
  if (status === "kedaluwarsa" || status === "invalid") return { text: "Perlu kunci baru", className: "bg-bad-bg text-bad" };
  if (status === "error") return { text: "Error", className: "bg-bad-bg text-bad" };
  return { text: "Belum dicek", className: "bg-wait-bg text-wait" };
}

const INTERVAL_LABEL: Array<[number, string]> = [
  [15, "15 menit"],
  [30, "30 menit"],
  [60, "1 jam"],
  [120, "2 jam"],
  [360, "6 jam"],
  [720, "12 jam"],
  [1440, "24 jam"],
];

export type AkunKartu = {
  id: string;
  label: string;
  tokenHint?: string | null;
  tokenStatus: string;
  tokenCheckedAt?: string | null;
  lastPullAt?: string | null;
  lastErrorCode?: string | null;
  barisStatus?: string;
  titik14?: Array<"hijau" | "merah" | "abu">;
  uptime30?: number | null;
  intervalCekMenit?: number | null;
  folderId?: string | null;
  situs?: string | null;
  urutan?: number;
  tarikStatus?: string | null;
  tarikHalaman?: number | null;
  tarikPesanan?: number | null;
  tarikPada?: string | null;
};

type Saring = "semua" | "valid" | "perlu" | "galat" | "belum";
type Urut = "nama" | "cek" | "status";

function kemarinWib(): string {
  const p = pecahWib(new Date());
  if (!p) return "";
  const date = new Date(Date.UTC(Number(p.yy), Number(p.mm) - 1, Number(p.dd)));
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

function gagalPanggil(result: { ok: boolean; error?: { message?: string } }): string | null {
  if (result.ok) return null;
  return result.error?.message || "Gagal";
}

function golongan(status: string, kode?: string | null): Saring {
  if (gangguanPenyedia(kode)) return "semua";
  if (status === "valid") return "valid";
  if (status === "kedaluwarsa" || status === "invalid") return "perlu";
  if (status === "error") return "galat";
  return "belum";
}

function gabungHasilIklan<T extends { status: string; errorCode?: string; kampanye?: unknown[] }>(sekarang: T[], baru: T[], ulang: string, status: string, kunci: (row: T) => string): T[] {
  const simpanKampanye = (item: T): T => {
    const lama = sekarang.find((row) => kunci(row) === kunci(item));
    if (lama?.kampanye?.length && !item.kampanye?.length) return { ...item, kampanye: lama.kampanye };
    return item;
  };
  if (!ulang) return baru.map(simpanKampanye);
  const peta = new Map(sekarang.map((row) => [kunci(row), row]));
  for (const item of baru) peta.set(kunci(item), simpanKampanye(item));
  if ((status === "antri" || status === "jalan") && !baru.some((item) => kunci(item) === ulang)) {
    const lama = peta.get(ulang);
    if (lama) peta.set(ulang, { ...lama, status: "jalan", errorCode: undefined });
  }
  return [...peta.values()];
}

function labelProgres(status: string): string {
  if (status === "antri") return "Antre";
  if (status === "jalan") return "Menarik";
  if (status === "sukses" || status === "selesai") return "Sukses";
  if (status === "gagal") return "Gagal";
  if (status === "dilewati") return "Dilewati";
  if (status === "sebagian") return "Sebagian";
  return status;
}

function durasiTeks(ms: number): string {
  const detik = Math.max(0, Math.floor(ms / 1000));
  const menit = Math.floor(detik / 60);
  const jam = Math.floor(menit / 60);
  if (jam > 0) return `${jam} jam ${menit % 60} mnt`;
  if (menit > 0) return `${menit} mnt ${detik % 60} dtk`;
  return `${detik} dtk`;
}

function angkaId(value: number, pecahan = 0): string {
  const neg = value < 0;
  const abs = Math.abs(value);
  const fixed = pecahan > 0 ? abs.toFixed(pecahan) : String(Math.round(abs));
  const [whole, frac = ""] = fixed.split(".");
  const body = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const trimmed = frac.replace(/0+$/, "");
  const text = trimmed ? `${body},${trimmed}` : body;
  return neg ? `-${text}` : text;
}

const PILIH_AKUN = "sidiq.tarik.akun";
const PILIH_LAPORAN = "sidiq.tarik.laporan";
const CHIP_AKUN = "sidiq.akun.chip";

function bacaPilihan(key: string, fallback: string[]): string[] {
  if (typeof localStorage === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed.map((item) => String(item)) : fallback;
  } catch {
    return fallback;
  }
}

function bacaChip(): AkunKartu[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(CHIP_AKUN);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const row = item as { id?: unknown; label?: unknown; tokenStatus?: unknown };
      if (typeof row.id !== "string" || typeof row.label !== "string") return [];
      return [{ id: row.id, label: row.label, tokenStatus: typeof row.tokenStatus === "string" ? row.tokenStatus : "belum_dicek" }];
    });
  } catch {
    return [];
  }
}

const SUMBER_IKLAN = [
  { id: "clickadu", label: "Clickadu" },
  { id: "propellerads", label: "Propeller" },
  { id: "adsterra", label: "Adsterra" },
  { id: "hilltopads", label: "Hilltop" },
  { id: "galaksion", label: "Galaksion" },
] as const;

export function TarikIklanBar({ onSiap, onBaca, onTampilkan, tanggal, nama = NAMA_AWAL.pengiklan, onNama, warna = WARNA_AWAL.pengiklan, onWarna }: { onSiap?: (jalan: () => Promise<void>) => void; onBaca?: (baca: () => string[]) => void; onTampilkan?: (dari: string, sampai: string) => void; tanggal?: { dari: string; sampai: string }; nama?: string; onNama?: (nama: string) => void; warna?: string; onWarna?: (warna: string) => void } = {}) {
  const [sumber, setSumber] = useState<string[]>(SUMBER_IKLAN.map((item) => item.id));
  const [bukaSumber, setBukaSumber] = useState(false);
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [total, setTotal] = useState(0);
  const [hasil, setHasil] = useState<Array<{ koneksi: string; status: string; jumlahBaris: number; tayangan?: number; biaya?: number; errorCode?: string }>>([]);
  const [kartu, setKartu] = useState<Array<{ nama: string; status: string; tayangan?: number; biaya?: number; errorCode?: string; kampanye?: Array<{ id: string; nama: string; tayangan: number; biaya: number }> }>>([]);
  const [saringKampanye, setSaringKampanye] = useState<Record<string, string>>({});
  const [unduhSibuk, setUnduhSibuk] = useState("");
  const [lama, setLama] = useState(0);
  const [waktuAkhir, setWaktuAkhir] = useState<number | null>(null);
  const sampel = useRef({ ms: 0, pada: 0 });
  const ulangNama = useRef("");
  const mintaKampanye = useRef(new Set<string>());

  useEffect(() => {
    if (!tanggal?.dari) return;
    setDari(tanggal.dari);
    setSampai(tanggal.sampai);
  }, [tanggal?.dari, tanggal?.sampai]);

  useEffect(() => {
    if (!jobId || (status && status !== "antri" && status !== "jalan")) return;
    const timer = setInterval(() => {
      void iklanTarikStatus({ data: jobId }).then((result) => {
        if (!result.ok) {
          setError(result.error.message);
          return;
        }
        setStatus(result.status);
        setHasil((now) => gabungHasilIklan(now, result.hasil ?? [], ulangNama.current, result.status, (row) => row.koneksi));
        if (Array.isArray(result.akun)) setKartu((now) => gabungHasilIklan(now, result.akun ?? [], ulangNama.current, result.status, (row) => row.nama));
        if (result.status !== "antri" && result.status !== "jalan") ulangNama.current = "";
        if (!ulangNama.current) setTotal(result.total ?? 0);
        if (typeof result.waktuMs === "number") {
          sampel.current = { ms: result.waktuMs, pada: Date.now() };
          setLama(result.waktuMs);
          if (result.status !== "antri" && result.status !== "jalan") setWaktuAkhir(result.waktuMs);
        }
      });
    }, 3000);
    return () => clearInterval(timer);
  }, [jobId, status]);

  useEffect(() => {
    if (status !== "antri" && status !== "jalan") return;
    const tick = () => {
      if (!sampel.current.pada) return;
      setLama(sampel.current.ms + Math.max(0, Date.now() - sampel.current.pada));
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [status, jobId]);

  useEffect(() => {
    if (!dari || !sampai) return;
    const kosong = kartu.filter((row) => {
      const daftar = row.kampanye ?? [];
      const belumNama = !daftar.length || daftar.every((item) => !item.nama || item.nama === item.id);
      return row.status !== "jalan" && row.status !== "antri" && belumNama && !mintaKampanye.current.has(row.nama);
    });
    if (!kosong.length) return;
    for (const row of kosong) mintaKampanye.current.add(row.nama);
    void iklanKampanye({ data: { nama: kosong.map((row) => row.nama), dari, sampai } }).then((result) => {
      if (!result.ok) return;
      setKartu((now) => now.map((row) => {
        const tambahan = result.akun.find((item) => item.nama === row.nama);
        if (!tambahan?.kampanye.length) return row;
        return { ...row, kampanye: tambahan.kampanye };
      }));
    });
  }, [kartu, dari, sampai]);

  async function mulai() {
    if (busy || !sumber.length || !dari || !sampai || dari > sampai) return null;
    setBusy(true);
    setError("");
    ulangNama.current = "";
    sampel.current = { ms: 0, pada: Date.now() };
    setLama(0);
    setWaktuAkhir(null);
    setHasil([]);
    setKartu([]);
    setTotal(0);
    setStatus("antri");
    const result = await iklanTarik({ data: { sumber: sumber.length === SUMBER_IKLAN.length ? "semua" : sumber, dari, sampai } });
    setBusy(false);
    if (!result.ok) {
      setError(result.error.message);
      return null;
    }
    setJobId(result.jobId);
    setStatus("antri");
    setHasil([]);
    setTotal(0);
    return result.jobId;
  }

  const sedang = status === "antri" || status === "jalan";
  const daftarKartu = kartu.length
    ? kartu
    : hasil.map((row) => ({ nama: row.koneksi, status: row.status, tayangan: row.tayangan, biaya: row.biaya, errorCode: row.errorCode, kampanye: [] as Array<{ id: string; nama: string; tayangan: number; biaya: number }> }));
  const selesaiBaris = daftarKartu.filter((row) => row.status !== "jalan" && row.status !== "antri").length;
  const persen = daftarKartu.length ? Math.min(100, Math.round((selesaiBaris / daftarKartu.length) * 100)) : sedang ? 0 : 100;
  const kerjaRef = useRef<() => Promise<void>>(async () => {});
  const jobRef = useRef(jobId);
  jobRef.current = jobId;
  kerjaRef.current = async () => {
    const tunggu = async (id: string) => {
      for (let i = 0; i < 80; i += 1) {
        const view = await iklanTarikStatus({ data: id });
        if (!view.ok) return;
        setStatus(view.status);
        setHasil((now) => gabungHasilIklan(now, view.hasil ?? [], ulangNama.current, view.status, (row) => row.koneksi));
        if (Array.isArray(view.akun)) setKartu((now) => gabungHasilIklan(now, view.akun ?? [], ulangNama.current, view.status, (row) => row.nama));
        if (view.status !== "antri" && view.status !== "jalan") ulangNama.current = "";
        if (!ulangNama.current) setTotal(view.total ?? 0);
        if (view.status !== "antri" && view.status !== "jalan") return;
        await new Promise((resolve) => setTimeout(resolve, 2500));
      }
    };
    if (status === "antri" || status === "jalan") {
      if (jobRef.current) await tunggu(jobRef.current);
      return;
    }
    if (!sumber.length || !dari || !sampai || dari > sampai) return;
    const id = await mulai();
    if (id) await tunggu(id);
  };
  useEffect(() => {
    onSiap?.(() => kerjaRef.current());
  }, [onSiap]);
  const bacaIklan = useRef<() => string[]>(() => sumber);
  bacaIklan.current = () => sumber;
  useEffect(() => { onBaca?.(() => bacaIklan.current()); }, [onBaca]);

  async function unduhExcelIklan(akun?: string) {
    if (!dari || !sampai || dari > sampai || unduhSibuk) return;
    setUnduhSibuk(akun || "semua");
    setError("");
    try {
      const result = await api("/api/ekspor", {
        method: "POST",
        body: JSON.stringify({ jenis: "iklan", format: "xlsx", dari, sampai, koneksi: sumber.join(","), akun: akun || undefined }),
      });
      const body = result.body as { url?: string; error?: { message?: string } } | null;
      if (!result.ok || !body?.url) {
        setError(body?.error?.message ?? "Unduhan gagal");
        return;
      }
      const aman = (akun ?? "semua").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").slice(0, 40);
      await simpanBerkas(body.url, `pengiklan-${aman}.xlsx`);
    } catch {
      setError("Unduhan gagal");
    } finally {
      setUnduhSibuk("");
    }
  }

  async function batalIklan() {
    if (!jobId) return;
    const result = await iklanBatal({ data: jobId });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setStatus("gagal");
  }

  async function ulangSatu(nama: string) {
    if (sedang || busy || !dari || !sampai || dari > sampai) return;
    ulangNama.current = nama;
    setHasil((now) => now.map((row) => row.koneksi === nama ? { ...row, status: "jalan", errorCode: undefined } : row));
    setKartu((now) => now.map((row) => row.nama === nama ? { ...row, status: "jalan", errorCode: undefined } : row));
    setStatus("antri");
    setError("");
    const result = await iklanUlang({ data: { nama, dari, sampai } });
    if (!result.ok) {
      ulangNama.current = "";
      setStatus("");
      setError(result.error.message);
      return;
    }
    setJobId(result.jobId);
    setStatus("jalan");
  }

  return (
    <section className="row-card min-w-0 border-2 p-3" style={{ borderColor: warna, background: `${warna}14` }}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="min-w-0 truncate text-base font-semibold">{nama}</h3>
        <MenuGrup nama={nama} warna={warna} onNama={(next) => onNama?.(next)} onWarna={(next) => onWarna?.(next)} />
      </div>
      <button type="button" aria-expanded={bukaSumber} className="padat mt-2 w-full justify-between border border-line bg-surface" onClick={() => setBukaSumber((nyala) => !nyala)}>
        <span>Pengiklan</span>
        <span className="text-muted">{sumber.length} dipilih</span>
      </button>
      {bukaSumber ? (
        <div className="mt-1 overflow-hidden rounded-xl border border-line">
          {SUMBER_IKLAN.map((item) => (
            <label key={item.id} className="flex items-center gap-2 border-t border-line px-3 py-2 text-sm first:border-t-0">
              <input
                type="checkbox"
                checked={sumber.includes(item.id)}
                onChange={() => setSumber((now) => now.includes(item.id) ? now.filter((id) => id !== item.id) : [...now, item.id])}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      ) : null}
      <div className="mt-2 flex items-center gap-1.5">
        <div className="min-w-0 flex-1">
          <RentangTanggal dari={dari} sampai={sampai} onChange={(nextDari, nextSampai) => { setDari(nextDari); setSampai(nextSampai); }} />
        </div>
        <button type="button" className="padat shrink-0 border border-line bg-white px-2" disabled={!dari || !sampai || dari > sampai} onClick={() => onTampilkan?.(dari, sampai)}>Tampil</button>
        <button type="button" disabled={busy || sedang || sumber.length === 0 || !dari || !sampai || dari > sampai} className="padat shrink-0 bg-accent px-2 text-accent-ink disabled:opacity-60" onClick={() => void mulai()}>Tarik</button>
      </div>
      {sedang ? (
        <div className="mt-2">
          <div className="flex items-center justify-between text-[13px] text-muted">
            <span>Menarik · {durasiTeks(lama)}</span>
            <span className="nums font-semibold text-ink">{persen}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-accent" style={{ width: `${persen}%` }} />
          </div>
        </div>
      ) : waktuAkhir != null ? <p className="mt-2 text-[13px] text-muted">Waktu {durasiTeks(waktuAkhir)}</p> : null}
      <div className="mt-2 flex flex-nowrap gap-1.5">
        <button type="button" className="padat border border-line bg-white disabled:opacity-60" disabled={Boolean(unduhSibuk) || !dari || !sampai || dari > sampai} onClick={() => void unduhExcelIklan()}>{unduhSibuk === "semua" ? "…" : "Excel"}</button>
        {sedang ? <button type="button" className="padat border border-bad text-bad" onClick={() => void batalIklan()}>Batal</button> : null}
      </div>
      {daftarKartu.length > 0 ? (
        <div className="mt-2 grid gap-2">
          <ul className="grid gap-2">
            {daftarKartu.map((row) => {
              const pilihan = saringKampanye[row.nama] ?? "";
              const kampanye = (row.kampanye ?? []).filter((item) => (item.tayangan ?? 0) > 0);
              const angka = pilihan ? (kampanye.find((item) => item.id === pilihan) ?? row) : row;
              const persenAkun = row.status === "jalan" || row.status === "antri" ? 0 : 100;
              return (
                <li key={row.nama} className="min-w-0 rounded-xl border border-line bg-surface px-3 py-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate font-semibold">{row.nama}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      {kampanye.length ? (
                        <select
                          value={pilihan}
                          aria-label={`Kampanye ${row.nama}`}
                          onChange={(event) => setSaringKampanye((now) => ({ ...now, [row.nama]: event.target.value }))}
                          className="field field-padat max-w-[9rem] min-w-0"
                        >
                          <option value="">Semua</option>
                          {kampanye.map((item) => (
                            <option key={item.id} value={item.id}>{item.nama && item.nama !== item.id ? `${item.nama} · ${item.id}` : item.id}</option>
                          ))}
                        </select>
                      ) : null}
                      <span className="nums font-semibold text-ink">{persenAkun}%</span>
                    </span>
                  </div>
                  <span className="text-muted">
                    {labelProgres(row.status)}
                    {` · ${angkaId(angka.tayangan ?? 0)} view · Modal ${uang(angka.biaya ?? 0, "USD").text}`}
                  </span>
                  {row.status === "jalan" || row.status === "antri" ? (
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-line">
                      <div className="h-full bg-accent" style={{ width: `${persenAkun}%` }} />
                    </div>
                  ) : null}
                  {row.errorCode ? <span className="block text-bad">{row.errorCode === "JOB_TIMEOUT" ? "Waktu habis" : row.errorCode}</span> : null}
                  <div className="mt-2 flex gap-1.5">
                    <button type="button" className="padat border border-line bg-white disabled:opacity-60" disabled={Boolean(unduhSibuk) || row.status === "jalan" || row.status === "antri" || !dari || !sampai} onClick={() => void unduhExcelIklan(row.nama)}>{unduhSibuk === row.nama ? "…" : "Excel"}</button>
                    {row.status === "gagal" || row.errorCode ? (
                      <button type="button" className="padat border border-line bg-white disabled:opacity-60" disabled={sedang || busy} onClick={() => void ulangSatu(row.nama)}>Ulang</button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
    </section>
  );
}

const HOST_AFILIASI = new Set(["ecotrackings.passio.eco", "cps.ecomobi.com", "affiliate.passio.eco"]);

function koneksiAfiliasi(item: { jenis?: string; host?: string; caraKunci?: string; namaParam?: string }) {
  return item.jenis === "kustom" && HOST_AFILIASI.has((item.host ?? "").toLowerCase()) && item.caraKunci === "query" && item.namaParam === "api_token";
}

export function TarikAfiliasiBar({ onSiap, onBaca, onTampilkan, tanggal, nama = NAMA_AWAL.affiliate, onNama, warna = WARNA_AWAL.affiliate, onWarna }: { onSiap?: (jalan: () => Promise<void>) => void; onBaca?: (baca: () => string[]) => void; onTampilkan?: (dari: string, sampai: string) => void; tanggal?: { dari: string; sampai: string }; nama?: string; onNama?: (nama: string) => void; warna?: string; onWarna?: (warna: string) => void } = {}) {
  const [daftar, setDaftar] = useState<Array<{ id: string; nama: string }>>([]);
  const [pilih, setPilih] = useState<string[]>([]);
  const [buka, setBuka] = useState(false);
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [total, setTotal] = useState(0);
  const [hasil, setHasil] = useState<Array<{ koneksi: string; status: string; jumlahBaris: number; errorCode?: string }>>([]);

  useEffect(() => {
    const hari = kemarinWib();
    setDari((now) => now || hari);
    setSampai((now) => now || hari);
    void api("/api/koneksi").then((result) => {
      if (!result.ok) return;
      const items = ((result.body.items ?? []) as Array<{ id: string; nama: string; jenis?: string; host?: string; caraKunci?: string; namaParam?: string }>).filter(koneksiAfiliasi);
      setDaftar(items.map((item) => ({ id: item.id, nama: item.nama })));
      setPilih(items.map((item) => item.id));
    });
  }, []);

  useEffect(() => {
    if (!tanggal?.dari) return;
    setDari(tanggal.dari);
    setSampai(tanggal.sampai);
  }, [tanggal?.dari, tanggal?.sampai]);

  useEffect(() => {
    if (!jobId || (status && status !== "antri" && status !== "jalan")) return;
    const timer = setInterval(() => {
      void iklanTarikStatus({ data: jobId }).then((result) => {
        if (!result.ok) {
          setError(result.error.message);
          return;
        }
        setStatus(result.status);
        setHasil(result.hasil ?? []);
        setTotal(result.total ?? 0);
      });
    }, 3000);
    return () => clearInterval(timer);
  }, [jobId, status]);

  async function mulai() {
    if (busy || !pilih.length || !dari || !sampai || dari > sampai) return null;
    setBusy(true);
    setError("");
    setHasil([]);
    setTotal(0);
    setStatus("antri");
    const result = await afiliasiTarik({ data: { koneksi: pilih, dari, sampai } });
    setBusy(false);
    if (!result.ok) {
      setError(result.error.message);
      return null;
    }
    setJobId(result.jobId);
    setStatus("antri");
    setHasil([]);
    setTotal(0);
    return result.jobId;
  }

  const sedang = status === "antri" || status === "jalan";
  const persen = total > 0 ? Math.min(100, Math.round((hasil.length / total) * 100)) : sedang ? 0 : 100;
  const kerjaRef = useRef<() => Promise<void>>(async () => {});
  const jobRef = useRef(jobId);
  jobRef.current = jobId;
  kerjaRef.current = async () => {
    const tunggu = async (id: string) => {
      for (let i = 0; i < 80; i += 1) {
        const view = await iklanTarikStatus({ data: id });
        if (!view.ok) return;
        setStatus(view.status);
        setHasil(view.hasil ?? []);
        setTotal(view.total ?? 0);
        if (view.status !== "antri" && view.status !== "jalan") return;
        await new Promise((resolve) => setTimeout(resolve, 2500));
      }
    };
    if (status === "antri" || status === "jalan") {
      if (jobRef.current) await tunggu(jobRef.current);
      return;
    }
    if (!pilih.length || !dari || !sampai || dari > sampai) return;
    const id = await mulai();
    if (id) await tunggu(id);
  };
  useEffect(() => {
    onSiap?.(() => kerjaRef.current());
  }, [onSiap]);
  const bacaAfil = useRef<() => string[]>(() => pilih);
  bacaAfil.current = () => pilih;
  useEffect(() => { onBaca?.(() => bacaAfil.current()); }, [onBaca]);

  return (
    <section className="row-card min-w-0 border-2 p-3" style={{ borderColor: warna, background: `${warna}14` }}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="min-w-0 truncate text-base font-semibold">{nama}</h3>
        <MenuGrup nama={nama} warna={warna} onNama={(next) => onNama?.(next)} onWarna={(next) => onWarna?.(next)} />
      </div>
      <button type="button" aria-expanded={buka} className="padat mt-2 w-full justify-between border border-line bg-surface" onClick={() => setBuka((nyala) => !nyala)}>
        <span>Affiliate</span>
        <span className="text-muted">{pilih.length} dipilih</span>
      </button>
      {buka ? (
        <div className="mt-1 overflow-hidden rounded-xl border border-line">
          {daftar.length === 0 ? <p className="px-3 py-2 text-sm text-muted">Belum ada koneksi affiliate pihak ketiga.</p> : null}
          {daftar.map((item) => (
            <label key={item.id} className="flex items-center gap-2 border-t border-line px-3 py-2 text-sm first:border-t-0">
              <input type="checkbox" checked={pilih.includes(item.id)} onChange={() => setPilih((now) => now.includes(item.id) ? now.filter((id) => id !== item.id) : [...now, item.id])} />
              <span className="min-w-0 truncate">{item.nama}</span>
            </label>
          ))}
        </div>
      ) : null}
      <div className="mt-2 flex items-center gap-1.5">
        <div className="min-w-0 flex-1">
          <RentangTanggal dari={dari} sampai={sampai} onChange={(nextDari, nextSampai) => { setDari(nextDari); setSampai(nextSampai); }} />
        </div>
        <button type="button" className="padat shrink-0 border border-line bg-white px-2" disabled={!dari || !sampai || dari > sampai} onClick={() => onTampilkan?.(dari, sampai)}>Tampil</button>
        <button type="button" disabled={busy || sedang || pilih.length === 0 || !dari || !sampai || dari > sampai} className="padat shrink-0 bg-accent px-2 text-accent-ink disabled:opacity-60" onClick={() => void mulai()}>
          {busy || sedang ? "…" : "Tarik"}
        </button>
      </div>
      {sedang ? (
        <div className="mt-2">
          <div className="flex items-center justify-between text-[13px] text-muted">
            <span>Menarik</span>
            <span className="nums font-semibold text-ink">{persen}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-accent" style={{ width: `${persen}%` }} />
          </div>
        </div>
      ) : null}
      {hasil.length > 0 ? (
        <div className="mt-2 grid gap-2">
          <ul className="grid gap-2">
            {hasil.map((row) => (
              <li key={row.koneksi} className="min-w-0 rounded-xl border border-line bg-surface px-3 py-2 text-sm">
                <span className="font-semibold">{row.koneksi}</span>
                <span className="text-muted">{" · "}{labelProgres(row.status)}{row.jumlahBaris ? ` · ${angkaId(row.jumlahBaris)} hari` : ""}</span>
                {row.errorCode ? <span className="block text-bad">{row.errorCode}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
    </section>
  );
}

export function TarikSemuaBar({ accounts, akunSiap = false, akunGagal = false, onLabel, onSiap, onBaca, onTampilkan, tanggal, nama = NAMA_AWAL.shopee, onNama, warna = WARNA_AWAL.shopee, onWarna }: { accounts: AkunKartu[]; akunSiap?: boolean; akunGagal?: boolean; onLabel?: (id: string, label: string) => Promise<string>; onSiap?: (jalan: () => Promise<void>) => void; onBaca?: (baca: () => { akun: string[]; laporan: Array<"pesanan" | "klik"> }) => void; onTampilkan?: (dari: string, sampai: string) => void; tanggal?: { dari: string; sampai: string }; nama?: string; onNama?: (nama: string) => void; warna?: string; onWarna?: (warna: string) => void }) {
  const hidupSumber = accounts.filter((item) => item.tokenStatus !== "dihapus");
  const [cache, setCache] = useState<AkunKartu[]>([]);
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [pilih, setPilih] = useState<string[]>([]);
  const [laporan, setLaporan] = useState<Array<"pesanan" | "klik">>(["pesanan", "klik"]);
  const [siap, setSiap] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ringkas, setRingkas] = useState<{
    jobId: string | null;
    jobIds?: string[];
    dari?: string;
    sampai?: string;
    status: string;
    waktuMs?: number | null;
    laporan?: Array<"pesanan" | "klik">;
    akun: Array<{ id: string; label: string; status: string; jumlahBaris: number; komisiBersihIdr?: number; klik?: number | null; halaman?: number; persen?: number | null; pesan: string | null }>;
  } | null>(null);
  const [baru, setBaru] = useState(false);
  const urutanTarik = useRef(0);
  const [unduhSibuk, setUnduhSibuk] = useState("");
  const [unduhPesan, setUnduhPesan] = useState("");
  const [cekSibuk, setCekSibuk] = useState("");
  const [cekDetik, setCekDetik] = useState<number | null>(null);
  const cekMulai = useRef(0);
  const [cekJumlah, setCekJumlah] = useState<Array<{ id: string; label: string; pesanan: number; klik: number; komisi: number; tag: Array<{ nama: string; pesanan: number; klik: number; komisi: number }> }>>([]);
  const [saringTag, setSaringTag] = useState<Record<string, string>>({});
  const [menuAksi, setMenuAksi] = useState("");
  const sembunyi = useRef<Set<string>>(new Set());
  const [bukaAkun, setBukaAkun] = useState(false);
  const [teks, setTeks] = useState<Record<string, string>>({});
  const hidup = hidupSumber.length || (akunSiap && !akunGagal) ? hidupSumber : cache.filter((item) => item.tokenStatus !== "dihapus");

  useEffect(() => {
    setCache((now) => (now.length ? now : bacaChip()));
    const hari = kemarinWib();
    setDari((now) => now || hari);
    setSampai((now) => now || hari);
  }, []);

  useEffect(() => {
    if (!cekSibuk) return;
    cekMulai.current = Date.now();
    setCekDetik(0);
    const timer = setInterval(() => setCekDetik(Math.round((Date.now() - cekMulai.current) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [cekSibuk]);

  useEffect(() => {
    if (!tanggal?.dari) return;
    setDari(tanggal.dari);
    setSampai(tanggal.sampai);
  }, [tanggal?.dari, tanggal?.sampai]);

  useEffect(() => {
    if (!hidupSumber.length) return;
    const slim = hidupSumber.map((item) => ({ id: item.id, label: item.label, tokenStatus: item.tokenStatus }));
    setCache(slim);
    try {
      localStorage.setItem(CHIP_AKUN, JSON.stringify(slim));
    } catch {
      /* mode privat */
    }
  }, [hidupSumber.map((item) => `${item.id}:${item.label}`).join("|")]);

  useEffect(() => {
    const ids = bacaPilihan(PILIH_AKUN, hidup.map((item) => item.id));
    const ada = new Set(hidup.map((item) => item.id));
    const simpan = ids.filter((id) => ada.has(id));
    setPilih(simpan.length ? simpan : hidup.map((item) => item.id));
    const lap = bacaPilihan(PILIH_LAPORAN, ["pesanan", "klik"]).filter((item): item is "pesanan" | "klik" => item === "pesanan" || item === "klik");
    setLaporan(lap.length ? lap : ["pesanan", "klik"]);
    setSiap(true);
  }, [hidup.map((item) => item.id).join("|")]);

  useEffect(() => {
    if (!siap) return;
    localStorage.setItem(PILIH_AKUN, JSON.stringify(pilih));
  }, [pilih, siap]);

  useEffect(() => {
    if (!siap) return;
    localStorage.setItem(PILIH_LAPORAN, JSON.stringify(laporan));
  }, [laporan, siap]);

  useEffect(() => {
    const ids = ringkas?.jobIds?.length ? ringkas.jobIds : ringkas?.jobId ? [ringkas.jobId] : [];
    const status = ringkas?.status;
    if (!ids.length || (status && status !== "antri" && status !== "jalan")) return;
    let mati = false;
    const tarik = () => {
      void tarikSemuaStatus({ data: { jobIds: ids } }).then((result) => {
        if (mati || !result.ok) {
          if (!mati && !result.ok) setError(result.error.message);
          return;
        }
        setRingkas({ ...result, akun: result.akun.filter((row) => !sembunyi.current.has(row.id)) });
      });
    };
    const timer = setInterval(tarik, 4000);
    const bangun = () => {
      if (document.visibilityState === "visible") tarik();
    };
    document.addEventListener("visibilitychange", bangun);
    window.addEventListener("focus", bangun);
    return () => {
      mati = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", bangun);
      window.removeEventListener("focus", bangun);
    };
  }, [ringkas?.jobId, ringkas?.jobIds?.join("|"), ringkas?.status]);

  function pilihLaporan(jenis: "pesanan" | "klik") {
    setLaporan((now) => {
      const ada = now.includes(jenis);
      if (ada && now.length === 1) return now;
      return ada ? now.filter((item) => item !== jenis) : [...now, jenis];
    });
  }

  function reset() {
    const hari = kemarinWib();
    setDari(hari);
    setSampai(hari);
    setPilih(hidup.map((item) => item.id));
    setLaporan(["pesanan", "klik"]);
    setBukaAkun(false);
    setError("");
  }

  async function simpanNama(item: AkunKartu) {
    const nama = (teks[item.id] ?? item.label).trim();
    if (!nama || nama === item.label || !onLabel) return;
    const pesan = await onLabel(item.id, nama);
    if (pesan) setError(pesan);
  }

  async function mulai() {
    if (busy || !pilih.length || !laporan.length) return null;
    if (!dari || !sampai || dari > sampai) {
      setError("Dari harus sebelum atau sama dengan Sampai.");
      return null;
    }
    setBusy(true);
    setError("");
    setUnduhPesan("");
    setCekJumlah([]);
    setSaringTag({});
    sembunyi.current.clear();
    setBaru(true);
    const urutan = ++urutanTarik.current;
    setRingkas({
      jobId: null,
      dari,
      sampai,
      status: "jalan",
      waktuMs: 0,
      laporan,
      akun: hidupSumber.filter((item) => pilih.includes(item.id)).map((item) => ({
        id: item.id,
        label: item.label,
        status: "antri",
        jumlahBaris: 0,
        komisiBersihIdr: 0,
        klik: null,
        persen: 0,
        pesan: null,
      })),
    });
    try {
      const result = await tarikSemua({ data: { akun: pilih, dari, sampai, laporan } });
      if (urutan !== urutanTarik.current) return null;
      if (!result.ok) {
        setError(result.error.message);
        setRingkas(null);
        return null;
      }
      setRingkas(result);
      return result;
    } catch (err) {
      const pesan = err instanceof Error ? err.message : "";
      setError(pesan && pesan.length < 120 ? pesan : "Tarikan gagal dimulai. Coba lagi.");
      setRingkas(null);
      return null;
    } finally {
      if (urutan === urutanTarik.current) {
        setBusy(false);
        setBaru(false);
      }
    }
  }

  async function batalTarikan(akunId?: string) {
    const ids = ringkas?.jobIds?.length ? ringkas.jobIds : ringkas?.jobId ? [ringkas.jobId] : [];
    const akunIds = akunId ? [akunId] : (ringkas?.akun.map((row) => row.id).filter(Boolean) ?? []);
    const sasaran = akunIds.length ? akunIds : pilih;
    if (!ids.length && !sasaran.length) return;
    if (!akunId) urutanTarik.current += 1;
    for (const id of sasaran) sembunyi.current.add(id);
    setCekJumlah((now) => now.filter((row) => !sasaran.includes(row.id)));
    setRingkas((now) => {
      if (!now || !akunId) return null;
      const akun = now.akun.filter((row) => row.id !== akunId);
      return akun.length ? { ...now, akun } : null;
    });
    if (!akunId) {
      setBaru(false);
      setBusy(false);
      setError("");
    }
    const result = await tarikBatal({ data: { jobId: ids[0], jobIds: ids, akunIds: sasaran } });
    if (!result.ok) setError(result.error.message);
  }

  async function tampilAkun(akunId?: string) {
    const dariT = ringkas?.dari || dari;
    const sampaiT = ringkas?.sampai || sampai;
    const akun = akunId ? [akunId] : (ringkas?.akun.map((row) => row.id).filter(Boolean) ?? pilih);
    if (!dariT || !sampaiT || !akun.length) return;
    setError("");
    const result = await tampilkanShopee({ data: { akun, dari: dariT, sampai: sampaiT } });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    onTampilkan?.(dariT, sampaiT);
  }

  async function cekAngka(akunId?: string) {
    if (!ringkas?.dari || !ringkas.sampai || cekSibuk) return;
    setCekSibuk(akunId ?? "semua");
    setUnduhPesan("");
    const mulai = Date.now();
    const akun = akunId ? [akunId] : ringkas.akun.map((row) => row.id).filter(Boolean);
    try {
      const result = await Promise.race([
        cekIsiBerkas({ data: { dari: ringkas.dari, sampai: ringkas.sampai, akun } }),
        new Promise<{ ok: false; error: { message: string } }>((resolve) => {
          setTimeout(() => resolve({ ok: false, error: { message: "Hitung terlalu lama. Coba satu akun dulu." } }), 45_000);
        }),
      ]);
      if (!result.ok) {
        setUnduhPesan(result.error.message);
        return;
      }
      setCekJumlah((now) => [
        ...now.filter((row) => !akun.includes(row.id)),
        ...result.akun,
      ]);
    } catch {
      setUnduhPesan("Hitung gagal. Coba lagi.");
    } finally {
      setCekSibuk("");
      setCekDetik(Math.max(0, Math.round((Date.now() - mulai) / 1000)));
    }
  }

  async function unduhExcel(jenis: "pesanan" | "klik", akunId?: string, label?: string) {
    if (!ringkas?.dari || !ringkas.sampai || unduhSibuk) return;
    setUnduhSibuk(akunId ? `${jenis}:${akunId}` : jenis);
    setUnduhPesan("");
    try {
      const akun = akunId ?? ringkas.akun.map((row) => row.id).filter(Boolean).join(",");
      const result = await api("/api/ekspor", {
        method: "POST",
        body: JSON.stringify({ jenis, format: "xlsx", dari: ringkas.dari, sampai: ringkas.sampai, akun: akun || undefined }),
      });
      const body = result.body as { url?: string; error?: { message?: string } } | null;
      if (!result.ok || !body?.url) {
        setUnduhPesan(body?.error?.message ?? "Unduhan gagal");
        return;
      }
      const aman = (label ?? "semua").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").slice(0, 40);
      await simpanBerkas(body.url, `shopee-${aman}-${jenis}.xlsx`);
    } catch {
      setUnduhPesan("Unduhan gagal");
    } finally {
      setUnduhSibuk("");
    }
  }

  const sedangTarik = baru || ringkas?.status === "jalan" || ringkas?.status === "antri";
  const [lama, setLama] = useState(ringkas?.waktuMs ?? 0);
  const sampelWaktu = useRef({ ms: 0, pada: 0 });
  useEffect(() => {
    const ms = ringkas?.waktuMs ?? 0;
    sampelWaktu.current = { ms, pada: Date.now() };
    if (!sedangTarik) {
      setLama(ms);
      return;
    }
    const tick = () => {
      const { ms: dasar, pada } = sampelWaktu.current;
      setLama(dasar + Math.max(0, Date.now() - pada));
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [sedangTarik, ringkas?.jobId, ringkas?.waktuMs]);
  const kerjaRef = useRef<() => Promise<void>>(async () => {});
  kerjaRef.current = async () => {
    let view = sedangTarik ? ringkas : await mulai();
    if (!view) return;
    const ids = view.jobIds?.length ? view.jobIds : view.jobId ? [view.jobId] : [];
    if (!ids.length) return;
    for (let i = 0; i < 80; i += 1) {
      const result = await tarikSemuaStatus({ data: { jobIds: ids } });
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      view = result;
      setRingkas(result);
      if (result.status !== "antri" && result.status !== "jalan") return;
      await new Promise((resolve) => setTimeout(resolve, 2500));
    }
  };
  useEffect(() => {
    onSiap?.(() => kerjaRef.current());
  }, [onSiap]);
  const bacaShopee = useRef<() => { akun: string[]; laporan: Array<"pesanan" | "klik"> }>(() => ({ akun: pilih, laporan }));
  bacaShopee.current = () => ({ akun: pilih, laporan });
  useEffect(() => { onBaca?.(() => bacaShopee.current()); }, [onBaca]);
  const persenTarik = ringkas?.akun.length
    ? Math.round(ringkas.akun.reduce((sum, row) => sum + (row.persen ?? (row.status === "antri" || row.status === "jalan" ? 0 : 100)), 0) / ringkas.akun.length)
    : 0;
  const persenTampil = sedangTarik ? Math.min(persenTarik, 90) : persenTarik;
  const jenisUnduh = ringkas?.laporan?.length ? ringkas.laporan : laporan;

  return (
    <section className="row-card mb-3 min-w-0 border-2 p-3" style={{ borderColor: warna, background: `${warna}14` }}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="min-w-0 truncate text-base font-semibold">{nama}</h3>
        <div className="flex items-center gap-1">
          <MenuGrup nama={nama} warna={warna} onNama={(next) => onNama?.(next)} onWarna={(next) => onWarna?.(next)} />
          <button type="button" className="text-sm font-semibold text-muted" onClick={reset}>Reset</button>
        </div>
      </div>
      <button type="button" aria-expanded={bukaAkun} className="padat mt-2 w-full justify-between border border-line bg-surface" onClick={() => setBukaAkun((nyala) => !nyala)}>
        <span>Akun</span>
        <span className="text-muted">{pilih.length} dipilih</span>
      </button>
      {bukaAkun ? (
        <div className="mt-1 overflow-hidden rounded-xl border border-line">
          {hidup.map((item) => (
            <div key={item.id} className="flex items-center gap-2 border-t border-line px-3 py-1.5 text-sm first:border-t-0">
              <input type="checkbox" aria-label={item.label} checked={pilih.includes(item.id)} onChange={() => setPilih((now) => now.includes(item.id) ? now.filter((id) => id !== item.id) : [...now, item.id])} />
              <input
                value={teks[item.id] ?? item.label}
                onChange={(event) => setTeks((now) => ({ ...now, [item.id]: event.target.value }))}
                onBlur={() => void simpanNama(item)}
                onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
                maxLength={40}
                aria-label={`Nama ${item.label}`}
                className="min-w-0 flex-1 bg-transparent py-1 outline-none"
              />
            </div>
          ))}
        </div>
      ) : null}
      <div className="mt-2 flex gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={laporan.includes("pesanan")} onChange={() => pilihLaporan("pesanan")} />
          Pesanan
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={laporan.includes("klik")} onChange={() => pilihLaporan("klik")} />
          Klik
        </label>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <div className="min-w-0 flex-1">
          <RentangTanggal dari={dari} sampai={sampai} onChange={(nextDari, nextSampai) => { setDari(nextDari); setSampai(nextSampai); }} />
        </div>
        <button type="button" className="padat shrink-0 border border-line bg-white px-2" disabled={!dari || !sampai || dari > sampai || pilih.length === 0} onClick={() => void (async () => {
          setError("");
          const result = await tampilkanShopee({ data: { akun: pilih, dari, sampai } });
          if (!result.ok) {
            setError(result.error.message);
            return;
          }
          onTampilkan?.(dari, sampai);
        })()}>Tampil</button>
        <button type="button" disabled={busy || pilih.length === 0 || !dari || !sampai || dari > sampai} className="padat shrink-0 bg-accent px-2 text-accent-ink disabled:opacity-60" onClick={() => void mulai()}>
          {busy || sedangTarik ? "…" : "Tarik"}
        </button>
      </div>
      {dari && sampai && dari > sampai ? <p className="mt-2 text-sm text-bad">Dari harus sebelum atau sama dengan Sampai.</p> : null}
      {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
      {sedangTarik ? (
        <div className="mt-2">
          <div className="flex items-center justify-between text-[13px] text-muted">
            <span>Menarik · {durasiTeks(lama)}</span>
            <span className="nums font-semibold text-ink">{persenTampil}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={persenTampil} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-accent" style={{ width: `${persenTampil}%` }} />
          </div>
        </div>
      ) : null}
      {ringkas?.akun.length ? (
        <ul className="mt-2 grid gap-2">
          {!sedangTarik ? (
            <li className="flex justify-end">
              <button type="button" aria-label="Tutup hasil tarikan" className="px-1 text-lg leading-none text-muted" onClick={() => { setRingkas(null); setUnduhPesan(""); setCekJumlah([]); setSaringTag({}); }}>×</button>
            </li>
          ) : null}
          {ringkas.akun.map((row) => {
            const jenis = ringkas.laporan?.length ? ringkas.laporan : laporan;
            const potong = jenis.includes("pesanan");
            const mauKlik = jenis.includes("klik");
            const jalan = row.status === "jalan" || row.status === "antri";
            const hitung = cekJumlah.find((item) => item.id === row.id);
            const pilihTag = saringTag[row.id] ?? "";
            const tagAkun = hitung?.tag ?? [];
            const angka = !hitung ? undefined : pilihTag ? (hitung.tag.find((item) => item.nama === pilihTag) ?? { pesanan: 0, klik: 0, komisi: 0 }) : hitung;
            const bagian: string[] = [];
            if (jalan && row.halaman) bagian.push(`${row.halaman} halaman`);
            if (angka) {
              bagian.push(`${angkaId(angka.pesanan)} pesanan`);
              bagian.push(uang(angka.komisi).text);
              bagian.push(`${angkaId(angka.klik)} klik`);
            }
            const persenAkun = row.persen ?? (jalan ? 0 : 100);
            const judul = sedangTarik ? (mauKlik && !potong ? "Mengunduh klik" : potong && !mauKlik ? "Mengunduh pesanan" : "Mengunduh file") : labelProgres(row.status);
            return (
              <li key={row.id} className="min-w-0 rounded-xl border border-line bg-surface px-3 py-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate font-semibold">{row.label}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {jalan ? <button type="button" className="font-semibold text-bad" onClick={() => void batalTarikan(row.id)}>Batal</button> : null}
                    {tagAkun.length ? (
                      <select
                        value={pilihTag}
                        aria-label={`Tag link ${row.label}`}
                        onChange={(event) => setSaringTag((now) => ({ ...now, [row.id]: event.target.value }))}
                        className="field field-padat max-w-[9rem] min-w-0"
                      >
                        <option value="">Semua</option>
                        {tagAkun.map((tag) => (
                          <option key={tag.nama || "kosong"} value={tag.nama}>{tag.nama || "Tanpa tag"}</option>
                        ))}
                      </select>
                    ) : null}
                    <span className="nums font-semibold text-ink">{persenAkun}%</span>
                  </span>
                </div>
                <span className="text-muted">
                  {judul}
                  {bagian.length ? ` · ${bagian.join(" · ")}` : ""}
                </span>
                {jalan ? (
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-line">
                    <div className="h-full bg-accent" style={{ width: `${persenAkun}%` }} />
                  </div>
                ) : null}
                {row.pesan ? <span className="block text-bad">{row.pesan}</span> : null}
                {!jalan ? (
                  <div className="mt-2 flex flex-nowrap gap-1.5">
                    <MenuDua label="Excel" sibuk={unduhSibuk.endsWith(`:${row.id}`)} terbuka={menuAksi === `excel:${row.id}`} onBuka={() => { setMenuAksi((now) => now === `excel:${row.id}` ? "" : `excel:${row.id}`); }} onPilih={(jenis) => { setMenuAksi(""); void unduhExcel(jenis, row.id, row.label); }} />
                    <button type="button" className="padat border border-line bg-white disabled:opacity-60" disabled={Boolean(cekSibuk)} onClick={() => void cekAngka(row.id)}>Cek</button>
                    <button type="button" className="padat border border-line bg-white disabled:opacity-60" disabled={sedangTarik} onClick={() => void tampilAkun(row.id)}>Tampil</button>
                    <button type="button" className="padat border border-bad text-bad" onClick={() => void batalTarikan(row.id)}>Batal</button>
                  </div>
                ) : null}
              </li>
            );
          })}
          {ringkas.waktuMs != null && !sedangTarik ? <li className="text-[13px] text-muted">Waktu {Math.round(ringkas.waktuMs / 1000)} dtk</li> : null}
          {cekSibuk ? <li className="text-[13px] text-muted">Menghitung · {cekDetik ?? 0} dtk</li> : cekDetik != null ? <li className="text-[13px] text-muted">Hitung {cekDetik} dtk</li> : null}
        </ul>
      ) : null}
      {ringkas?.akun.length && ringkas.akun.length > 1 ? (
        <div className="mt-2">
          <p className="text-[13px] font-semibold text-muted">Semua akun</p>
          <div className="mt-1 flex flex-nowrap gap-1.5">
            <MenuDua label="Excel" sibuk={unduhSibuk === "pesanan" || unduhSibuk === "klik"} terbuka={menuAksi === "excel:"} onBuka={() => { if (sedangTarik) return; setMenuAksi((now) => now === "excel:" ? "" : "excel:"); }} onPilih={(jenis) => { setMenuAksi(""); void unduhExcel(jenis); }} />
            <button type="button" className="padat border border-line bg-surface disabled:opacity-60" disabled={Boolean(cekSibuk) || sedangTarik} onClick={() => void cekAngka()}>Cek</button>
            <button type="button" className="padat border border-line bg-surface disabled:opacity-60" disabled={sedangTarik} onClick={() => void tampilAkun()}>Tampil</button>
            <button type="button" className="padat border border-bad text-bad" onClick={() => void batalTarikan()}>Batal</button>
          </div>
        </div>
      ) : null}
      {unduhPesan ? <p className="mt-2 text-sm text-bad">{unduhPesan}</p> : null}
      {sedangTarik ? <p className="mt-2 text-[13px] text-muted">Yang ditarik hanya file Excel dari Shopee. Jumlah pesanan dan klik tidak dihitung dulu. Tombol Excel muncul setelah file selesai.</p> : null}
    </section>
  );
}

export function StatusDurasi({
  baris,
  titik,
  uptime,
}: {
  baris?: string;
  titik?: Array<"hijau" | "merah" | "abu">;
  uptime?: number | null;
}) {
  const dots = titik?.length === 14 ? titik : Array.from({ length: 14 }, () => "abu" as const);
  return (
    <div className="mt-2">
      {baris ? <p className="text-[13px]">{baris}</p> : null}
      <div className="mt-1 flex flex-wrap gap-1" aria-label="Riwayat 14 hari">
        {dots.map((warna, index) => (
          <span
            key={index}
            title={warna === "hijau" ? "Semua cek valid" : warna === "merah" ? "Ada error" : "Tidak dicek"}
            className={`h-2.5 w-2.5 rounded-full ${warna === "hijau" ? "bg-ok" : warna === "merah" ? "bg-bad" : "bg-line"}`}
          />
        ))}
      </div>
      <p className="mt-1 text-[13px] text-muted">Uptime 30 hari: {uptime == null ? "—" : `${uptime}%`}</p>
    </div>
  );
}

export function IntervalPilih({ value, onChange }: { value: number | null | undefined; onChange: (menit: number | null) => void }) {
  return (
    <label className="mt-2 block text-[13px] text-muted">
      Cek tiap
      <select
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value === "" ? null : Number(event.target.value))}
        className="field mt-1"
      >
        <option value="">Ikut global</option>
        {INTERVAL_LABEL.map(([menit, label]) => (
          <option key={menit} value={menit}>{label}</option>
        ))}
      </select>
    </label>
  );
}

function withTimeout(ms: number): AbortSignal {
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") return AbortSignal.timeout(ms);
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

async function api(path: string, init?: RequestInit, timeoutMs?: number) {
  const method = (init?.method ?? "GET").toUpperCase();
  const headers = new Headers(init?.headers);
  headers.set("cache-control", "no-cache");
  headers.set("pragma", "no-cache");
  if (method !== "GET" && method !== "HEAD" && !headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch(path, {
    ...init,
    method,
    cache: "no-store",
    headers,
    signal: timeoutMs ? withTimeout(timeoutMs) : init?.signal,
  });
  const body = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, body };
}

type ListOverlay = {
  upsert?: (Partial<Koneksi> & { id: string }) | null;
  removeId?: string;
  removeFolderId?: string;
};

function mergeKoneksi(items: Koneksi[], patch: Partial<Koneksi> & { id: string }): Koneksi[] {
  const idx = items.findIndex((row) => row.id === patch.id);
  if (idx === -1) {
    if (!patch.nama || !patch.host) return items;
    return [...items, patch as Koneksi].sort((a, b) => (a.urutan ?? 0) - (b.urutan ?? 0) || a.nama.localeCompare(b.nama, "id"));
  }
  const merged: Koneksi = { ...items[idx] };
  for (const key of Object.keys(patch) as (keyof Koneksi)[]) {
    const value = patch[key];
    if (value !== undefined) (merged as Record<string, unknown>)[key] = value;
  }
  const next = items.slice();
  next[idx] = merged;
  return next;
}

function applyOverlay(items: Koneksi[], folders: Folder[], overlay?: ListOverlay) {
  let nextItems = items;
  let nextFolders = folders;
  if (overlay?.removeId) nextItems = nextItems.filter((row) => row.id !== overlay.removeId);
  if (overlay?.removeFolderId) {
    nextFolders = nextFolders.filter((row) => row.id !== overlay.removeFolderId);
    nextItems = nextItems.map((item) => item.folderId === overlay.removeFolderId ? { ...item, folderId: null, namaFolder: null } : item);
  }
  if (overlay?.upsert?.id) nextItems = mergeKoneksi(nextItems, overlay.upsert);
  return { items: nextItems, folders: nextFolders };
}

function savedItem(body: { item?: Koneksi } | null): Koneksi | null {
  const item = body?.item;
  if (!item || typeof item.id !== "string") return null;
  return item;
}

type MetaDaftar = { total: number; folderId: string; userId: string };

function bacaDaftar(body: unknown): { items: Koneksi[]; meta: MetaDaftar | null; masalah: string } {
  if (!body || typeof body !== "object") return { items: [], meta: null, masalah: "respons bukan JSON" };
  const rec = body as Record<string, unknown>;
  if (!Array.isArray(rec.items)) return { items: [], meta: null, masalah: "bentuk respons tidak sesuai" };
  const items = rec.items.filter((row): row is Koneksi => {
    if (!row || typeof row !== "object") return false;
    const item = row as Koneksi;
    return typeof item.id === "string" && typeof item.nama === "string";
  });
  const metaRaw = rec.meta;
  const meta = metaRaw && typeof metaRaw === "object"
    ? {
        total: typeof (metaRaw as MetaDaftar).total === "number" ? (metaRaw as MetaDaftar).total : items.length,
        folderId: typeof (metaRaw as MetaDaftar).folderId === "string" ? (metaRaw as MetaDaftar).folderId : "semua",
        userId: typeof (metaRaw as MetaDaftar).userId === "string" ? (metaRaw as MetaDaftar).userId : "",
      }
    : null;
  if (!meta) return { items, meta: null, masalah: items.length ? "" : "respons tanpa meta" };
  if (meta.total > 0 && items.length === 0) return { items, meta, masalah: "server mengirim data tetapi daftar kosong" };
  if (items.length !== rec.items.length) return { items, meta, masalah: items.length ? "ada baris yang tidak bisa dibaca" : "bentuk baris tidak sesuai" };
  return { items, meta, masalah: "" };
}

function folderDariItem(items: Koneksi[]): Folder[] {
  const map = new Map<string, Folder>();
  for (const item of items) {
    if (!item.folderId || map.has(item.folderId)) continue;
    map.set(item.folderId, { id: item.folderId, nama: item.namaFolder || "Folder", urutan: map.size + 1, jumlahKoneksi: 0 });
  }
  return [...map.values()];
}

function alasanJaringan(err: unknown): string {
  if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) return "waktu habis";
  return "jaringan terputus";
}

const FOLDER_KEY = "acs.folder";

function bacaFolderTersimpan(): string {
  if (typeof window === "undefined") return "";
  const fromUrl = new URLSearchParams(window.location.search).get("folder") ?? "";
  if (fromUrl) return fromUrl;
  try {
    return localStorage.getItem(FOLDER_KEY) ?? "";
  } catch {
    return "";
  }
}

function simpanPilihanFolder(id: string) {
  try {
    if (id === "semua") localStorage.removeItem(FOLDER_KEY);
    else localStorage.setItem(FOLDER_KEY, id);
  } catch {
    /* mode privat */
  }
  const url = new URL(window.location.href);
  if (id === "semua") url.searchParams.delete("folder");
  else url.searchParams.set("folder", id);
  window.history.replaceState(null, "", `${url.pathname}${url.search}`);
}

class DaftarAman extends Component<{ children: ReactNode; resetKey: string; onRetry: () => void }, { pesan: string }> {
  state = { pesan: "" };

  static getDerivedStateFromError(err: unknown) {
    const raw = err instanceof Error ? err.message : "gagal menggambar kartu";
    return { pesan: raw.replace(/[\r\n]/g, " ").slice(0, 140) || "gagal menggambar kartu" };
  }

  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.pesan) this.setState({ pesan: "" });
  }

  render() {
    if (!this.state.pesan) return this.props.children;
    return (
      <div className="mb-3 rounded-xl bg-bad-bg px-3 py-3">
        <p className="text-sm text-bad">Gagal memuat koneksi: {this.state.pesan}</p>
        <button type="button" className="tap mt-2 border border-line bg-surface" onClick={() => { this.setState({ pesan: "" }); this.props.onRetry(); }}>Muat ulang</button>
      </div>
    );
  }
}

export function KoneksiHome({
  role,
  accounts,
  akunSiap = true,
  onAccounts,
  shopee,
  galatBaru = 0,
  onOpenGalat,
  onGalatDilihat,
  paksaSaring = null,
  onPaksaSelesai,
}: {
  role: string;
  accounts: AkunKartu[];
  akunSiap?: boolean;
  akunGagal?: boolean;
  onAccounts: () => void;
  shopee: ReactNode;
  galatBaru?: number;
  onOpenGalat?: () => void;
  onGalatDilihat?: () => void;
  paksaSaring?: "perlu" | "galat" | null;
  onPaksaSelesai?: () => void;
}) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [items, setItems] = useState<Koneksi[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [sheet, setSheet] = useState<string | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [note, setNote] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [folderMenu, setFolderMenu] = useState<string | null>(null);
  const [rename, setRename] = useState<Folder | null>(null);
  const [renameNama, setRenameNama] = useState("");
  const [hapusFolderTarget, setHapusFolderTarget] = useState<Folder | null>(null);
  const [buatFolder, setBuatFolder] = useState(false);
  const [buatNama, setBuatNama] = useState("");
  const [tabFolder, setTabFolder] = useState("semua");
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState<MetaDaftar | null>(null);
  const [folderNote, setFolderNote] = useState("");
  const [folderSiap, setFolderSiap] = useState(false);
  const [cekAktif, setCekAktif] = useState(false);
  const [cekMenit, setCekMenit] = useState(60);
  const [cekNote, setCekNote] = useState("");
  const [cekBusy, setCekBusy] = useState(false);
  const [cari, setCari] = useState("");
  const [saring, setSaring] = useState<Saring>("semua");
  const [urut, setUrut] = useState<Urut>("nama");
  const [buka, setBuka] = useState<Set<string>>(new Set());
  const [bukaSemua, setBukaSemua] = useState(false);
  const [siapTampil, setSiapTampil] = useState(false);
  const [editAkun, setEditAkun] = useState<string | null>(null);
  const [tokenAkun, setTokenAkun] = useState("");
  const canWrite = role === "owner" || role === "admin";
  const loadSeq = useRef(0);
  const tabAktif = useRef<HTMLButtonElement | null>(null);

  async function load(overlay?: ListOverlay) {
    const seq = ++loadSeq.current;
    const stamp = Date.now();
    setFolderNote("");
    let parsedItems: Koneksi[] | null = null;
    try {
      const koneksiRes = await api(`/api/koneksi?_=${stamp}`, undefined, 8_000);
      if (seq !== loadSeq.current) return;
      if (!koneksiRes.ok || koneksiRes.body == null) {
        const alasan = koneksiRes.body?.error?.message || (koneksiRes.status ? `HTTP ${koneksiRes.status}` : "tidak ada jawaban");
        setError(`Gagal memuat koneksi: ${alasan}`);
        setFolderSiap(true);
        return;
      }
      const parsed = bacaDaftar(koneksiRes.body);
      parsedItems = applyOverlay(parsed.items, [], overlay).items;
      setMeta(parsed.meta);
      setItems(parsedItems);
      if (parsed.masalah) setError(`Gagal memuat koneksi: ${parsed.masalah}`);
      else if ((parsed.meta?.total ?? 0) > 0 && parsedItems.length === 0) setError("Gagal memuat koneksi: server mengirim data tetapi daftar kosong");
      else setError("");
    } catch (err) {
      if (seq !== loadSeq.current) return;
      setError(`Gagal memuat koneksi: ${alasanJaringan(err)}`);
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
    if (seq !== loadSeq.current) return;
    try {
      const folderRes = await api(`/api/folder?_=${stamp}`, undefined, 25_000);
      if (seq !== loadSeq.current) return;
      if (folderRes.ok && Array.isArray(folderRes.body?.items)) {
        const applied = applyOverlay(parsedItems ?? [], folderRes.body.items as Folder[], overlay);
        setFolders(applied.folders);
        if (overlay && parsedItems) setItems(applied.items);
      } else if (parsedItems) {
        setFolders(folderDariItem(parsedItems));
        setFolderNote("Folder tidak terbaca. Kartu tetap ditampilkan.");
      }
    } catch {
      if (seq === loadSeq.current && parsedItems) {
        setFolders(folderDariItem(parsedItems));
        setFolderNote("Folder tidak terbaca. Kartu tetap ditampilkan.");
      }
    }
    if (seq === loadSeq.current) setFolderSiap(true);
    void api(`/api/template-koneksi?_=${stamp}`, undefined, 25_000).then((templateRes) => {
      if (seq !== loadSeq.current) return;
      if (Array.isArray(templateRes?.body?.items)) setTemplates(templateRes.body.items);
    }).catch(() => undefined);
  }

  useEffect(() => { void load(); }, []);

  useEffect(() => {
    if ((!loading && akunSiap && folderSiap) || (error && !loading)) setSiapTampil(true);
  }, [loading, akunSiap, folderSiap, error]);

  useEffect(() => {
    if (paksaSaring !== "perlu" && paksaSaring !== "galat") return;
    setSaring(paksaSaring);
    onPaksaSelesai?.();
  }, [paksaSaring]);

  useEffect(() => {
    if (!canWrite) return;
    void api("/api/pengaturan/cek-otomatis").then((result) => {
      if (!result.ok || !result.body) return;
      if (typeof result.body.aktif === "boolean") setCekAktif(result.body.aktif);
      if (typeof result.body.menit === "number") setCekMenit(result.body.menit);
    });
  }, [canWrite]);

  async function simpanCek(aktif: boolean, menit: number) {
    setCekAktif(aktif);
    setCekMenit(menit);
    const result = await api("/api/pengaturan/cek-otomatis", { method: "POST", body: JSON.stringify({ aktif, menit }) });
    if (!result.ok) setCekNote(result.body?.error?.message ?? "Gagal menyimpan cek otomatis");
    else setCekNote("");
  }

  async function cekSemua() {
    if (cekBusy) return;
    setCekBusy(true);
    setCekNote("");
    try {
      const result = await api("/api/cek-semua", { method: "POST", body: "{}" }, 120_000);
      if (!result.ok) {
        setCekNote(result.body?.error?.message ?? "Cek gagal");
        return;
      }
      const n = typeof result.body?.dicek === "number" ? result.body.dicek : 0;
      setCekNote(`${n} kartu dicek.`);
      await load();
      onAccounts();
    } catch (err) {
      setCekNote(alasanJaringan(err) === "waktu habis" ? "Waktu habis" : "Cek gagal");
    } finally {
      setCekBusy(false);
    }
  }

  async function ubahInterval(id: string, menit: number | null) {
    const result = await api(`/api/koneksi/${id}/interval`, { method: "POST", body: JSON.stringify({ menit }) });
    if (!result.ok) setNote((prev) => ({ ...prev, [id]: result.body?.error?.message ?? "Gagal menyimpan interval" }));
    else setItems((prev) => prev.map((item) => (item.id === id ? { ...item, intervalCekMenit: menit } : item)));
  }

  function bukaTambah(id: string, event: { preventDefault: () => void; stopPropagation: () => void }) {
    event.preventDefault();
    event.stopPropagation();
    setSheet(id);
  }

  async function cek(id: string) {
    if (busy) return;
    setBusy(id);
    setNote((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    try {
      const result = await api(`/api/koneksi/${id}/cek`, { method: "POST" });
      const body = result.body as { status?: unknown; dicekPada?: unknown; dicek_pada?: unknown; errorTerakhir?: unknown; item?: { status?: unknown; dicekPada?: unknown }; error?: { code?: string; message?: string } } | null;
      const status = typeof body?.status === "string" ? body.status : typeof body?.item?.status === "string" ? body.item.status : "";
      const dicekPada = typeof body?.dicekPada === "string"
        ? body.dicekPada
        : typeof body?.dicek_pada === "string"
          ? body.dicek_pada
          : typeof body?.item?.dicekPada === "string"
            ? body.item.dicekPada
            : new Date().toISOString();
      const errorTerakhir = typeof body?.errorTerakhir === "string" ? body.errorTerakhir : null;
      if (!result.ok) {
        const code = body?.error?.code ?? "";
        const gangguan = code === "SOURCE_UNAVAILABLE" || /^SOURCE_HTTP_5\d\d$/.test(code);
        if (gangguan) {
          setItems((prev) => prev.map((item) => (item.id === id ? { ...item, errorTerakhir: code } : item)));
        } else {
          const message = code === "RATE_LIMITED"
            ? (body?.error?.message?.includes("Batas 20") ? body.error.message : "Batas 20 cek per jam tercapai. Coba lagi nanti.")
            : code === "FORBIDDEN"
              ? (body?.error?.message || "Kamu tidak punya akses")
              : body?.error?.message ?? "Cek gagal";
          setNote((prev) => ({ ...prev, [id]: message }));
        }
      }
      const patch = result.ok && status ? { id, status, dicekPada, errorTerakhir } : null;
      await load(patch ? { upsert: patch } : undefined);
      if (patch) {
        setError("");
        setItems((prev) => prev.map((item) => item.id === id ? { ...item, status: patch.status, dicekPada: patch.dicekPada, errorTerakhir: patch.errorTerakhir } : item));
      }
    } catch {
      setNote((prev) => ({ ...prev, [id]: "Cek gagal" }));
    }
    setBusy(null);
  }

  async function hapus(id: string) {
    if (!confirm("Hapus koneksi ini?")) return;
    setBusy(id);
    const result = await api(`/api/koneksi/${id}`, { method: "DELETE" });
    setMenu(null);
    await load(result.ok ? { removeId: id } : undefined);
    setBusy(null);
  }

  async function hapusFolder(folder: Folder) {
    const result = await api(`/api/folder/${folder.id}`, { method: "DELETE" });
    setHapusFolderTarget(null);
    setFolderMenu(null);
    await load(result.ok ? { removeFolderId: folder.id } : undefined);
  }

  async function simpanNama() {
    if (!rename) return;
    const result = await api(`/api/folder/${rename.id}`, { method: "PATCH", body: JSON.stringify({ nama: renameNama }) });
    if (!result.ok) {
      setError(result.body?.error?.message ?? "Gagal mengganti nama folder.");
      return;
    }
    setRename(null);
    setFolderMenu(null);
    await load();
  }

  async function simpanFolder() {
    const nama = buatNama.trim();
    if (!nama) return;
    const result = await api("/api/folder", { method: "POST", body: JSON.stringify({ nama }) });
    if (!result.ok) {
      setError(result.body?.error?.message ?? "Gagal membuat folder.");
      return;
    }
    setBuatFolder(false);
    setBuatNama("");
    const id = typeof result.body?.item?.id === "string" ? result.body.item.id : "";
    await load();
    if (id) pilihFolder(id);
  }

  async function geserKartu(id: string, arah: "naik" | "turun") {
    const result = await api(`/api/koneksi/${id}`, { method: "PATCH", body: JSON.stringify({ arah }) });
    if (!result.ok) setNote((prev) => ({ ...prev, [id]: result.body?.error?.message ?? "Gagal mengurutkan" }));
    else await load();
  }

  async function geserTab(arah: "naik" | "turun") {
    if (!tabFolder || tabFolder === "semua" || tabFolder === "tanpa") return;
    const result = await api(`/api/folder/${tabFolder}`, { method: "PATCH", body: JSON.stringify({ arah }) });
    if (!result.ok) setError(result.body?.error?.message ?? "Gagal mengurutkan folder.");
    else await load();
  }

  function pilihFolder(id: string) {
    setTabFolder(id);
    setFolderMenu(null);
    simpanPilihanFolder(id);
  }

  async function setTulis(item: Koneksi) {
    const result = await api(`/api/koneksi/${item.id}`, { method: "PATCH", body: JSON.stringify({ bolehTulis: !item.bolehTulis }) });
    if (!result.ok) setNote((prev) => ({ ...prev, [item.id]: result.body?.error?.message ?? "Gagal mengubah izin tulis" }));
    setMenu(null);
    await load(result.ok ? { upsert: savedItem(result.body) ?? { id: item.id, bolehTulis: !item.bolehTulis } } : undefined);
  }

  const akunHidup = accounts.filter((item) => item.tokenStatus !== "dihapus");
  const aff = folders.find((item) => item.nama.trim().toLowerCase() === "affiliate")
    ?? folders.find((item) => item.nama.trim().toLowerCase().startsWith("affiliate"))
    ?? null;
  function folderAda(id: string | null | undefined) {
    return Boolean(id) && folders.some((folder) => folder.id === id);
  }
  function shopeeDi(folderId: string, akun: AkunKartu): boolean {
    if (folderId === "semua") return true;
    if (aff && folderId === aff.id && (!akun.folderId || akun.folderId === aff.id)) return true;
    if (folderId === "tanpa") {
      if (aff && (!akun.folderId || akun.folderId === aff.id)) return false;
      return !folderAda(akun.folderId);
    }
    return akun.folderId === folderId;
  }
  function perluStatus(status: string) {
    return status === "kedaluwarsa" || status === "invalid";
  }
  const perluNama = [
    ...items.filter((item) => perluStatus(item.status)).map((item) => item.nama),
    ...akunHidup.filter((item) => perluStatus(item.tokenStatus)).map((item) => item.label),
  ];
  const perlu = perluNama.length;
  const totalKartu = items.length + akunHidup.length;
  const aktif = items.filter((item) => item.status === "valid").length + akunHidup.filter((item) => item.tokenStatus === "valid").length;
  const galat = items.filter((item) => item.status === "error" && !gangguanPenyedia(item.errorTerakhir)).length
    + akunHidup.filter((item) => item.tokenStatus === "error").length;
  const belum = Math.max(0, totalKartu - aktif - perlu - galat);
  const folderGroups = folders
    .slice()
    .sort((a, b) => a.urutan - b.urutan || a.nama.localeCompare(b.nama, "id"))
    .map((folder) => ({ ...folder, items: items.filter((item) => item.folderId === folder.id) }));
  const tanpaItems = items.filter((item) => !item.folderId);
  const groups = [
    { id: "semua", nama: "Semua", urutan: -1, jumlahKoneksi: items.length, items },
    ...folderGroups,
    ...(tanpaItems.length > 0 || akunHidup.some((item) => shopeeDi("tanpa", item)) ? [{ id: "tanpa", nama: "Tanpa folder", urutan: 10_000, jumlahKoneksi: tanpaItems.length, items: tanpaItems }] : []),
  ];
  const tabs = groups;
  const active = tabs.find((folder) => folder.id === tabFolder) ?? tabs[0] ?? null;
  const layarKosong = !loading && !error && (meta?.total ?? 0) > 0 && items.length === 0 && akunHidup.length === 0;
  type BarisKartu = { id: string; jenis: "koneksi" | "shopee"; nama: string; status: string; cek: string | null; kode: string | null; koneksi?: Koneksi; akun?: AkunKartu };
  function barisFolder(folderId: string, daftar: Koneksi[]): BarisKartu[] {
    const koneksi = daftar.map((item) => ({ id: item.id, jenis: "koneksi" as const, nama: item.nama, status: item.status, cek: item.dicekPada, kode: item.errorTerakhir, koneksi: item }));
    const akun = akunHidup
      .filter((item) => shopeeDi(folderId, item))
      .map((item) => ({ id: item.id, jenis: "shopee" as const, nama: item.label, status: item.tokenStatus, cek: item.tokenCheckedAt ?? null, kode: item.lastErrorCode ?? null, akun: item }));
    return [...koneksi, ...akun];
  }
  function saringBaris(rows: BarisKartu[]): BarisKartu[] {
    const q = cari.trim().toLowerCase();
    const next = rows.filter((row) => {
      if (q && !row.nama.toLowerCase().includes(q)) return false;
      if (saring === "semua") return true;
      if (gangguanPenyedia(row.kode)) return false;
      return golongan(row.status, row.kode) === saring;
    });
    const rank = (status: string) => (status === "valid" ? 0 : status === "error" ? 1 : status === "kedaluwarsa" || status === "invalid" ? 2 : 3);
    next.sort((a, b) => {
      if (urut === "cek") return (b.cek ?? "").localeCompare(a.cek ?? "");
      if (urut === "status") return rank(a.status) - rank(b.status) || a.nama.localeCompare(b.nama, "id");
      return a.nama.localeCompare(b.nama, "id");
    });
    return next;
  }
  const dasar = active ? barisFolder(active.id, active.items).filter((row) => !cari.trim() || row.nama.toLowerCase().includes(cari.trim().toLowerCase())) : [];
  const activeRows = active ? saringBaris(barisFolder(active.id, active.items)) : [];
  const jumlahTab = (folder: (typeof tabs)[number]) => {
    const rows = barisFolder(folder.id, folder.items);
    return folder.id === active?.id ? saringBaris(rows).length : rows.length;
  };
  const hitungChip = (key: Saring) => (key === "semua" ? dasar.length : dasar.filter((row) => !gangguanPenyedia(row.kode) && golongan(row.status, row.kode) === key).length);
  const memuat = !siapTampil;
  const terbuka = (id: string) => bukaSemua || buka.has(id);

  function bukaKartu(id: string) {
    setBuka((prev) => {
      const next = bukaSemua ? new Set(activeRows.map((row) => row.id)) : new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    if (bukaSemua) setBukaSemua(false);
  }

  async function cekAkun(id: string) {
    if (busy) return;
    setBusy(id);
    try {
      const result = await akunCek({ data: id });
      const pesan = gagalPanggil(result);
      setNote((prev) => {
        const next = { ...prev };
        if (pesan) next[id] = pesan;
        else delete next[id];
        return next;
      });
      onAccounts();
    } catch {
      setNote((prev) => ({ ...prev, [id]: "Cek gagal" }));
    } finally {
      setBusy(null);
    }
  }

  async function simpanTokenAkun(id: string) {
    const result = await akunUpdate({ data: { id, token: tokenAkun || undefined } });
    const pesan = gagalPanggil(result);
    if (pesan) setNote((prev) => ({ ...prev, [id]: pesan }));
    else {
      setEditAkun(null);
      setTokenAkun("");
      onAccounts();
    }
  }

  async function hapusAkun(id: string) {
    if (!confirm("Hapus akun ini?")) return;
    const result = await akunDelete({ data: id });
    const pesan = gagalPanggil(result);
    if (pesan) setNote((prev) => ({ ...prev, [id]: pesan }));
    else onAccounts();
  }

  useEffect(() => {
    if (loading || !folderSiap) return;
    const saved = bacaFolderTersimpan();
    const known = new Set<string>(["semua", ...folders.map((folder) => folder.id)]);
    if (items.some((item) => !item.folderId)) known.add("tanpa");
    if (saved && !known.has(saved)) {
      setTabFolder("semua");
      simpanPilihanFolder("semua");
      return;
    }
    if (saved && saved !== tabFolder && known.has(saved)) setTabFolder(saved);
  }, [loading, folderSiap, folders, items, tabFolder]);

  useEffect(() => {
    const el = tabAktif.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const pad = 12;
    const start = el.offsetLeft - pad;
    const end = el.offsetLeft + el.offsetWidth + pad;
    if (start < parent.scrollLeft) parent.scrollTo({ left: Math.max(0, start) });
    else if (end > parent.scrollLeft + parent.clientWidth) parent.scrollTo({ left: Math.max(0, end - parent.clientWidth) });
  }, [tabFolder, active?.id, siapTampil]);

  const folderBisaAtur = Boolean(active && active.id !== "semua" && active.id !== "tanpa");

  return (
    <div className="min-w-0 max-w-full">
      <header className="mb-5 flex items-start justify-between gap-4 pt-1">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">Pusat aktivitas</p>
          <h1 className="mt-1 text-[26px] font-extrabold leading-tight min-[480px]:text-[30px]">Koneksi Anda</h1>
          <p className="mt-1 text-sm text-muted">Pantau kesehatan seluruh sumber data dalam satu tempat.</p>
        </div>
        {canWrite && active ? (
          <button type="button" className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-white shadow-[0_8px_20px_rgba(94,57,32,0.24)]" aria-label="Tambah koneksi" onClick={(event) => bukaTambah(active.id === "semua" || active.id === "tanpa" ? "tanpa" : active.id, event)}>
            <Plus size={20} strokeWidth={2.5} aria-hidden />
          </button>
        ) : null}
      </header>
      <section className="mb-5 grid grid-cols-2 gap-2.5 min-[700px]:grid-cols-4" aria-label="Ringkasan koneksi">
        {[
          { label: "Total koneksi", nilai: totalKartu, Icon: Database, tone: "bg-[var(--color-warn-bg)] text-accent" },
          { label: "Aktif", nilai: aktif, Icon: Wifi, tone: "bg-ok-bg text-ok" },
          { label: "Perlu kunci", nilai: perlu, Icon: KeyRound, tone: "bg-wait-bg text-wait" },
          { label: "Perlu ditinjau", nilai: galat + belum, Icon: AlertCircle, tone: galat ? "bg-bad-bg text-bad" : "bg-wait-bg text-wait" },
        ].map(({ label, nilai, Icon, tone }) => {
          const saringKe = label === "Perlu kunci" ? "perlu" as const : label === "Perlu ditinjau" ? "galat" as const : null;
          const isi = (
            <>
              <div className={`grid size-9 place-items-center rounded-xl ${tone}`}><Icon size={18} aria-hidden /></div>
              <p className="nums mt-3 text-2xl font-extrabold leading-none">{memuat ? "—" : nilai}</p>
              <p className="mt-1.5 text-xs font-semibold text-muted">{label}</p>
            </>
          );
          return saringKe ? (
            <button key={label} type="button" className={`row-card p-3.5 text-left min-[480px]:p-4 ${saring === saringKe ? "ring-2 ring-accent" : ""}`} onClick={() => setSaring(saringKe)}>{isi}</button>
          ) : (
            <article key={label} className="row-card p-3.5 min-[480px]:p-4">{isi}</article>
          );
        })}
      </section>
      {galatBaru > 0 ? (
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-bad/15 bg-bad-bg p-3.5">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-bad"><AlertCircle size={19} aria-hidden /></div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-bad">{galatBaru} eror baru</p>
            <button type="button" className="text-left text-xs font-semibold text-muted underline decoration-line underline-offset-2" onClick={() => onGalatDilihat?.()}>Tandai sudah dilihat</button>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <button type="button" className="padat border border-bad/20 bg-white text-bad" onClick={() => setSaring("galat")}>Saring</button>
            <button type="button" className="padat bg-bad text-white" onClick={() => onOpenGalat?.()}>Lihat</button>
          </div>
        </div>
      ) : null}
      {memuat ? (
        <div className="grid gap-3 min-[700px]:grid-cols-2" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="row-card flex items-center gap-3 p-4">
              <div className="size-12 animate-pulse rounded-2xl bg-line/70" />
              <div className="flex-1"><div className="h-3 w-2/5 animate-pulse rounded bg-line/70" /><div className="mt-3 h-2.5 w-3/5 animate-pulse rounded bg-line/60" /></div>
              <div className="h-8 w-14 animate-pulse rounded-lg bg-line/60" />
            </div>
          ))}
        </div>
      ) : null}
      {error || layarKosong ? (
        <div className="mb-3 rounded-xl bg-bad-bg px-3 py-3">
          <p className="text-sm text-bad">{error || "Gagal memuat koneksi: server mengirim data tetapi daftar kosong"}</p>
          <button type="button" className="tap mt-2 border border-line bg-surface" onClick={() => void load()}>Muat ulang</button>
        </div>
      ) : null}
      {folderNote ? <p className="mb-4 text-sm text-muted">{folderNote}</p> : null}
      {!memuat && !error && totalKartu === 0 ? (
        <div className="row-card mb-5 grid justify-items-center px-5 py-10 text-center">
          <div className="grid size-14 place-items-center rounded-2xl bg-[var(--color-warn-bg)] text-accent"><Database size={25} aria-hidden /></div>
          <h2 className="mt-4 text-lg font-bold">Belum ada koneksi</h2>
          <p className="mt-1 max-w-xs text-sm text-muted">Tambahkan sumber data pertama untuk mulai memantau status dan menarik laporan.</p>
          {canWrite && active ? <button type="button" className="tap mt-5 gap-2 bg-accent text-white" onClick={(event) => bukaTambah("tanpa", event)}><Plus size={17} aria-hidden />Tambah koneksi</button> : null}
        </div>
      ) : null}
      {!memuat && !(error && totalKartu === 0) && !layarKosong ? (
        <div className="row-card mb-4 min-w-0 p-3.5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold">Kelola koneksi</h2>
              <p className="text-xs text-muted">Pilih folder atau cari sumber data.</p>
            </div>
            {canWrite ? (
              <button type="button" aria-label="Menu folder" className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-surface text-lg font-semibold" onClick={() => setFolderMenu(folderMenu ? null : (active?.id ?? "semua"))}>⋯</button>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <div className="folder-scroll -mx-3 flex min-w-0 flex-1 gap-2 overflow-x-auto px-3 pb-1">
              {tabs.map((folder) => {
                const on = active?.id === folder.id;
                return (
                  <button key={folder.id} type="button" title={folder.nama} ref={on ? tabAktif : undefined} style={{ maxWidth: "none", flex: "none" }} className={`padat shrink-0 rounded-full border px-3 ${on ? "border-accent bg-accent text-accent-ink" : "border-line bg-bg text-ink"}`} onClick={() => pilihFolder(folder.id)}>
                    <span>{folder.nama}</span>
                    <AngkaChip nilai={jumlahTab(folder)} aktif={on} />
                  </button>
                );
              })}
            </div>
          </div>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={17} aria-hidden />
            <input value={cari} onChange={(event) => setCari(event.target.value)} placeholder="Cari koneksi atau akun" className="field min-w-0 flex-1 pl-10" aria-label="Cari koneksi atau akun" />
          </div>
          {folderMenu ? (
            <div className="mt-2 grid w-full gap-1 rounded-xl border border-line bg-surface p-2">
              <button type="button" className="tap w-full justify-start" onClick={() => { setFolderMenu(null); setBuatFolder(true); }}>Tambah folder</button>
              {folderBisaAtur ? <button type="button" className="tap w-full justify-start" onClick={() => { if (!active) return; setRename({ id: active.id, nama: active.nama, urutan: active.urutan, jumlahKoneksi: active.items.length }); setRenameNama(active.nama); setFolderMenu(null); }}>Ganti nama</button> : null}
              {folderBisaAtur ? <button type="button" className="tap w-full justify-start text-bad" onClick={() => { if (!active) return; setHapusFolderTarget({ id: active.id, nama: active.nama, urutan: active.urutan, jumlahKoneksi: active.items.length }); setFolderMenu(null); }}>Hapus</button> : null}
              {folderBisaAtur ? (
                <>
                  <p className="px-3 pt-1 text-[13px] text-muted">Urutkan</p>
                  <button type="button" className="tap w-full justify-start" onClick={() => { setFolderMenu(null); void geserTab("naik"); }}>Naik</button>
                  <button type="button" className="tap w-full justify-start" onClick={() => { setFolderMenu(null); void geserTab("turun"); }}>Turun</button>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
      {!memuat && active ? (
        <div className="sticky top-[3.75rem] z-20 -mx-3.5 mb-4 border-y border-line bg-bg/95 px-3.5 py-2.5 backdrop-blur-xl min-[480px]:-mx-5 min-[480px]:px-5 min-[960px]:top-0 min-[960px]:-mx-8 min-[960px]:px-8">
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {([
              ["semua", "Semua"],
              ["valid", "Valid"],
              ["perlu", "Perlu kunci baru"],
              ["galat", "Eror"],
              ["belum", "Belum dicek"],
            ] as const).map(([key, label]) => (
              <button key={key} type="button" className={`padat shrink-0 rounded-full px-3 ${saring === key ? "bg-accent text-accent-ink" : "border border-line bg-surface"}`} onClick={() => setSaring(key)}>
                <span>{label}</span>
                <AngkaChip nilai={hitungChip(key)} aktif={saring === key} />
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <select value={urut} onChange={(event) => setUrut(event.target.value as Urut)} className="pilih-padat" aria-label="Urutkan">
              <option value="nama">Nama</option>
              <option value="cek">Cek terakhir</option>
              <option value="status">Status</option>
            </select>
            <button type="button" className="padat shrink-0 border border-line bg-surface" onClick={() => { setBukaSemua((on) => !on); setBuka(new Set()); }}>
              {bukaSemua ? "Lipat" : "Buka"}
            </button>
          </div>
        </div>
      ) : null}
      {canWrite ? (
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <button type="button" disabled={cekBusy} className="padat bg-ink text-surface disabled:opacity-60" onClick={() => void cekSemua()}>{cekBusy ? "Mengecek…" : "Cek token"}</button>
          {(active && active.id !== "tanpa") && isValidElement(shopee)
            ? cloneElement(shopee as ReactElement<{ saringan?: { mode: "semua" } | { mode: "folder"; id: string; ikutNull: boolean; form: boolean }; folders?: Folder[]; bolehPindah?: boolean; onPindah?: () => void; sembunyiDaftar?: boolean; bebas?: boolean }>, {
              bebas: Boolean(active && active.id !== "semua" && active.id !== "tanpa" && active.id !== aff?.id),
              saringan: !active || active.id === "semua"
                ? { mode: "semua" }
                : { mode: "folder", id: active.id, ikutNull: Boolean(aff && active.id === aff.id), form: true },
              folders,
              bolehPindah: false,
              sembunyiDaftar: true,
              onPindah: onAccounts,
            })
            : null}
          <details className="min-w-0">
            <summary className="padat cursor-pointer border border-line bg-surface">Jadwal</summary>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <label className="flex items-center gap-1.5 text-[13px] font-semibold">
                <input type="checkbox" checked={cekAktif} onChange={(event) => void simpanCek(event.target.checked, cekMenit)} />
                Nyalakan
              </label>
              <select value={cekMenit} onChange={(event) => void simpanCek(cekAktif, Number(event.target.value))} className="pilih-padat" aria-label="Interval cek">
                {INTERVAL_LABEL.map(([menit, label]) => <option key={menit} value={menit}>{label}</option>)}
              </select>
            </div>
            {cekNote ? <p className="mt-1 text-[13px] text-muted">{cekNote}</p> : null}
          </details>
        </div>
      ) : null}
      {!memuat && !(error && totalKartu === 0) && !layarKosong && active ? (
        <DaftarAman resetKey={`${active.id}:${activeRows.map((row) => row.id).join(",")}`} onRetry={() => void load()}>
        <section className="mb-4 grid min-w-0 gap-3 min-[760px]:grid-cols-2">
            {activeRows.length === 0 ? (
              <div className="row-card col-span-full grid justify-items-center px-5 py-9 text-center">
                <div className="grid size-12 place-items-center rounded-2xl bg-wait-bg text-wait"><Search size={21} aria-hidden /></div>
                <h3 className="mt-3 font-bold">Tidak ada hasil</h3>
                <p className="mt-1 text-sm text-muted">{cari.trim() || saring !== "semua" ? "Coba ubah kata pencarian atau filter status." : active.id === "tanpa" ? "Tidak ada koneksi di luar folder." : "Belum ada koneksi di folder ini."}</p>
              </div>
            ) : null}
            {activeRows.map((row) => {
              if (row.jenis === "shopee" && row.akun) {
                const akun = row.akun;
                const mark = badge(akun.tokenStatus);
                const bukaIni = terbuka(akun.id);
                return (
                  <article key={`shopee:${akun.id}`} className="row-card min-w-0 overflow-hidden p-4 transition-shadow hover:shadow-[0_8px_24px_rgba(44,33,27,0.08)]" onClick={() => bukaKartu(akun.id)}>
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--color-warn-bg)] text-accent">
                        <ShoppingBag size={21} strokeWidth={2} aria-hidden />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-bold">{akun.label}</h3>
                        <p className="mt-0.5 truncate text-xs text-muted">{akun.situs && !/shopee\.co\.id$/i.test(akun.situs) ? akun.situs : "Shopee"} · Dicek {when(akun.tokenCheckedAt ?? null)} WIB</p>
                      </div>
                      <ChevronDown size={18} className={`shrink-0 text-muted transition-transform ${bukaIni ? "rotate-180" : ""}`} aria-hidden />
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 text-[12px] font-bold leading-7 ${mark.className}`}>
                        <span className="size-1.5 rounded-full bg-current" />{mark.text}
                      </span>
                      <div className="flex shrink-0 gap-1" onClick={(event) => event.stopPropagation()}>
                        <button type="button" disabled={!canWrite || busy === akun.id} className="padat shrink-0 gap-1.5 bg-accent px-3 text-accent-ink disabled:opacity-60" onClick={() => void cekAkun(akun.id)}><Activity size={14} aria-hidden />{busy === akun.id ? "Mengecek" : "Cek status"}</button>
                      </div>
                    </div>
                    {note[akun.id] ? <p className="mt-2 rounded-xl bg-bad-bg px-3 py-2 text-sm text-bad">{note[akun.id]}</p> : null}
                    {bukaIni ? (
                      <div className="mt-3" onClick={(event) => event.stopPropagation()}>
                        <p className="text-[13px] text-muted">Token ••••{akun.tokenHint ?? ""} · Tarik: {when(akun.lastPullAt ?? null)}</p>
                        <StatusDurasi baris={akun.barisStatus} titik={akun.titik14} uptime={akun.uptime30} />
                        {canWrite ? <IntervalPilih value={akun.intervalCekMenit} onChange={(menit) => { void fetch(`/api/akun/${akun.id}/interval`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ menit }) }).then(() => onAccounts()); }} /> : null}
                        {canWrite && folders.length > 0 ? (
                          <label className="mt-2 block text-[13px] text-muted">Folder
                            <select className="field mt-1" value={akun.folderId ?? aff?.id ?? ""} onChange={(event) => { void fetch(`/api/akun-shopee/${akun.id}/folder`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ folderId: event.target.value || null }) }).then(() => onAccounts()); }}>
                              {aff ? null : <option value="">Tanpa folder</option>}
                              {folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.nama}</option>)}
                            </select>
                          </label>
                        ) : null}
                        {editAkun === akun.id ? (
                          <div className="mt-2">
                            <textarea value={tokenAkun} onChange={(event) => setTokenAkun(event.target.value)} placeholder="Token baru" rows={3} className="field token-mask" />
                            <div className="mt-2 flex gap-1.5">
                              <button type="button" className="padat bg-accent text-accent-ink" onClick={() => void simpanTokenAkun(akun.id)}>Simpan</button>
                              <button type="button" className="padat border border-line" onClick={() => setEditAkun(null)}>Batal</button>
                            </div>
                          </div>
                        ) : canWrite ? (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <button type="button" className="padat border border-line bg-surface" onClick={() => { setEditAkun(akun.id); setTokenAkun(""); }}>Ganti token</button>
                            <button type="button" className="padat border border-bad text-bad" onClick={() => void hapusAkun(akun.id)}>Hapus</button>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </article>
                );
              }
              const item = row.koneksi;
              if (!item) return null;
              const mark = badge(item.status, item.errorTerakhir);
              const bukaIni = terbuka(item.id);
              return (
                <article key={`koneksi:${item.id}`} className="row-card min-w-0 overflow-hidden p-4 transition-shadow hover:shadow-[0_8px_24px_rgba(44,33,27,0.08)]" onClick={() => bukaKartu(item.id)}>
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--color-warn-bg)] text-accent">
                      <Database size={21} strokeWidth={2} aria-hidden />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-bold">{item.nama}</h3>
                      <p className="mt-0.5 truncate text-xs text-muted">{item.jenis} · Dicek {when(item.dicekPada)} WIB</p>
                    </div>
                    <ChevronDown size={18} className={`shrink-0 text-muted transition-transform ${bukaIni ? "rotate-180" : ""}`} aria-hidden />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 text-[12px] font-bold leading-7 ${mark.className}`}>
                      <span className="size-1.5 rounded-full bg-current" />{mark.text}
                    </span>
                    <button type="button" disabled={!canWrite || busy === item.id} className="padat shrink-0 gap-1.5 bg-accent px-3 text-accent-ink disabled:opacity-60" onClick={(event) => { event.stopPropagation(); void cek(item.id); }}><Activity size={14} aria-hidden />{busy === item.id ? "Mengecek" : "Cek status"}</button>
                  </div>
                  {note[item.id] ? <p className="mt-2 rounded-xl bg-bad-bg px-3 py-2 text-sm text-bad">{note[item.id]}</p> : null}
                  {gangguanPenyedia(item.errorTerakhir) ? (
                    <p className="mt-2 rounded-xl bg-warn-bg px-3 py-2 text-sm text-warn">Penyedia sedang gangguan, bukan masalah kunci; dicek ulang otomatis</p>
                  ) : null}
                  {item.errorTerakhir === "SOURCE_AUTH_FAILED" || item.status === "kedaluwarsa" ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {item.errorTerakhir === "SOURCE_AUTH_FAILED" ? <p className="text-sm text-bad">Kunci ditolak; ganti kunci</p> : null}
                      {canWrite ? <button type="button" className="padat border border-line bg-surface" onClick={(event) => { event.stopPropagation(); setSheet(item.caraKunci === "login" ? `masuk:${item.id}` : `kunci:${item.id}`); }}>Ganti kunci</button> : null}
                    </div>
                  ) : null}
                  {bukaIni ? (
                    <div className="mt-3" onClick={(event) => event.stopPropagation()}>
                      <p className="font-mono text-[13px] text-muted wrap-anywhere">{item.host}</p>
                      <p className="font-mono text-[13px] text-muted">••••{item.kunciHint}</p>
                      <StatusDurasi baris={item.barisStatus} titik={item.titik14} uptime={item.uptime30} />
                      {canWrite ? <IntervalPilih value={item.intervalCekMenit} onChange={(menit) => void ubahInterval(item.id, menit)} /> : null}
                      {item.status === "error" && item.errorTerakhir ? <p className="mt-1 text-[13px] text-bad wrap-anywhere">{item.errorTerakhir}</p> : null}
                      {canWrite ? (
                        <div className="mt-2 grid grid-cols-3 gap-1.5">
                          <button type="button" className="padat border border-line bg-surface" onClick={() => void geserKartu(item.id, "naik")}>Naik</button>
                          <button type="button" className="padat border border-line bg-surface" onClick={() => void geserKartu(item.id, "turun")}>Turun</button>
                          <button type="button" className="padat border border-line bg-surface" onClick={() => setSheet(item.caraKunci === "login" ? `masuk:${item.id}` : `kunci:${item.id}`)}>{item.caraKunci === "login" ? "Masuk" : "Kunci"}</button>
                          <button type="button" className="padat border border-line bg-surface" onClick={() => setSheet(`pindah:${item.id}`)}>Folder</button>
                          <button type="button" className="padat border border-line bg-surface" onClick={() => void setTulis(item)}>{item.bolehTulis ? "Cabut tulis" : "Izinkan"}</button>
                          <button type="button" className="padat border border-bad text-bad" onClick={() => void hapus(item.id)}>Hapus</button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              );
            })}
        </section>
        </DaftarAman>
      ) : null}
      {sheet ? <TambahSheet folderId={sheet} folders={folders} templates={templates} onClose={() => setSheet(null)} onSaved={async (item) => { await load(item ? { upsert: item } : undefined); setSheet(null); }} /> : null}
      {rename ? (
        <div className="fixed inset-0 z-[70] grid place-items-end bg-[#21170f]/50 backdrop-blur-sm min-[960px]:place-items-center min-[960px]:p-5" onClick={() => setRename(null)}>
          <form className="row-card w-full max-w-sm rounded-b-none rounded-t-[1.5rem] p-5 min-[960px]:rounded-[1.25rem]" onClick={(event) => event.stopPropagation()} onSubmit={(event) => { event.preventDefault(); void simpanNama(); }}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line min-[960px]:hidden" />
            <h2 className="text-2xl font-bold">Ganti nama folder</h2>
            <input value={renameNama} onChange={(event) => setRenameNama(event.target.value)} className="field mt-3" maxLength={40} required />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className="tap border border-line" onClick={() => setRename(null)}>Batal</button>
              <button className="tap bg-accent text-white">Simpan</button>
            </div>
          </form>
        </div>
      ) : null}
      {buatFolder ? (
        <div className="fixed inset-0 z-[70] grid place-items-end bg-[#21170f]/50 backdrop-blur-sm min-[960px]:place-items-center min-[960px]:p-5" onClick={() => setBuatFolder(false)}>
          <form className="row-card w-full max-w-sm rounded-b-none rounded-t-[1.5rem] p-5 min-[960px]:rounded-[1.25rem]" onClick={(event) => event.stopPropagation()} onSubmit={(event) => { event.preventDefault(); void simpanFolder(); }}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line min-[960px]:hidden" />
            <h2 className="text-2xl font-bold">Tambah folder</h2>
            <input value={buatNama} onChange={(event) => setBuatNama(event.target.value)} className="field mt-3" maxLength={40} required />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className="tap border border-line" onClick={() => setBuatFolder(false)}>Batal</button>
              <button className="tap bg-accent text-white">Simpan</button>
            </div>
          </form>
        </div>
      ) : null}
      {hapusFolderTarget ? (
        <div className="fixed inset-0 z-[70] grid place-items-end bg-[#21170f]/50 backdrop-blur-sm min-[960px]:place-items-center min-[960px]:p-5" onClick={() => setHapusFolderTarget(null)}>
          <div className="row-card w-full max-w-sm rounded-b-none rounded-t-[1.5rem] p-5 min-[960px]:rounded-[1.25rem]" onClick={(event) => event.stopPropagation()}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line min-[960px]:hidden" />
            <h2 className="break-words text-2xl font-bold">Hapus folder "{hapusFolderTarget.nama}"?</h2>
            <p className="mt-2 text-sm">Koneksi di dalamnya akan pindah ke "Tanpa folder". Folder ini dihapus.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className="tap border border-line" onClick={() => setHapusFolderTarget(null)}>Batal</button>
              <button type="button" className="tap bg-bad text-white" onClick={() => void hapusFolder(hapusFolderTarget)}>Hapus folder</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function mapSaveError(body: { error?: { code?: string; message?: string; fields?: Record<string, string> } } | null) {
  const err = body?.error;
  if (!err) return { form: "Gagal menyimpan" };
  if (err.code === "FORBIDDEN") return { form: err.message || "Kamu tidak punya akses" };
  if (err.code === "RATE_LIMITED") return { form: err.message || "Terlalu banyak permintaan. Coba lagi nanti." };
  const fields: Record<string, string> = { ...(err.fields ?? {}) };
  if (err.code === "KONEKSI_NAMA_DIPAKAI") fields.nama = fields.nama || err.message || "Nama koneksi sudah dipakai.";
  if (err.code === "FOLDER_TIDAK_ADA") fields.folderId = fields.folderId || err.message || "Folder tidak ditemukan.";
  if (err.code === "KONEKSI_HOST_DITOLAK") fields.baseUrl = fields.baseUrl || err.message || "Alamat API ditolak.";
  if (err.code === "KONEKSI_PATH_DITOLAK" && !fields.pathDiizinkan && !fields.pathCek) {
    fields.pathDiizinkan = err.message || "Path tidak diizinkan untuk koneksi ini.";
  }
  if (!Object.keys(fields).length) fields.form = err.message || "Gagal menyimpan";
  return fields;
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="mt-3 grid min-w-0 gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {error ? <span className="text-sm text-bad">{error}</span> : null}
    </label>
  );
}

function TambahSheet({ folderId, folders, templates, onClose, onSaved }: { folderId: string; folders: Folder[]; templates: Template[]; onClose: () => void; onSaved: (item: Koneksi | null) => void | Promise<void> }) {
  const choices = templates.filter((item) => item.jenis !== "shopee");
  const [jenis, setJenis] = useState(() => choices.find((item) => item.aktif)?.jenis ?? "clickadu");
  const [nama, setNama] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [cara, setCara] = useState("header");
  const [namaParam, setNamaParam] = useState("");
  const [paths, setPaths] = useState("");
  const [pathCek, setPathCek] = useState("");
  const [kunci, setKunci] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginPath, setLoginPath] = useState("");
  const [folder, setFolder] = useState(folderId.startsWith("kunci:") || folderId.startsWith("masuk:") || folderId.startsWith("pindah:") || folderId === "tanpa" ? "" : folderId);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const ganti = folderId.startsWith("kunci:") ? folderId.slice(6) : "";
  const masuk = folderId.startsWith("masuk:") ? folderId.slice(6) : "";
  const pindah = folderId.startsWith("pindah:") ? folderId.slice(7) : "";
  const selected = choices.find((item) => item.jenis === jenis) ?? null;
  const lockedTpl = selected?.aktif ? selected.terkunci : null;
  const custom = jenis === "kustom";
  const loginMode = !ganti && !masuk && !pindah && (lockedTpl?.caraKunci === "login" || (custom && cara === "login"));

  function close() {
    setKunci("");
    setPassword("");
    setEmail("");
    onClose();
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    setFields({});
    const pathList = paths.split(/[\n,]/).map((part) => part.trim()).filter(Boolean);
    const credId = ganti || masuk;
    try {
      const result = credId
        ? await api(`/api/koneksi/${credId}`, { method: "PATCH", body: JSON.stringify(masuk ? { email, password } : { kunci }) })
        : pindah
          ? await api(`/api/koneksi/${pindah}`, { method: "PATCH", body: JSON.stringify({ folderId: folder || null }) })
          : await api("/api/koneksi", {
              method: "POST",
              body: JSON.stringify({
                nama,
                jenis,
                folderId: folder || null,
                ...(loginMode ? { email, password } : { kunci }),
                ...(custom
                  ? {
                      baseUrl,
                      caraKunci: cara,
                      namaParam: cara === "bearer" ? "Authorization" : namaParam,
                      pathDiizinkan: pathList,
                      ...(pathCek.trim() ? { pathCek: pathCek.trim() } : {}),
                      ...(cara === "login" ? { loginPath } : {}),
                    }
                  : {}),
              }),
            });
      if (!result.ok) {
        setFields(mapSaveError(result.body));
        setBusy(false);
        return;
      }
      setKunci("");
      setPassword("");
      setEmail("");
      await onSaved(savedItem(result.body));
      return;
    } catch {
      setFields({ form: "Gagal menyimpan" });
      setBusy(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => setArmed(true), 450);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const vv = window.visualViewport;
    const shell = shellRef.current;
    if (!vv || !shell) return;
    const sync = () => {
      const overlap = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      shell.style.paddingBottom = overlap ? `${overlap}px` : "";
    };
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
    };
  }, []);

  if (typeof document === "undefined") return null;

  const title = masuk ? "Ganti masuk" : ganti ? "Ganti kunci" : pindah ? "Pindah ke folder" : "Tambah koneksi";
  const node = (
    <div
      ref={shellRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tambah-koneksi-judul"
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[#21170f]/55 backdrop-blur-sm min-[960px]:items-stretch min-[960px]:justify-end"
      onClick={(event) => {
        if (!armed || event.target !== event.currentTarget) return;
        close();
      }}
    >
      <form className="flex max-h-[92dvh] w-full min-w-0 max-w-full flex-col rounded-t-[1.75rem] bg-surface shadow-2xl min-[960px]:h-full min-[960px]:max-h-none min-[960px]:max-w-md min-[960px]:rounded-none" onClick={(event) => event.stopPropagation()} onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <div className="px-5 pt-3 min-[960px]:pt-5">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line min-[960px]:hidden" />
          <div className="flex items-center justify-between gap-2 border-b border-line pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Pengaturan sumber</p>
            <h2 id="tambah-koneksi-judul" className="mt-1 min-w-0 truncate font-display text-2xl font-extrabold">{title}</h2>
          </div>
          <button type="button" className="tap shrink-0 border border-line bg-surface" onClick={close}>Tutup</button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-3">
          {fields.form ? <p className="rounded-xl bg-bad-bg px-3 py-2 text-sm text-bad">{fields.form}</p> : null}
          {!ganti && !masuk && !pindah ? (
            <div className="mt-3">
              <p className="text-sm font-medium">1. Pilih template</p>
              {choices.length === 0 ? <p className="mt-2 text-sm text-muted">Template belum bisa dimuat.</p> : null}
              <div className="mt-2 grid grid-cols-2 gap-2">
                {choices.map((item) => {
                  const off = !item.aktif;
                  const on = jenis === item.jenis;
                  return (
                    <button
                      key={item.jenis}
                      type="button"
                      disabled={off}
                      className={`tap min-w-0 border px-2 text-center whitespace-normal ${on ? "border-accent bg-accent text-white" : "border-line bg-surface"} disabled:bg-wait-bg disabled:text-wait disabled:opacity-100`}
                      onClick={() => { if (!off) setJenis(item.jenis); }}
                    >
                      <span className="block w-full">{item.label}</span>
                      {off ? <span className="block w-full text-[13px] font-normal">Tahap 2, belum aktif</span> : null}
                    </button>
                  );
                })}
              </div>
              {fields.jenis ? <p className="mt-1 text-sm text-bad">{fields.jenis}</p> : null}
            </div>
          ) : null}
          {!ganti && !masuk && !pindah ? <p className="mt-4 text-sm font-medium">2. Isi koneksi</p> : null}
          {!ganti && !masuk && !pindah ? (
            <Field label="Nama" error={fields.nama}>
              <input value={nama} onChange={(event) => setNama(event.target.value)} required maxLength={40} autoComplete="off" className="field" />
            </Field>
          ) : null}
          {!ganti && !masuk && !pindah && lockedTpl ? (
            <>
              <Field label="Alamat dasar">
                <input value={lockedTpl.baseUrl} readOnly className="field bg-bg font-mono" />
              </Field>
              <Field label="Cara kirim kunci">
                <input value={`${lockedTpl.caraKunci} · ${lockedTpl.namaParam}`} readOnly className="field bg-bg font-mono" />
              </Field>
              {lockedTpl.loginPath ? (
                <Field label="Path login">
                  <input value={lockedTpl.loginPath} readOnly className="field bg-bg font-mono" />
                </Field>
              ) : null}
            </>
          ) : null}
          {!ganti && !masuk && !pindah && custom ? (
            <>
              <Field label="Alamat dasar" error={fields.baseUrl}>
                <input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} required placeholder="https://" autoComplete="off" inputMode="url" className="field font-mono" />
              </Field>
              <Field label="Cara kirim kunci" error={fields.caraKunci}>
                <select value={cara} onChange={(event) => setCara(event.target.value)} className="field">
                  <option value="header">Header</option>
                  <option value="bearer">Bearer</option>
                  <option value="query">Query</option>
                  <option value="login">Login</option>
                </select>
              </Field>
              <Field label="Nama param" error={fields.namaParam}>
                <input value={cara === "bearer" ? "Authorization" : namaParam} onChange={(event) => setNamaParam(event.target.value)} readOnly={cara === "bearer"} required={cara !== "bearer"} autoComplete="off" placeholder={cara === "login" ? "X-Auth-Token" : "X-API-Key"} className="field font-mono" />
              </Field>
              {cara === "login" ? (
                <Field label="Path login" error={fields.loginPath}>
                  <input value={loginPath} onChange={(event) => setLoginPath(event.target.value)} required autoComplete="off" placeholder="/api/v1/auth" className="field font-mono" />
                </Field>
              ) : null}
              <Field label="Path yang diizinkan (opsional)" error={fields.pathDiizinkan}>
                <textarea value={paths} onChange={(event) => setPaths(event.target.value)} placeholder={"Kosong = semua path di host ini"} rows={3} className="field h-auto py-2 font-mono" />
              </Field>
              <Field label="Path cek (opsional)" error={fields.pathCek}>
                <input value={pathCek} onChange={(event) => setPathCek(event.target.value)} autoComplete="off" placeholder="/balance.json" className="field font-mono" />
              </Field>
            </>
          ) : null}
          {loginMode || masuk ? (
            <>
              <Field label="Email" error={fields.email}>
                <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required autoComplete="off" className="field" />
              </Field>
              <Field label="Kata sandi" error={fields.password}>
                <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required autoComplete="new-password" className="field" />
              </Field>
            </>
          ) : !pindah ? (
            <Field label="Kunci" error={fields.kunci}>
              <input value={kunci} onChange={(event) => setKunci(event.target.value)} type="password" required autoComplete="off" autoCorrect="off" spellCheck={false} className="field" />
            </Field>
          ) : null}
          {!ganti && !masuk ? (
            <Field label="Folder" error={fields.folderId}>
              <select value={folder} onChange={(event) => setFolder(event.target.value)} className="field">
                <option value="">Tanpa folder</option>
                {folders.map((folderRow) => <option key={folderRow.id} value={folderRow.id}>{folderRow.nama}</option>)}
              </select>
            </Field>
          ) : null}
        </div>
        <div className="border-t border-line bg-surface px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button type="submit" disabled={busy || (!ganti && !masuk && !pindah && !custom && !lockedTpl)} className="tap w-full justify-center bg-accent text-white disabled:opacity-60">{busy ? "Menyimpan…" : "Simpan"}</button>
        </div>
      </form>
    </div>
  );
  return createPortal(node, document.body);
}

export function LogPanel() {
  const [items, setItems] = useState<Array<{ waktu: string; koneksi: { nama: string }; hostPath: string; statusHttp: number | null; durasiMs: number | null; kodeError: string | null }>>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const result = await api("/api/log-panggilan?limit=50");
    setLoading(false);
    if (!result.ok) {
      setError(result.body?.error?.message ?? "Gagal memuat log.");
      return;
    }
    setError("");
    setItems(result.body.items ?? []);
  }

  useEffect(() => { void load(); }, []);
  return (
    <div className="min-w-0">
      <header className="mb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">Riwayat sistem</p>
        <h1 className="mt-1 text-[26px] font-extrabold">Log aktivitas</h1>
        <p className="mt-1 text-sm text-muted">Pantau panggilan API dan waktu respons terbaru.</p>
      </header>
      {loading ? (
        <div className="grid gap-3 min-[700px]:grid-cols-2" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="row-card h-28 animate-pulse bg-surface" />)}
        </div>
      ) : null}
      {error ? (
        <div className="mt-3 rounded-2xl bg-bad-bg px-3 py-3">
          <p className="text-sm text-bad">{error}</p>
          <button type="button" className="tap mt-2 border border-line bg-surface" onClick={() => void load()}>Coba lagi</button>
        </div>
      ) : null}
      {!loading && !error && items.length === 0 ? (
        <div className="row-card grid justify-items-center px-5 py-10 text-center">
          <div className="grid size-14 place-items-center rounded-2xl bg-[var(--color-warn-bg)] text-accent"><Activity size={24} aria-hidden /></div>
          <h2 className="mt-4 font-bold">Belum ada aktivitas</h2>
          <p className="mt-1 text-sm text-muted">Panggilan API akan tampil di sini setelah koneksi mulai digunakan.</p>
        </div>
      ) : null}
      {!loading && !error ? (
        <div className="grid min-w-0 gap-3 min-[960px]:hidden">
          {items.map((item, index) => (
            <article key={index} className="row-card min-w-0 overflow-hidden p-4">
              <div className="flex items-start gap-3">
                <div className={`grid size-10 shrink-0 place-items-center rounded-xl ${item.statusHttp && item.statusHttp < 400 ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad"}`}><Activity size={18} aria-hidden /></div>
                <div className="min-w-0 flex-1"><p className="truncate font-bold">{item.koneksi.nama}</p><p className="text-xs text-muted">{when(item.waktu)} WIB</p></div>
                <span className={`inline-flex min-h-[26px] items-center rounded-full px-2 text-[12px] font-bold ${item.statusHttp && item.statusHttp < 400 ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad"}`}>{item.statusHttp ?? "—"}</span>
              </div>
              <p className="mt-3 break-all rounded-xl bg-bg px-3 py-2 font-mono text-xs">{item.hostPath}</p>
              <p className="mt-2 text-sm">
                <span className="text-[13px] text-muted">{item.durasiMs ?? "—"} ms</span>
                {item.kodeError ? <span className="ml-2 text-[13px] text-bad">{item.kodeError}</span> : null}
              </p>
            </article>
          ))}
        </div>
      ) : null}
      {!loading && !error ? (
      <table className="mt-4 hidden w-full text-left text-sm min-[960px]:table">
        <thead><tr className="text-muted"><th>Waktu</th><th>Koneksi</th><th>Host + path</th><th>Status</th><th>Durasi</th><th>Kode</th></tr></thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={index} className="border-t border-line">
              <td className="py-2">{when(item.waktu)} WIB</td>
              <td>{item.koneksi.nama}</td>
              <td className="font-mono">{item.hostPath}</td>
              <td>{item.statusHttp ?? "—"}</td>
              <td>{item.durasiMs ?? "—"} ms</td>
              <td>{item.kodeError ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      ) : null}
    </div>
  );
}

type GalatBaris = {
  id?: string;
  refId?: string | null;
  waktu: string;
  namaKoneksi?: string;
  koneksi?: string;
  folder: string;
  aksi: string;
  endpoint: string;
  httpStatus: number | null;
  kode: string;
  pesan: string;
};

type MasalahAktif = { sumber: string; refId: string; namaKoneksi: string; folder: string; kode: string };

export function GalatPanel({ onChange, galatBaru = 0, onTandai }: { onChange?: () => void; galatBaru?: number; onTandai?: () => void }) {
  const [items, setItems] = useState<GalatBaris[]>([]);
  const [aktif, setAktif] = useState<MasalahAktif[]>([]);
  const [koneksiPilihan, setKoneksiPilihan] = useState<Array<{ id: string; nama: string }>>([]);
  const [kodePilihan, setKodePilihan] = useState<string[]>([]);
  const [koneksi, setKoneksi] = useState("");
  const [kode, setKode] = useState("");
  const [cari, setCari] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const result = await api("/api/galat", undefined, 25_000);
      setLoading(false);
      if (!result.ok || !result.body || !Array.isArray(result.body.items)) {
        setError(result.body?.error?.message ?? "Gagal memuat eror.");
        return;
      }
      setError("");
      const list = result.body.items as GalatBaris[];
      setItems(list);
      setAktif(Array.isArray(result.body.masalahAktif) ? (result.body.masalahAktif as MasalahAktif[]) : []);
      const pilihan = new Map<string, string>();
      for (const item of list) {
        const id = item.refId || item.namaKoneksi || item.koneksi || "";
        const nama = item.namaKoneksi || item.koneksi || id;
        if (id) pilihan.set(id, nama);
      }
      if (pilihan.size) setKoneksiPilihan([...pilihan].map(([id, nama]) => ({ id, nama })));
      setKodePilihan([...new Set(list.map((item) => item.kode).filter(Boolean))].sort());
      onChange?.();
    } catch {
      setLoading(false);
      setError("Gagal memuat eror.");
    }
  }

  useEffect(() => { void load(); }, []);

  const qGalat = cari.trim().toLowerCase();
  const tampil = items.filter((item) => {
    if (koneksi && item.refId !== koneksi && (item.namaKoneksi || item.koneksi) !== koneksi) return false;
    if (kode && item.kode !== kode) return false;
    if (!qGalat) return true;
    return `${item.namaKoneksi ?? ""} ${item.koneksi ?? ""} ${item.kode} ${item.pesan}`.toLowerCase().includes(qGalat);
  });

  return (
    <div className="min-w-0">
      <header className="mb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">Pusat masalah</p>
        <h1 className="mt-1 text-[26px] font-extrabold">Eror dan peringatan</h1>
        <p className="mt-1 text-sm text-muted">Tinjau masalah API terbaru tanpa menampilkan isi kunci.</p>
      </header>
      {galatBaru > 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-bad/15 bg-bad-bg p-3.5">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-bad"><AlertCircle size={19} aria-hidden /></div>
          <p className="min-w-0 flex-1 text-sm font-bold text-bad">{galatBaru} eror baru belum dilihat</p>
          <button type="button" className="padat border border-line bg-surface" onClick={() => onTandai?.()}>Tandai</button>
        </div>
      ) : null}
      <form className="mt-3 grid gap-2 min-[960px]:grid-cols-[1fr_1fr_auto]" onSubmit={(event) => { event.preventDefault(); void load(); }}>
        <select value={koneksi} onChange={(event) => setKoneksi(event.target.value)} className="field" aria-label="Filter koneksi">
          <option value="">Semua koneksi</option>
          {koneksiPilihan.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
        </select>
        <select value={kode} onChange={(event) => setKode(event.target.value)} className="field" aria-label="Filter kode">
          <option value="">Semua kode</option>
          {kodePilihan.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <button className="tap bg-accent text-accent-ink" disabled={loading}>{loading ? "Memuat…" : "Muat ulang"}</button>
      </form>
      <input value={cari} onChange={(event) => setCari(event.target.value)} placeholder="Cari akun atau pesan" className="field mt-2" aria-label="Cari eror" />
      {error ? (
        <div className="mt-3 rounded-xl bg-bad-bg px-3 py-3">
          <p className="text-sm text-bad">{error}</p>
          <button type="button" className="tap mt-2 border border-line bg-surface" onClick={() => void load()}>Muat ulang</button>
        </div>
      ) : null}
      {loading ? (
        <div className="mt-4 grid gap-3" aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => <div key={i} className="row-card h-20 animate-pulse" />)}
        </div>
      ) : null}
      {!loading && !error && aktif.length > 0 ? (
        <section className="mt-4">
          <h2 className="text-base font-semibold">Masalah aktif</h2>
          <div className="mt-4 grid gap-4 min-[960px]:grid-cols-2">
            {aktif.map((item) => (
              <article key={`${item.sumber}-${item.refId}`} className="row-card min-w-0 p-4">
                <p className="font-semibold">{item.namaKoneksi}</p>
                <p className="text-[13px] text-muted">{item.folder} · {item.sumber}</p>
                <p className="mt-1 font-mono text-[13px] text-warn">{item.kode}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {!loading && !error && tampil.length === 0 ? (
        <div className="row-card mt-4 grid justify-items-center px-5 py-9 text-center">
          <div className="grid size-14 place-items-center rounded-2xl bg-ok-bg text-ok"><Wifi size={24} aria-hidden /></div>
          <h2 className="mt-4 font-bold">Semua terlihat aman</h2>
          <p className="mt-1 text-sm text-muted">Tidak ada eror yang cocok dengan saringan ini.</p>
        </div>
      ) : null}
      {!loading && !error && tampil.length > 0 ? (
        <>
          <div className="mt-4 grid min-w-0 gap-4 min-[960px]:hidden">
            {tampil.map((item, index) => (
              <article key={`${item.id ?? item.waktu}-${item.kode}-${index}`} className="row-card min-w-0 p-4">
                <p className="text-[13px] text-muted">{when(item.waktu)} WIB</p>
                <p className="font-semibold">{item.namaKoneksi || item.koneksi}</p>
                <p className="text-[13px] text-muted">{item.folder} · {item.aksi}</p>
                <p className="break-all font-mono text-[13px]">{item.endpoint}</p>
                <p className="mt-1 text-sm">
                  <span className="inline-flex min-h-[26px] items-center rounded-full bg-bad-bg px-2 text-[13px] font-semibold text-bad">{item.httpStatus ?? "—"}</span>
                  <span className="ml-2 font-mono text-[13px]">{item.kode}</span>
                </p>
                <p className="text-sm">{item.pesan}</p>
              </article>
            ))}
          </div>
          <div className="mt-4 hidden max-w-full overflow-x-auto rounded-2xl bg-surface min-[960px]:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="text-muted">
                  <th className="p-3">Waktu</th>
                  <th>Koneksi</th>
                  <th>Folder</th>
                  <th>Aksi</th>
                  <th>Endpoint</th>
                  <th>HTTP</th>
                  <th>Kode</th>
                  <th>Pesan</th>
                </tr>
              </thead>
              <tbody>
                {tampil.map((item, index) => (
                  <tr key={`${item.id ?? item.waktu}-${item.kode}-${index}`} className="border-t border-line">
                    <td className="p-3 whitespace-nowrap">{when(item.waktu)} WIB</td>
                    <td>{item.namaKoneksi || item.koneksi}</td>
                    <td>{item.folder}</td>
                    <td>{item.aksi}</td>
                    <td className="font-mono text-[13px]">{item.endpoint}</td>
                    <td>{item.httpStatus ?? "—"}</td>
                    <td className="font-mono text-[13px]">{item.kode}</td>
                    <td>{item.pesan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}

type SaldoItem = { koneksi: string; jenis: string; saldo: number | null; kodeMataUang: string | null; asumsi: boolean; ditarikAt: string | null; galat?: string | null };
type RingkasItem = { grup: string; tayangan: number; klik: number; konversi: number; biaya: number; kode: string };

function todayWib() {
  const p = pecahWib(new Date());
  return p ? `${p.yy}-${p.mm}-${p.dd}` : "";
}

function teksJadwal(aktif: boolean, jam: number, setiap: 1 | 3 | 7) {
  if (!aktif) return "Jadwal tersimpan, tapi sedang mati.";
  const ulang = setiap === 7 ? "setiap 7 hari" : setiap === 3 ? "setiap 3 hari" : "setiap hari";
  const rentang = setiap === 1 ? "tanggal kemarin" : `${setiap} hari terakhir`;
  return `Aktif pukul ${String(jam).padStart(2, "0")}:00 WIB, ${ulang}. Menarik ${rentang}.`;
}

export function TarikDataPanel({ accounts, akunSiap = false, akunGagal = false, onLabel, onTampilkan }: { accounts: AkunKartu[]; akunSiap?: boolean; akunGagal?: boolean; onLabel?: (id: string, label: string) => Promise<string>; onTampilkan?: (dari: string, sampai: string) => void }) {
  const iklan = useRef<() => Promise<void>>(async () => {});
  const afil = useRef<() => Promise<void>>(async () => {});
  const shopee = useRef<() => Promise<void>>(async () => {});
  const bacaIklan = useRef<() => string[]>(() => []);
  const bacaAfil = useRef<() => string[]>(() => []);
  const bacaShopee = useRef<() => { akun: string[]; laporan: Array<"pesanan" | "klik"> }>(() => ({ akun: [], laporan: ["pesanan", "klik"] }));
  const [sibuk, setSibuk] = useState(false);
  const [jadwalSibuk, setJadwalSibuk] = useState(false);
  const [jadwalPesan, setJadwalPesan] = useState("");
  const [jadwalAktif, setJadwalAktif] = useState(true);
  const [jadwalJam, setJadwalJam] = useState(6);
  const [jadwalSetiap, setJadwalSetiap] = useState<1 | 3 | 7>(1);
  const [jadwalAda, setJadwalAda] = useState(false);
  const hari = kemarinWib();
  const [dari, setDari] = useState(hari);
  const [sampai, setSampai] = useState(hari);
  const [warna, setWarna] = useState(WARNA_AWAL);
  const [nama, setNama] = useState(NAMA_AWAL);
  const tanggal = { dari, sampai };

  useEffect(() => {
    setWarna(bacaWarna());
    setNama(bacaNama());
    void jadwalTarikBaca().then((result) => {
      if (!result.ok || !result.item) return;
      setJadwalAda(true);
      setJadwalAktif(result.item.aktif);
      if (typeof result.item.jam === "number") setJadwalJam(result.item.jam);
      if (result.item.setiap === 3 || result.item.setiap === 7) setJadwalSetiap(result.item.setiap);
      setJadwalPesan(teksJadwal(result.item.aktif, result.item.jam ?? 6, result.item.setiap === 3 || result.item.setiap === 7 ? result.item.setiap : 1));
    });
  }, []);

  function ubahWarna(grup: keyof typeof WARNA_AWAL, next: string) {
    setWarna((now) => {
      const semua = { ...now, [grup]: next };
      simpanWarna(semua);
      return semua;
    });
  }

  function ubahNama(grup: keyof typeof NAMA_AWAL, next: string) {
    setNama((now) => {
      const semua = { ...now, [grup]: next };
      simpanNamaGrup(semua);
      return semua;
    });
  }

  async function semua() {
    setSibuk(true);
    try {
      await Promise.all([
        shopee.current(),
        (async () => {
          await iklan.current();
          await afil.current();
        })(),
      ]);
    } finally {
      setSibuk(false);
    }
  }

  async function simpanJadwal() {
    setJadwalSibuk(true);
    setJadwalPesan("");
    const shop = bacaShopee.current();
    const result = await jadwalTarikSimpan({ data: {
      aktif: jadwalAktif,
      jam: jadwalJam,
      setiap: jadwalSetiap,
      pengiklan: bacaIklan.current(),
      affiliate: bacaAfil.current(),
      shopee: shop.akun,
      laporan: shop.laporan,
    } });
    setJadwalSibuk(false);
    if (!result.ok) {
      setJadwalPesan(result.error.message);
      return;
    }
    setJadwalAda(true);
    setJadwalPesan(teksJadwal(jadwalAktif, jadwalJam, jadwalSetiap));
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-1.5">
        <div className="min-w-0 flex-1">
          <RentangTanggal dari={dari} sampai={sampai} onChange={(nextDari, nextSampai) => { setDari(nextDari); setSampai(nextSampai); }} />
        </div>
        <button type="button" className="padat shrink-0 bg-accent px-2 text-accent-ink disabled:opacity-60" disabled={sibuk || !dari || !sampai || dari > sampai} onClick={() => void semua()}>
          {sibuk ? "…" : "Tarik"}
        </button>
        <button type="button" className="padat shrink-0 border border-line bg-surface px-2" disabled={!dari || !sampai || dari > sampai} onClick={() => onTampilkan?.(dari, sampai)}>Tampil</button>
      </div>
      <section className="row-card grid gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Jadwal tarik otomatis</h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={jadwalAktif} onChange={(event) => setJadwalAktif(event.target.checked)} />
            Aktif
          </label>
        </div>
        <p className="text-[13px] text-muted">Centang dulu yang mau ditarik. Jadwal hanya menarik pilihan yang disimpan.</p>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-[12px] text-muted">
            Jam WIB
            <select value={jadwalJam} onChange={(event) => setJadwalJam(Number(event.target.value))} className="field field-padat mt-1 w-full" aria-label="Jam jadwal">
              {Array.from({ length: 24 }, (_, jam) => <option key={jam} value={jam}>{String(jam).padStart(2, "0")}:00</option>)}
            </select>
          </label>
          <label className="text-[12px] text-muted">
            Ulang
            <select value={jadwalSetiap} onChange={(event) => setJadwalSetiap(Number(event.target.value) === 7 ? 7 : Number(event.target.value) === 3 ? 3 : 1)} className="field field-padat mt-1 w-full" aria-label="Jangka jadwal">
              <option value={1}>Harian</option>
              <option value={3}>3 hari</option>
              <option value={7}>7 hari</option>
            </select>
          </label>
        </div>
        <button type="button" className="padat w-full border border-line bg-surface" disabled={jadwalSibuk} onClick={() => void simpanJadwal()}>{jadwalSibuk ? "Menyimpan…" : jadwalAda ? "Perbarui jadwal" : "Simpan jadwal"}</button>
        {jadwalPesan ? <p className="text-[13px] text-muted">{jadwalPesan}</p> : null}
      </section>
      <TarikIklanBar onSiap={(jalan) => { iklan.current = jalan; }} onBaca={(baca) => { bacaIklan.current = baca; }} onTampilkan={onTampilkan} tanggal={tanggal} nama={nama.pengiklan} onNama={(next) => ubahNama("pengiklan", next)} warna={warna.pengiklan} onWarna={(next) => ubahWarna("pengiklan", next)} />
      <TarikAfiliasiBar onSiap={(jalan) => { afil.current = jalan; }} onBaca={(baca) => { bacaAfil.current = baca; }} onTampilkan={onTampilkan} tanggal={tanggal} nama={nama.affiliate} onNama={(next) => ubahNama("affiliate", next)} warna={warna.affiliate} onWarna={(next) => ubahWarna("affiliate", next)} />
      <TarikSemuaBar accounts={accounts} akunSiap={akunSiap} akunGagal={akunGagal} onLabel={onLabel} onSiap={(jalan) => { shopee.current = jalan; }} onBaca={(baca) => { bacaShopee.current = baca; }} onTampilkan={onTampilkan} tanggal={tanggal} nama={nama.shopee} onNama={(next) => ubahNama("shopee", next)} warna={warna.shopee} onWarna={(next) => ubahWarna("shopee", next)} />
    </div>
  );
}

function MenuDua({ label, sibuk, terbuka, onBuka, onPilih }: { label: string; sibuk?: boolean; terbuka: boolean; onBuka: () => void; onPilih: (jenis: "pesanan" | "klik") => void }) {
  return (
    <div className="relative">
      <button type="button" className="padat border border-line bg-surface" disabled={sibuk} onClick={onBuka}>{sibuk ? "…" : label}</button>
      {terbuka ? (
        <div className="absolute left-0 z-20 mt-1 w-28 overflow-hidden rounded-lg border border-line bg-white shadow-sm">
          <button type="button" className="block w-full px-3 py-2 text-left text-sm" onClick={() => onPilih("pesanan")}>Pesanan</button>
          <button type="button" className="block w-full border-t border-line px-3 py-2 text-left text-sm" onClick={() => onPilih("klik")}>Klik</button>
        </div>
      ) : null}
    </div>
  );
}

export function DataIklan({ rentang }: { rentang?: { dari: string; sampai: string; n: number } | null }) {
  const hariAwal = kemarinWib();
  const [dariSemua, setDariSemua] = useState(hariAwal);
  const [sampaiSemua, setSampaiSemua] = useState(hariAwal);
  const [dariIklan, setDariIklan] = useState(hariAwal);
  const [sampaiIklan, setSampaiIklan] = useState(hariAwal);
  const [dariShopee, setDariShopee] = useState(hariAwal);
  const [sampaiShopee, setSampaiShopee] = useState(hariAwal);
  const [dariEco, setDariEco] = useState(hariAwal);
  const [sampaiEco, setSampaiEco] = useState(hariAwal);
  const [koneksi, setKoneksi] = useState("");
  const [options, setOptions] = useState<Koneksi[]>([]);
  const [saldo, setSaldo] = useState<SaldoItem[]>([]);
  const [items, setItems] = useState<RingkasItem[]>([]);
  const [total, setTotal] = useState<{ tayangan: number; klik: number; konversi: number; biaya: number; kodeMataUang: string; cpa: number | null } | null>(null);
  const [afiliasi, setAfiliasi] = useState<Array<{ accountId: string; label: string; klik: number | null; pesanan: number; komisiKotorIdr: number }>>([]);
  const [eco, setEco] = useState<Array<{ nama: string; pesanan: number; pendapatan: number; kode: string }>>([]);
  const [muatSaldo, setMuatSaldo] = useState(true);
  const [muatIklan, setMuatIklan] = useState(false);
  const [muatShopee, setMuatShopee] = useState(false);
  const [muatEco, setMuatEco] = useState(false);
  const [hapusPesan, setHapusPesan] = useState("");
  const [error, setError] = useState("");
  const [cariAkun, setCariAkun] = useState("");
  const [sinkronSibuk, setSinkronSibuk] = useState(false);
  const [tarikSibuk, setTarikSibuk] = useState(false);
  const [tarikPesan, setTarikPesan] = useState("");
  const [menitSinkron, setMenitSinkron] = useState(0);
  const [unduhSibuk, setUnduhSibuk] = useState("");
  const [unduhPesan, setUnduhPesan] = useState("");
  const [menuAksi, setMenuAksi] = useState("");
  const [bagian, setBagian] = useState("");
  const [detail, setDetail] = useState<{ jenis: "pesanan" | "klik"; akun: string; label: string } | null>(null);
  const [baris, setBaris] = useState<Array<Record<string, unknown>>>([]);
  const [kursor, setKursor] = useState<string | null>(null);
  const [muatBaris, setMuatBaris] = useState(false);
  const [barisPesan, setBarisPesan] = useState("");

  async function ambilSaldo() {
    const saldoRes = await iklanSaldo();
    setMuatSaldo(false);
    if (!saldoRes.ok) {
      setError(saldoRes.error.message);
      return;
    }
    setSaldo(saldoRes.items ?? []);
  }

  async function muatPengiklan(nextDari = dariIklan, nextSampai = sampaiIklan, nextKoneksi = koneksi) {
    setMuatIklan(true);
    const ringkas = await iklanRingkas({ data: { dari: nextDari, sampai: nextSampai, grupBy: "koneksi", koneksi: nextKoneksi || undefined } });
    setMuatIklan(false);
    if (!ringkas.ok) {
      setError(ringkas.error.message);
      setItems([]);
      setTotal(null);
      return;
    }
    setItems((ringkas.items ?? []) as RingkasItem[]);
    setTotal(ringkas.total as { tayangan: number; klik: number; konversi: number; biaya: number; kodeMataUang: string; cpa: number | null });
  }

  async function muatAfiliasi(nextDari = dariShopee, nextSampai = sampaiShopee) {
    setMuatShopee(true);
    const afil = await dataRingkas({ data: { dari: nextDari, sampai: nextSampai } });
    setMuatShopee(false);
    if (!afil.ok) {
      setAfiliasi([]);
      return;
    }
    setAfiliasi((afil.perAkun ?? []).map((row) => ({
      accountId: row.accountId,
      label: row.label,
      klik: row.klik,
      pesanan: row.pesanan,
      komisiKotorIdr: row.komisiKotorIdr,
    })));
  }

  async function muatPihak(nextDari = dariEco, nextSampai = sampaiEco) {
    setMuatEco(true);
    const pihak = await afiliasiRingkas({ data: { dari: nextDari, sampai: nextSampai } });
    setMuatEco(false);
    setEco(pihak.ok ? pihak.items ?? [] : []);
  }

  async function sinkron() {
    setSinkronSibuk(true);
    setError("");
    const result = await iklanSinkron();
    setSinkronSibuk(false);
    setMuatSaldo(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setSaldo(result.items ?? []);
  }

  async function tungguIklan(id: string) {
    for (let i = 0; i < 80; i += 1) {
      const view = await iklanTarikStatus({ data: id });
      if (!view.ok || (view.status !== "antri" && view.status !== "jalan")) return;
      await new Promise((resolve) => setTimeout(resolve, 2500));
    }
  }

  async function tarikSemuaCepat() {
    if (tarikSibuk || !dariSemua || !sampaiSemua || dariSemua > sampaiSemua) return;
    const dari = dariSemua;
    const sampai = sampaiSemua;
    setTarikSibuk(true);
    setTarikPesan("");
    setError("");
    const shop = tarikSemua({ data: { akun: "semua", dari, sampai, laporan: ["pesanan", "klik"] } });
    const iklan = await iklanTarik({ data: { sumber: "semua", dari, sampai } });
    if (!iklan.ok) {
      setTarikSibuk(false);
      setTarikPesan(iklan.error.message);
      return;
    }
    if (iklan.jobId) await tungguIklan(iklan.jobId);
    const eco = await afiliasiTarik({ data: { dari, sampai } });
    if (eco.ok && eco.jobId) await tungguIklan(eco.jobId);
    const shopRes = await shop;
    let pesan = "";
    if (!eco.ok) pesan = eco.error.message;
    if (!shopRes.ok) pesan = shopRes.error.message;
    else if (shopRes.status === "jalan" || shopRes.status === "antri") {
      const ids = shopRes.jobIds?.length ? shopRes.jobIds : shopRes.jobId ? [shopRes.jobId] : [];
      for (let i = 0; i < 80 && ids.length; i += 1) {
        const view = await tarikSemuaStatus({ data: ids.length > 1 ? { jobIds: ids } : ids[0]! });
        if (!view.ok || (view.status !== "jalan" && view.status !== "antri")) break;
        await new Promise((resolve) => setTimeout(resolve, 2500));
      }
    }
    setTarikSibuk(false);
    setTarikPesan(pesan || "Tarikan selesai.");
    terapkanSemua(dari, sampai);
  }

  async function lihatBaris(jenis: "pesanan" | "klik", akun = "", label = "Semua", lanjut = false) {
    if (!dariShopee || !sampaiShopee) return;
    if (!lanjut && detail?.jenis === jenis && detail.akun === akun) {
      setDetail(null);
      setBaris([]);
      setKursor(null);
      return;
    }
    setMuatBaris(true);
    setBarisPesan("");
    if (!lanjut) {
      setDetail({ jenis, akun, label });
      setBaris([]);
    }
    const result = await barisLihat({ data: { jenis, dari: dariShopee, sampai: sampaiShopee, akun: akun || undefined, cursor: lanjut ? kursor ?? undefined : undefined } });
    setMuatBaris(false);
    if (!result.ok) {
      setBarisPesan(result.error.message);
      return;
    }
    const items = (result.items ?? []) as Array<Record<string, unknown>>;
    setBaris((now) => (lanjut ? [...now, ...items] : items));
    setKursor(result.nextCursor ?? null);
  }

  async function ubahMenit(next: number) {
    setMenitSinkron(next);
    const result = await modalSinkronSimpan({ data: { menit: next } });
    if (!result.ok) setError(result.error.message);
  }

  async function unduhExcel(jenis: "pesanan" | "klik", akun?: string, label?: string) {
    if (!dariShopee || !sampaiShopee || unduhSibuk) return;
    const kunci = `${jenis}:${akun || "semua"}`;
    setUnduhSibuk(kunci);
    setUnduhPesan("");
    const nama = (label || "semua").replace(/[^\w.-]+/g, "-").slice(0, 40);
    try {
      const result = await api("/api/ekspor", {
        method: "POST",
        body: JSON.stringify({ jenis, format: "xlsx", dari: dariShopee, sampai: sampaiShopee, akun: akun || undefined }),
      });
      const body = result.body as { url?: string; error?: { message?: string } } | null;
      if (!result.ok || !body?.url) {
        setUnduhPesan(body?.error?.message ?? "Unduhan gagal");
        return;
      }
      await simpanBerkas(body.url, `shopee-${nama}-${jenis}.xlsx`);
    } catch {
      setUnduhPesan("Unduhan gagal");
    } finally {
      setUnduhSibuk("");
    }
  }

  function terapkanSemua(nextDari: string, nextSampai: string) {
    setDariSemua(nextDari);
    setSampaiSemua(nextSampai);
    setDariIklan(nextDari);
    setSampaiIklan(nextSampai);
    setDariShopee(nextDari);
    setSampaiShopee(nextSampai);
    setDariEco(nextDari);
    setSampaiEco(nextSampai);
  }

  async function hapusTanggal() {
    if (!dariSemua || !sampaiSemua || dariSemua > sampaiSemua) return;
    const sasaran = bagian === "shopee" || bagian === "pengiklan" || bagian === "affiliate" ? bagian : "semua";
    const nama = sasaran === "shopee" ? "Affiliate Shopee" : sasaran === "pengiklan" ? "pengiklan" : sasaran === "affiliate" ? "Ecomobi" : "semua laporan";
    const teks = dariSemua === sampaiSemua ? dariSemua : `${dariSemua} sampai ${sampaiSemua}`;
    if (!window.confirm(`Hapus data ${nama} tanggal ${teks}? Angka di statistik tanggal itu hilang.`)) return;
    setHapusPesan("");
    const result = await hapusDataTanggal({ data: { dari: dariSemua, sampai: sampaiSemua, bagian: sasaran } });
    if (!result.ok) {
      setHapusPesan(result.error.message);
      return;
    }
    setHapusPesan(`Data ${nama} tanggal ${teks} sudah dihapus.`);
    void muatPengiklan(dariIklan, sampaiIklan, koneksi);
    void muatAfiliasi(dariShopee, sampaiShopee);
    void muatPihak(dariEco, sampaiEco);
  }

  useEffect(() => {
    const hari = rentang?.dari || kemarinWib();
    const akhir = rentang?.sampai || hari;
    setDariSemua(hari);
    setSampaiSemua(akhir);
    setDariIklan(hari);
    setSampaiIklan(akhir);
    setDariShopee(hari);
    setSampaiShopee(akhir);
    setDariEco(hari);
    setSampaiEco(akhir);
    void api("/api/koneksi").then((result) => {
      if (result.ok) setOptions(result.body.items ?? []);
    });
    void ambilSaldo();
    void muatPengiklan(hari, akhir, "");
    void muatAfiliasi(hari, akhir);
    void muatPihak(hari, akhir);
    void bersihkanRetensi().catch(() => undefined);
    void modalSinkronBaca().then((result) => {
      if (result.ok) setMenitSinkron(result.menit);
    });
  }, [rentang?.n]);

  useEffect(() => {
    if (!dariIklan || !sampaiIklan || dariIklan > sampaiIklan) return;
    void muatPengiklan(dariIklan, sampaiIklan, koneksi);
  }, [dariIklan, sampaiIklan, koneksi]);

  useEffect(() => {
    if (!dariShopee || !sampaiShopee || dariShopee > sampaiShopee) return;
    void muatAfiliasi(dariShopee, sampaiShopee);
  }, [dariShopee, sampaiShopee]);

  useEffect(() => {
    if (!dariEco || !sampaiEco || dariEco > sampaiEco) return;
    void muatPihak(dariEco, sampaiEco);
  }, [dariEco, sampaiEco]);

  useEffect(() => {
    if (!menitSinkron) return;
    const id = window.setInterval(() => { void sinkron(); }, menitSinkron * 60_000);
    return () => window.clearInterval(id);
  }, [menitSinkron]);

  const warna = bacaWarna();
  const namaGrup = bacaNama();
  const biaya = total ? uang(total.biaya, total.kodeMataUang) : null;
  const qAkun = cariAkun.trim().toLowerCase();
  const saldoTampil = saldo.filter((item) => !qAkun || item.koneksi.toLowerCase().includes(qAkun));
  const opsiLaporan = options.filter((item) => !qAkun || item.nama.toLowerCase().includes(qAkun));
  const pakaiTampil = items.filter((item) => !qAkun || item.grup.toLowerCase().includes(qAkun));
  const afilTampil = afiliasi.filter((item) => !qAkun || item.label.toLowerCase().includes(qAkun));

  const KOLOM_PESANAN = ["tanggal", "akun", "orderId", "nama", "qty", "harga", "total", "komisiBersih", "status", "tagLink1"] as const;
  const KOLOM_KLIK = ["tanggal", "waktu", "akun", "clickId", "tagLink1", "tagLink2", "tagLink3"] as const;
  const JUDUL_KOLOM: Record<string, string> = {
    tanggal: "Tanggal", akun: "Akun", orderId: "Order", nama: "Nama", qty: "Qty", harga: "Harga", total: "Total",
    komisiBersih: "Komisi bersih", status: "Status", tagLink1: "Tag 1", waktu: "Waktu", clickId: "Click id", tagLink2: "Tag 2", tagLink3: "Tag 3",
  };
  const ANGKA_KOLOM = new Set(["qty", "harga", "total", "komisiBersih"]);

  function teksSel(kunci: string, row: Record<string, unknown>): string {
    const raw = row[kunci];
    if (raw == null || raw === "") return "";
    if (kunci === "waktu") return formatWibPenuh(String(raw));
    if (ANGKA_KOLOM.has(kunci)) {
      const n = Number(raw);
      if (!Number.isFinite(n)) return String(raw);
      return kunci === "qty" ? angkaId(n) : uang(n).text;
    }
    return String(raw);
  }

  return (
    <section className="mb-3 min-w-0 max-w-full">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-[1.4]">
          <RentangTanggal dari={dariSemua} sampai={sampaiSemua} onChange={terapkanSemua} />
        </div>
        <button type="button" className="padat shrink-0 border border-bad text-bad" disabled={!dariSemua || !sampaiSemua || dariSemua > sampaiSemua} onClick={() => void hapusTanggal()}>Hapus</button>
        <input value={cariAkun} onChange={(event) => setCariAkun(event.target.value)} placeholder="Cari akun" className="field field-padat min-w-0 flex-1" aria-label="Cari akun" />
      </div>
      <p className="mt-1 text-[11px] text-muted">Data disimpan 14 hari terakhir.</p>
      {hapusPesan ? <p className="mt-1 text-[13px] text-muted">{hapusPesan}</p> : null}
      <div className="mt-2 flex flex-wrap gap-1.5" role="toolbar" aria-label="Bagian statistik">
        {([
          ["saldo", "Saldo"],
          ["pengiklan", namaGrup.pengiklan],
          ["shopee", namaGrup.shopee],
          ["affiliate", namaGrup.affiliate],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`padat ${bagian === id ? "bg-accent text-accent-ink" : "border border-line bg-surface"}`}
            aria-pressed={bagian === id}
            onClick={() => setBagian((now) => (now === id ? "" : id))}
          >
            {label}
          </button>
        ))}
      </div>
      {bagian === "saldo" ? <div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className="padat border border-line bg-surface" disabled={sinkronSibuk} onClick={() => void sinkron()}>{sinkronSibuk ? "Menyinkron…" : "Sinkron"}</button>
        <select value={menitSinkron} onChange={(event) => void ubahMenit(Number(event.target.value))} className="pilih-padat" aria-label="Durasi sinkron otomatis">
          <option value={0}>Otomatis mati</option>
          <option value={15}>Tiap 15 menit</option>
          <option value={30}>Tiap 30 menit</option>
          <option value={60}>Tiap 1 jam</option>
          <option value={180}>Tiap 3 jam</option>
          <option value={360}>Tiap 6 jam</option>
          <option value={720}>Tiap 12 jam</option>
          <option value={1440}>Tiap 24 jam</option>
        </select>
        <button type="button" className="padat bg-accent text-accent-ink disabled:opacity-60" disabled={tarikSibuk || !dariSemua || dariSemua > sampaiSemua} onClick={() => void tarikSemuaCepat()}>{tarikSibuk ? "Menarik…" : "Tarik semua"}</button>
      </div>
      {tarikPesan ? <p className="mt-2 text-[13px] text-muted">{tarikPesan}</p> : null}
      {error ? (
        <div className="mt-2 rounded-xl bg-bad-bg px-3 py-2">
          <p className="text-sm text-bad">{error}</p>
          <button type="button" className="padat mt-2 border border-line bg-surface" onClick={() => void ambilSaldo()}>Coba lagi</button>
        </div>
      ) : null}
      {muatSaldo ? (
        <div className="mt-2 grid grid-cols-2 gap-2" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-surface" />)}
        </div>
      ) : null}
      {!muatSaldo && saldo.length === 0 ? <p className="mt-2 text-sm text-muted">Belum ada saldo.</p> : null}
      {!muatSaldo && qAkun && saldo.length > 0 && saldoTampil.length === 0 ? <p className="mt-2 text-sm text-muted">Tidak ada yang cocok.</p> : null}
      {!muatSaldo && saldoTampil.length > 0 ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {saldoTampil.map((item) => {
            const shown = uang(item.saldo, item.kodeMataUang);
            const asumsi = item.asumsi || item.jenis === "adsterra";
            return (
              <article key={item.koneksi} className="row-card min-w-0 px-3 py-2">
                <p className="truncate text-[13px] text-muted">{item.koneksi}</p>
                <p className={`nums truncate text-base font-semibold ${shown.neg ? "text-warn" : ""}`}>{shown.text}</p>
                <p className="truncate text-[11px] text-muted">
                  {item.ditarikAt ? when(item.ditarikAt) : "—"}
                  {asumsi ? " · asumsi" : ""}
                </p>
                {item.galat ? <p className="truncate text-[11px] text-bad">{item.galat}</p> : null}
              </article>
            );
          })}
        </div>
      ) : null}
      </div> : null}

      {bagian === "pengiklan" ? <section className="mt-3 rounded-xl border-2 p-3" style={{ borderColor: warna.pengiklan, background: `${warna.pengiklan}14` }}>
        <div>
        <div className="mt-2">
          <RentangTanggal dari={dariIklan} sampai={sampaiIklan} onChange={(nextDari, nextSampai) => { setDariIklan(nextDari); setSampaiIklan(nextSampai); }} />
        </div>
        <select value={koneksi} onChange={(event) => setKoneksi(event.target.value)} className="field field-padat mt-2 min-w-0" aria-label="Koneksi">
          <option value="">Semua koneksi</option>
          {opsiLaporan.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
        </select>
        {muatIklan ? <p className="mt-2 text-sm text-muted">Memuat data tersimpan…</p> : null}
        {!muatIklan && biaya ? (
          <p className="mt-2 text-[13px] text-muted">
            Total <span className={biaya.neg ? "font-semibold text-warn" : "font-semibold text-ink"}>{biaya.text}</span>
            {" · "}{angkaId(total?.tayangan ?? 0)} tayangan · {angkaId(total?.klik ?? 0)} klik
          </p>
        ) : null}
        {!muatIklan && pakaiTampil.length === 0 ? <p className="mt-2 text-sm text-muted">Belum ada pemakaian tersimpan di tanggal ini.</p> : null}
        {pakaiTampil.length > 0 ? (
          <div className="mt-2 grid gap-2">
            {pakaiTampil.map((item) => {
              const cost = uang(Number(item.biaya), item.kode);
              return (
                <article key={item.grup} className="row-card flex items-center justify-between gap-2 bg-white px-3 py-2 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{item.grup}</p>
                    <p className="text-[13px] text-muted">{angkaId(Number(item.tayangan))} tayangan · {angkaId(Number(item.klik))} klik</p>
                  </div>
                  <p className={`nums shrink-0 font-semibold ${cost.neg ? "text-warn" : ""}`}>{cost.text}</p>
                </article>
              );
            })}
          </div>
        ) : null}
        </div>
      </section> : null}

      {bagian === "shopee" ? <section className="mt-3 rounded-xl border-2 p-3" style={{ borderColor: warna.shopee, background: `${warna.shopee}14` }}>
        <div>
        <div className="mt-2">
          <RentangTanggal dari={dariShopee} sampai={sampaiShopee} onChange={(nextDari, nextSampai) => { setDariShopee(nextDari); setSampaiShopee(nextSampai); }} />
        </div>
        {muatShopee ? <p className="mt-2 text-sm text-muted">Memuat data tersimpan…</p> : null}
        {!muatShopee && afilTampil.length === 0 ? <p className="mt-2 text-sm text-muted">Belum ada ringkasan di tanggal ini.</p> : null}
        {afilTampil.length > 0 ? (
        <div className="mt-2 grid gap-2">
          {afilTampil.map((item) => (
            <article key={item.accountId} className="row-card grid gap-1 bg-white px-3 py-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{item.label}</p>
                  <p className="text-[13px] text-muted">{angkaId(item.pesanan)} pesanan · {item.klik == null ? "—" : angkaId(item.klik)} klik</p>
                </div>
                <p className="nums shrink-0 font-semibold">{uang(item.komisiKotorIdr).text}</p>
              </div>
              <div className="flex gap-1.5">
                <MenuDua label="Detail" terbuka={menuAksi === `detail:${item.accountId}`} onBuka={() => setMenuAksi((now) => now === `detail:${item.accountId}` ? "" : `detail:${item.accountId}`)} onPilih={(jenis) => { setMenuAksi(""); void lihatBaris(jenis, item.accountId, item.label); }} />
                <MenuDua label="Excel" sibuk={unduhSibuk.endsWith(`:${item.accountId}`)} terbuka={menuAksi === `excel:${item.accountId}`} onBuka={() => setMenuAksi((now) => now === `excel:${item.accountId}` ? "" : `excel:${item.accountId}`)} onPilih={(jenis) => { setMenuAksi(""); void unduhExcel(jenis, item.accountId, item.label); }} />
              </div>
            </article>
          ))}
        </div>
      ) : null}
        {afilTampil.length > 0 ? <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-semibold">Semua</span>
          <MenuDua label="Detail" terbuka={menuAksi === "detail:"} onBuka={() => setMenuAksi((now) => now === "detail:" ? "" : "detail:")} onPilih={(jenis) => { setMenuAksi(""); void lihatBaris(jenis); }} />
          <MenuDua label="Excel" sibuk={unduhSibuk.endsWith(":semua")} terbuka={menuAksi === "excel:"} onBuka={() => setMenuAksi((now) => now === "excel:" ? "" : "excel:")} onPilih={(jenis) => { setMenuAksi(""); void unduhExcel(jenis); }} />
        </div> : null}
        {unduhPesan ? <p className="mt-2 text-sm text-bad">{unduhPesan}</p> : null}
        </div>
      </section> : null}

      {bagian === "affiliate" ? <section className="mt-3 rounded-xl border-2 p-3" style={{ borderColor: warna.affiliate, background: `${warna.affiliate}14` }}>
        <div>
        <div className="mt-2">
          <RentangTanggal dari={dariEco} sampai={sampaiEco} onChange={(nextDari, nextSampai) => { setDariEco(nextDari); setSampaiEco(nextSampai); }} />
        </div>
        {muatEco ? <p className="mt-2 text-sm text-muted">Memuat data tersimpan…</p> : null}
        {!muatEco && eco.length === 0 ? <p className="mt-2 text-sm text-muted">Belum ada data tersimpan di tanggal ini.</p> : null}
        {eco.length > 0 ? (
          <div className="mt-2 grid gap-2">
            {eco.map((item) => (
              <article key={item.nama} className="row-card flex items-center justify-between gap-2 bg-white px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{item.nama}</p>
                  <p className="text-[13px] text-muted">{angkaId(item.pesanan)} pesanan</p>
                </div>
                <p className="nums shrink-0 font-semibold">{uang(item.pendapatan, item.kode).text}</p>
              </article>
            ))}
          </div>
        ) : null}
        </div>
      </section> : null}
      {detail && typeof document !== "undefined" ? createPortal(
        <div className="fixed inset-0 z-50 flex flex-col bg-bg">
          <div className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2">
            <button type="button" className="padat border border-line bg-surface" onClick={() => { setDetail(null); setBaris([]); setKursor(null); }}>Kembali</button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{detail.jenis === "pesanan" ? "Pesanan" : "Klik"} · {detail.label}</p>
              <p className="truncate text-[12px] text-muted">{dariShopee} – {sampaiShopee} · {angkaId(baris.length)} baris</p>
            </div>
            <button type="button" className="padat bg-accent text-accent-ink" disabled={Boolean(unduhSibuk)} onClick={() => void unduhExcel(detail.jenis, detail.akun || undefined, detail.label)}>{unduhSibuk ? "…" : "Excel"}</button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            {muatBaris && baris.length === 0 ? <p className="p-3 text-sm text-muted">Membuka lembar…</p> : null}
            {barisPesan ? <p className="p-3 text-sm text-bad">{barisPesan}</p> : null}
            {!muatBaris && baris.length === 0 && !barisPesan ? <p className="p-3 text-sm text-muted">Tidak ada baris di tanggal ini.</p> : null}
            {baris.length > 0 ? (
              <table className="border-collapse text-[12px]">
                <thead className="sticky top-0 z-10 bg-[var(--color-warn-bg)]">
                  <tr>
                    <th className="border border-line px-2 py-1 text-left font-semibold text-muted">#</th>
                    {(detail.jenis === "pesanan" ? KOLOM_PESANAN : KOLOM_KLIK).map((kunci) => (
                      <th key={kunci} className="whitespace-nowrap border border-line px-2 py-1 text-left font-semibold">{JUDUL_KOLOM[kunci]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {baris.map((row, index) => (
                    <tr key={index} className={index % 2 ? "bg-[var(--color-warn-bg)]/50" : "bg-white"}>
                      <td className="border border-line px-2 py-1 text-muted">{index + 1}</td>
                      {(detail.jenis === "pesanan" ? KOLOM_PESANAN : KOLOM_KLIK).map((kunci) => (
                        <td key={kunci} className={`whitespace-nowrap border border-line px-2 py-1 ${ANGKA_KOLOM.has(kunci) ? "text-right nums" : ""}`}>{teksSel(kunci, row)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
            {kursor ? (
              <div className="p-3">
                <button type="button" className="padat border border-line bg-white" disabled={muatBaris} onClick={() => void lihatBaris(detail.jenis, detail.akun, detail.label, true)}>{muatBaris ? "Memuat…" : "Muat baris berikut"}</button>
              </div>
            ) : null}
          </div>
        </div>,
        document.body,
      ) : null}
    </section>
  );
}
