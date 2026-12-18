import { useEffect, useState, type FormEvent } from "react";
import { BarChart3, Download, Link2, ScrollText, Settings, TriangleAlert } from "lucide-react";
import { DataIklan, GalatPanel, IntervalPilih, KoneksiHome, LogPanel, PilihTanggal, StatusDurasi, TarikDataPanel } from "@/components/koneksi-home";
import {
  akunCek,
  akunCreate,
  akunDelete,
  akunList,
  akunUpdate,
  buatAdmin,
  dataKonversi,
  dataRingkas,
  kunciMcpBaca,
  kunciMcpBaru,
  proxySitusBaca,
  proxySitusSimpan,
  tarikBatal,
  tarikMulai,
  tarikStatus,
} from "@/lib/affiliate/fns";
import { formatWibPenuh, pecahWib } from "@/lib/status/durasi";

type Item = {
  id: string;
  label: string;
  tokenHint: string | null;
  tokenStatus: string;
  tokenCheckedAt: string | null;
  lastPullAt: string | null;
  lastErrorCode: string | null;
  barisStatus?: string;
  titik14?: Array<"hijau" | "merah" | "abu">;
  uptime30?: number | null;
  intervalCekMenit?: number | null;
  folderId?: string | null;
  urutan?: number;
  tarikStatus?: string | null;
  tarikHalaman?: number | null;
  tarikPesanan?: number | null;
  tarikPada?: string | null;
};

type SaringanAkun = { mode: "semua" } | { mode: "folder"; id: string; ikutNull: boolean; form: boolean };

type Fail = {
  ok: false;
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
    detail?: { httpStatus: number; shopeeCode: number | "NON_JSON" | null; shopeeMsg: string };
  };
};

function shopeeLine(detail: Fail["error"]["detail"]): string {
  if (!detail) return "";
  if (detail.shopeeCode == null && !detail.shopeeMsg) return "";
  const code = detail.shopeeCode == null ? "" : String(detail.shopeeCode);
  const msg = detail.shopeeMsg.trim();
  return `Shopee: ${code}${msg ? ` ${msg}` : ""}`.replace(/\s+/g, " ").trim();
}

function isFail(value: { ok: boolean }): value is Fail {
  return value.ok === false;
}

function readyMessage(code: string | undefined, message: string) {
  if (code === "CONFIG_MISSING" || code === "DB_NOT_CONNECTED") return "Layanan belum siap";
  if (code === "FORBIDDEN") return "Kamu tidak punya akses";
  if (code === "RATE_LIMITED") return message.includes("Batas 20") || message.includes("Boleh cek") ? message : "Batas 20 cek per jam tercapai. Coba lagi nanti.";
  return message;
}

function kemarinWib(): string {
  const p = pecahWib(new Date());
  if (!p) return "";
  const date = new Date(Date.UTC(Number(p.yy), Number(p.mm) - 1, Number(p.dd)));
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

function bacaLaporan(): Array<"pesanan" | "klik"> {
  try {
    const raw = localStorage.getItem("sidiq.tarik.laporan");
    const parsed = raw ? JSON.parse(raw) as unknown : null;
    const lap = Array.isArray(parsed) ? parsed.filter((item): item is "pesanan" | "klik" => item === "pesanan" || item === "klik") : [];
    return lap.length ? lap : ["pesanan", "klik"];
  } catch {
    return ["pesanan", "klik"];
  }
}

function angkaId(value: number): string {
  const neg = value < 0;
  const body = String(Math.abs(Math.round(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return neg ? `-${body}` : body;
}

function when(value: string | null) {
  return formatWibPenuh(value);
}

const badge: Record<string, string> = {
  valid: "bg-ok-bg text-ok",
  kedaluwarsa: "bg-bad-bg text-bad",
  belum_dicek: "bg-wait-bg text-wait",
  error: "bg-bad-bg text-bad",
  dihapus: "bg-gone-bg text-gone",
};

function statusLabel(status: string) {
  return status === "kedaluwarsa" ? "perlu token baru" : status;
}

function LoginCard({ onReady }: { onReady: (role: string) => void }) {
  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "");
    const setupCode = String(form.get("setupCode") ?? "");
    const response = await fetch(mode === "daftar" ? "/api/daftar" : "/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(mode === "daftar" ? { email, password, name, setupCode } : { email, password }),
    });
    const body = (await response.json().catch(() => null)) as {
      user?: { role?: string };
      error?: { code?: string; message?: string };
    } | null;
    if (response.status === 503 || body?.error?.code === "CONFIG_MISSING") {
      setError("Layanan belum siap");
    } else if (response.status === 403 || body?.error?.code === "FORBIDDEN") {
      setError("Kamu tidak punya akses");
    } else if (response.status === 429) {
      setError("Terlalu banyak percobaan. Coba lagi nanti.");
    } else if (!response.ok) {
      setError(mode === "daftar" ? "Daftar gagal" : "Login gagal");
    } else {
      onReady(body?.user?.role ?? "admin");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="row-card w-full max-w-sm p-6">
      <p className="font-display text-2xl font-semibold">Masuk admin</p>
      <p className="mt-1 text-sm text-muted">Hanya pemilik yang mengelola koneksi API.</p>
      {error ? <p className="mt-3 text-sm text-bad">{error}</p> : null}
      {mode === "daftar" ? (
        <input name="name" placeholder="Nama" required className="field mt-4" />
      ) : null}
      <input name="email" type="email" placeholder="Email" required autoComplete="username" className="field mt-3" />
      <input name="password" type="password" placeholder="Kata sandi" required minLength={8} autoComplete={mode === "daftar" ? "new-password" : "current-password"} className="field mt-3" />
      {mode === "daftar" ? (
        <label className="mt-3 block text-sm font-semibold">
          Kode setup
          <input name="setupCode" type="password" required autoComplete="off" className="field mt-1 text-[16px]" />
        </label>
      ) : null}
      <button disabled={busy} className="tap mt-4 w-full bg-accent text-accent-ink disabled:opacity-60">
        {busy ? "Memproses…" : mode === "daftar" ? "Buat akun" : "Masuk"}
      </button>
      <button
        type="button"
        className="tap mt-3 w-full justify-center bg-transparent text-sm font-semibold text-accent"
        onClick={() => setMode(mode === "masuk" ? "daftar" : "masuk")}
      >
        {mode === "masuk" ? "Belum punya akses? Daftar" : "Sudah punya akses? Masuk"}
      </button>
    </form>
  );
}

export function AkunPanel({
  saringan,
  folders = [],
  bolehPindah = true,
  onPindah,
  sembunyiDaftar = false,
  bebas = false,
}: {
  saringan?: SaringanAkun;
  folders?: Array<{ id: string; nama: string }>;
  bolehPindah?: boolean;
  onPindah?: () => void;
  sembunyiDaftar?: boolean;
  bebas?: boolean;
} = {}) {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [cekNote, setCekNote] = useState<{ id: string; message: string; line: string } | null>(null);
  const [shopeeNote, setShopeeNote] = useState("");
  const [label, setLabel] = useState("");
  const [token, setToken] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [bukaForm, setBukaForm] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const notReady = error === "Layanan belum siap";

  async function load() {
    const result = await akunList();
    if (isFail(result)) {
      setError(readyMessage(result.error.code, result.error.message));
      setItems([]);
      setLoaded(true);
      return;
    }
    setError("");
    setItems(result.items);
    setLoaded(true);
  }

  useEffect(() => {
    void load();
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFields({});
    setError("");
    setShopeeNote("");
    const result = editId
      ? await akunUpdate({ data: { id: editId, label, token: token || undefined } })
      : await akunCreate({ data: { label, token, bebas } });
    setToken("");
    if (isFail(result)) {
      setError(readyMessage(result.error.code, result.error.message));
      setFields(result.error.fields ?? {});
      setShopeeNote(shopeeLine(result.error.detail));
    } else {
      const baruId = "item" in result && result.item && typeof result.item.id === "string" ? result.item.id : "";
      if (!editId && baruId && saringan?.mode === "folder" && saringan.id && saringan.id !== "semua" && saringan.id !== "tanpa") {
        await fetch(`/api/akun-shopee/${baruId}/folder`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ folderId: saringan.id }),
        });
      }
      setLabel("");
      setEditId(null);
      setBukaForm(false);
      await load();
      onPindah?.();
    }
    setBusy(false);
  }

  async function cek(id: string) {
    if (busy) return;
    setBusy(true);
    setCheckingId(id);
    setError("");
    setShopeeNote("");
    setCekNote(null);
    try {
      let failed: Fail | null = null;
      try {
        const result = await akunCek({ data: id });
        if (isFail(result)) failed = result;
      } catch {
        failed = { ok: false, error: { code: "INTERNAL", message: "Terjadi kesalahan, coba lagi." } };
      }
      try {
        await load();
        onPindah?.();
      } catch {
        /* daftar gagal dimuat ulang; status tombol tetap dilepas di finally */
      }
      if (failed) {
        const message = readyMessage(failed.error.code, failed.error.message);
        const line = shopeeLine(failed.error.detail);
        setError(message);
        setShopeeNote(line);
        setCekNote({ id, message, line });
      }
    } finally {
      setCheckingId(null);
      setBusy(false);
    }
  }

  async function hapus(id: string) {
    if (busy) return;
    setBusy(true);
    const result = await akunDelete({ data: id });
    if (isFail(result)) setError(readyMessage(result.error.code, result.error.message));
    else {
      setConfirmId(null);
      await load();
      onPindah?.();
    }
    setBusy(false);
  }

  async function pindah(id: string, folderId: string | null) {
    if (busy) return;
    setBusy(true);
    setError("");
    const response = await fetch(`/api/akun-shopee/${id}/folder`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ folderId }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) setError(body?.error?.message ?? "Gagal memindahkan akun.");
    else {
      await load();
      onPindah?.();
    }
    setBusy(false);
  }

  const affiliate = folders.find((folder) => folder.nama.toLowerCase() === "affiliate");
  const form = !saringan || saringan.mode === "semua" || saringan.form;
  const terlihat = items
    .filter((item) => {
      if (!saringan || saringan.mode === "semua") return true;
      if (saringan.ikutNull && !item.folderId) return true;
      return Boolean(saringan.id) && item.folderId === saringan.id;
    })
    .slice()
    .sort((a, b) => (a.urutan ?? 0) - (b.urutan ?? 0) || a.label.localeCompare(b.label, "id"));
  if (!form && (sembunyiDaftar || terlihat.length === 0) && !error) return null;

  const bukaIsi = Boolean(bukaForm || editId);
  return (
    <div className={bukaIsi ? "mb-3 w-full basis-full space-y-3" : "contents"}>
      {notReady ? (
        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="font-display text-xl">Layanan belum siap</p>
          <p className="mt-1 text-sm text-muted">Sambungan data belum diisi di Secrets. Akun tidak bisa disimpan dulu.</p>
        </div>
      ) : null}
      {error && !notReady ? (
        <div>
          <p className="text-sm text-bad">{error}</p>
          {shopeeNote ? <p className="mt-1 text-[13px] text-bad">{shopeeNote}</p> : null}
        </div>
      ) : null}
      {form && !(bukaForm || editId) ? (
        <button type="button" className="padat border border-line bg-surface" onClick={() => setBukaForm(true)}>+ Akun</button>
      ) : null}
      {form && (bukaForm || editId) ? (
      <form onSubmit={submit} className="row-card p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{editId ? "Ganti token" : bebas ? "Tambah cookie situs" : "Tambah akun"}</h2>
          <button type="button" className="text-sm font-semibold text-muted" onClick={() => { setBukaForm(false); setEditId(null); setLabel(""); setToken(""); setError(""); setFields({}); }}>Tutup</button>
        </div>
        <input value={label} onChange={(e) => { setLabel(e.target.value); setError(""); }} placeholder="Nama, contoh Investing.com" required className="field field-padat mt-2" />
        {fields.label ? <p className="mt-1 text-[13px] text-bad">{fields.label}</p> : null}
        <textarea
          value={token}
          onChange={(e) => { setToken(e.target.value); setError(""); setFields({}); }}
          placeholder={bebas ? "Tempel cookie di sini" : "Token Shopee"}
          required={!editId}
          autoComplete="off"
          spellCheck={false}
          rows={2}
          className="field token-mask mt-2"
        />
        {fields.token ? <p className="mt-1 text-[13px] text-bad">{fields.token}</p> : null}
        <button disabled={busy} className="padat mt-2 bg-accent text-accent-ink disabled:opacity-60">
          {busy ? "Menyimpan…" : editId ? "Simpan" : "Tambah"}
        </button>
      </form>
      ) : null}
      <div className={`space-y-3 ${sembunyiDaftar ? "hidden" : ""}`}>
        {!loaded ? <div className="h-24 animate-pulse rounded-2xl bg-surface" /> : null}
        {loaded && form && terlihat.length === 0 && !error && !sembunyiDaftar ? <p className="text-sm text-muted">Belum ada akun.</p> : null}
        {terlihat.map((item) => {
          const nilaiFolder = item.folderId ?? affiliate?.id ?? "";
          return (
          <article key={item.id} className="row-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold">{item.label}</h3>
              <span className={`rounded-full px-2 py-0.5 text-[13px] font-semibold ${badge[item.tokenStatus] ?? "bg-wait-bg"}`}>
                {statusLabel(item.tokenStatus)}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted">Token ••••{item.tokenHint ?? ""}</p>
            <p className="text-[13px] text-muted">Cek: {when(item.tokenCheckedAt)} · Tarik: {when(item.lastPullAt)}</p>
            <StatusDurasi baris={item.barisStatus} titik={item.titik14} uptime={item.uptime30} />
            <IntervalPilih
              value={item.intervalCekMenit}
              onChange={(menit) => {
                void fetch(`/api/akun/${item.id}/interval`, {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ menit }),
                }).then(() => load());
              }}
            />
            {cekNote?.id === item.id ? (
              <div className="mt-2">
                <p className="text-sm text-bad">{cekNote.message}</p>
                {cekNote.line ? <p className="mt-1 text-[13px] text-bad">{cekNote.line}</p> : null}
              </div>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={busy} className="tap bg-ink text-surface disabled:opacity-60" onClick={() => cek(item.id)}>
                {checkingId === item.id ? "Mengecek…" : "Cek token"}
              </button>
              <button type="button" className="tap border border-line" onClick={() => { setEditId(item.id); setLabel(item.label); setToken(""); }}>Ganti token</button>
              {confirmId === item.id ? (
                <>
                  <button type="button" disabled={busy} className="tap bg-bad text-white" onClick={() => hapus(item.id)}>Ya, hapus</button>
                  <button type="button" className="tap border border-line" onClick={() => setConfirmId(null)}>Batal</button>
                </>
              ) : (
                <button type="button" className="tap border border-bad text-bad" onClick={() => setConfirmId(item.id)}>Hapus</button>
              )}
            </div>
            {bolehPindah && folders.length > 0 ? (
              <label className="mt-3 block min-w-0 text-[13px] text-muted">
                Folder
                <select
                  className="field mt-1"
                  value={nilaiFolder}
                  disabled={busy}
                  onChange={(event) => {
                    const next = event.target.value;
                    void pindah(item.id, next ? next : null);
                  }}
                >
                  {affiliate ? null : <option value="">Tanpa folder</option>}
                  {folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.nama}</option>)}
                </select>
              </label>
            ) : null}
          </article>
          );
        })}
      </div>
    </div>
  );
}

function TarikPanel({ accounts, role }: { accounts: Item[]; role: string }) {
  const [akun, setAkun] = useState("semua");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [hasil, setHasil] = useState<{ label: string; tanggal?: string; status: string; jumlahBaris: number; errorCode: string | null }[]>([]);
  const [total, setTotal] = useState<string>("");
  const [rows, setRows] = useState<{ orderId: string; namaProduk: string; komisiBersihIdr: number; label: string }[]>([]);
  const [cari, setCari] = useState("");
  const bolehBatal = role === "owner" || role === "admin";

  useEffect(() => {
    const hari = kemarinWib();
    setDari((now) => now || hari);
    setSampai((now) => now || hari);
  }, []);

  useEffect(() => {
    if (!jobId || (status && status !== "antri" && status !== "jalan")) return;
    const timer = setInterval(() => {
      void tarikStatus({ data: jobId }).then((result) => {
        if (isFail(result)) {
          setError(readyMessage(result.error.code, result.error.message));
          return;
        }
        setStatus(result.status);
        setHasil(result.hasil);
      });
    }, 3000);
    return () => clearInterval(timer);
  }, [jobId, status]);

  async function tarik(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setFields({});
    if (dari > sampai) {
      setError("Dari harus sebelum atau sama dengan Sampai.");
      setBusy(false);
      return;
    }
    const result = await tarikMulai({ data: { akun, dari, sampai, laporan: bacaLaporan() } });
    if (isFail(result)) {
      setError(readyMessage(result.error.code, result.error.message));
      setFields(result.error.fields ?? {});
    } else {
      setJobId(result.jobId);
      setStatus("antri");
      setHasil([]);
    }
    setBusy(false);
  }

  async function batal() {
    if (busy) return;
    setBusy(true);
    setError("");
    const result = await tarikBatal({ data: { akun: akun === "semua" ? undefined : akun, jobId: jobId ?? undefined } });
    if (isFail(result)) {
      setError(readyMessage(result.error.code, result.error.message));
    } else {
      setJobId(result.jobId);
      setStatus(result.status);
      const view = await tarikStatus({ data: result.jobId });
      if (!isFail(view)) {
        setStatus(view.status);
        setHasil(view.hasil);
      }
    }
    setBusy(false);
  }

  async function lihat() {
    if (busy) return;
    setBusy(true);
    setError("");
    const summary = await dataRingkas({ data: { akun, dari, sampai } });
    const lines = await dataKonversi({ data: { akun, dari, sampai } });
    if (isFail(summary)) setError(readyMessage(summary.error.code, summary.error.message));
    else if (isFail(lines)) setError(readyMessage(lines.error.code, lines.error.message));
    else {
      const t = summary.total;
      setTotal(`${t.pesanan} pesanan · komisi Rp${angkaId(t.komisiKotorIdr)}`);
      setRows(lines.items);
    }
    setBusy(false);
  }

  const notReady = error === "Layanan belum siap";
  const q = cari.trim().toLowerCase();
  const akunPilihan = accounts.filter((item) => item.tokenStatus !== "dihapus" && (!q || item.label.toLowerCase().includes(q)));
  const rowsTampil = rows.filter((row) => !q || `${row.label} ${row.namaProduk} ${row.orderId}`.toLowerCase().includes(q));

  return (
    <div className="space-y-4">
      {notReady ? (
        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="font-display text-xl">Layanan belum siap</p>
          <p className="mt-1 text-sm text-muted">Penarikan menunggu sambungan data di Secrets.</p>
        </div>
      ) : null}
      {error && !notReady ? <p className="text-sm text-bad">{error}</p> : null}
      <form onSubmit={tarik} className="row-card p-4">
        <h2 className="font-display text-lg">Tarik sekarang</h2>
        <p className="mt-1 text-sm text-muted">Data dibaca di server. Tombol ini tidak menulis apa pun ke Shopee.</p>
        <input value={cari} onChange={(event) => setCari(event.target.value)} placeholder="Cari akun" className="field mt-3" aria-label="Cari akun" />
        <select value={akun} onChange={(e) => setAkun(e.target.value)} className="field mt-3">
          <option value="semua">Semua akun</option>
          {akunPilihan.map((item) => (
            <option key={item.id} value={item.id}>{item.label}</option>
          ))}
        </select>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <PilihTanggal label="Dari" value={dari} max={sampai || undefined} onChange={setDari} />
          <PilihTanggal label="Sampai" value={sampai} min={dari || undefined} onChange={setSampai} />
          {fields.dari ? <p className="text-[13px] text-bad">{fields.dari}</p> : null}
          {fields.sampai ? <p className="text-[13px] text-bad">{fields.sampai}</p> : null}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button disabled={busy} className="tap bg-accent text-accent-ink disabled:opacity-60">{busy ? "Memproses…" : "Tarik sekarang"}</button>
          <button type="button" disabled={busy} className="tap border border-line" onClick={() => void lihat()}>Lihat data tersimpan</button>
          {bolehBatal ? (
            <button type="button" disabled={busy} className="tap border border-bad text-bad" onClick={() => void batal()}>Batalkan tarik</button>
          ) : null}
        </div>
      </form>
      {jobId ? (
        <section className="row-card p-4">
          <p className="text-sm">Job <span className="font-semibold">{status || "antri"}</span></p>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {hasil.map((row, index) => (
              <li key={`${row.label}-${row.tanggal ?? "akun"}-${index}`}>
                {row.label}{row.tanggal ? ` · ${row.tanggal}` : ""}: {row.status}{row.errorCode ? ` · ${row.errorCode}` : ""} · {row.jumlahBaris} baris
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {total ? <p className="text-sm font-semibold">{total}</p> : null}
      {rowsTampil.length ? (
        <ul className="space-y-2">
          {rowsTampil.map((row) => (
            <li key={`${row.label}-${row.orderId}-${row.namaProduk}`} className="row-card min-w-0 p-3 text-sm">
              <p className="font-semibold">{row.namaProduk}</p>
              <p className="text-muted">{row.label} · {row.orderId} · Rp{angkaId(row.komisiBersihIdr)}</p>
            </li>
          ))}
        </ul>
      ) : total && !busy && !error ? <p className="text-sm text-muted">Belum ada data.</p> : null}
    </div>
  );
}

function KunciMcp() {
  const [kunci, setKunci] = useState("");
  const [url, setUrl] = useState("");
  const [lihat, setLihat] = useState(false);
  const [pesan, setPesan] = useState("");
  const [error, setError] = useState("");
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    void kunciMcpBaca().then((result) => {
      if (isFail(result)) {
        setError(result.error.message);
        return;
      }
      setKunci(result.kunci);
      setUrl(`${window.location.origin}${result.url}`);
    });
  }, []);

  async function salin(teks: string, label: string) {
    try {
      await navigator.clipboard.writeText(teks);
      setPesan(`${label} disalin.`);
      setError("");
    } catch {
      setError("Gagal menyalin. Pilih teksnya lalu salin manual.");
    }
  }

  async function baru() {
    if (sibuk || !window.confirm("Kunci lama tidak bisa dipakai lagi. Grok Bot harus dipasang ulang.")) return;
    setSibuk(true);
    setError("");
    setPesan("");
    const result = await kunciMcpBaru();
    setSibuk(false);
    if (isFail(result)) {
      setError(result.error.message);
      return;
    }
    setKunci(result.kunci);
    setLihat(true);
    setPesan("Kunci baru siap. Salin ke Grok Bot.");
  }

  return (
    <section className="row-card mb-4 p-4">
      <p className="font-display text-xl">Kunci Grok Bot</p>
      <p className="mt-1 text-sm text-muted">Tempel URL dan kunci ini di sambungan MCP Grok Bot. Header-nya Bearer.</p>
      {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
      {pesan ? <p className="mt-2 text-sm text-ok">{pesan}</p> : null}
      <label className="mt-3 block text-xs font-semibold text-muted">URL</label>
      <input readOnly value={url} className="field mt-1 text-[16px]" />
      <label className="mt-3 block text-xs font-semibold text-muted">Kunci</label>
      <input readOnly value={kunci} type={lihat ? "text" : "password"} className="field mt-1 text-[16px]" />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="tap border border-line bg-white" disabled={!url} onClick={() => void salin(url, "URL")}>Salin URL</button>
        <button type="button" className="tap border border-line bg-white" disabled={!kunci} onClick={() => void salin(kunci, "Kunci")}>Salin kunci</button>
        <button type="button" className="tap border border-line bg-white" disabled={!kunci} onClick={() => setLihat((nyala) => !nyala)}>{lihat ? "Sembunyi" : "Lihat"}</button>
        <button type="button" className="tap border border-bad text-bad" disabled={sibuk || !kunci} onClick={() => void baru()}>{sibuk ? "…" : "Buat ulang"}</button>
      </div>
    </section>
  );
}

function ProxySitus() {
  const [proxy, setProxy] = useState("");
  const [host, setHost] = useState("");
  const [ada, setAda] = useState(false);
  const [pesan, setPesan] = useState("");
  const [error, setError] = useState("");
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    void proxySitusBaca().then((result) => {
      if (isFail(result)) {
        setError(result.error.message);
        return;
      }
      setAda(result.ada);
      setHost(result.host);
    });
  }, []);

  async function simpan(nilai: string) {
    if (sibuk) return;
    setSibuk(true);
    setError("");
    setPesan("");
    const result = await proxySitusSimpan({ data: { proxy: nilai } });
    setSibuk(false);
    if (isFail(result)) {
      setError(result.error.message);
      return;
    }
    setAda(result.ada);
    setHost(result.host);
    setProxy("");
    setPesan(result.ada ? "Proxy tersimpan. Cek status situs lain sekarang lewat proxy ini." : "Proxy dihapus.");
  }

  return (
    <form
      className="row-card mb-4 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void simpan(proxy);
      }}
    >
      <p className="font-display text-xl">Proxy situs lain</p>
      <p className="mt-1 text-sm text-muted">Dipakai saat cek cookie selain Shopee, misalnya Investing.com. Format: http://user:sandi@host:8000</p>
      {ada ? <p className="mt-2 text-sm font-semibold">Tersimpan: {host}</p> : <p className="mt-2 text-sm text-muted">Belum diisi.</p>}
      {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
      {pesan ? <p className="mt-2 text-sm text-ok">{pesan}</p> : null}
      <input
        value={proxy}
        onChange={(event) => setProxy(event.target.value)}
        placeholder="http://user:sandi@host:8000"
        autoComplete="off"
        spellCheck={false}
        className="field mt-3 text-[16px]"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <button disabled={sibuk || !proxy.trim()} className="tap bg-accent text-accent-ink disabled:opacity-60">{sibuk ? "Menyimpan…" : "Simpan"}</button>
        {ada ? (
          <button type="button" disabled={sibuk} className="tap border border-bad text-bad" onClick={() => void simpan("")}>Hapus</button>
        ) : null}
      </div>
    </form>
  );
}

function OwnerAdminForm() {
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setDone("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const result = await buatAdmin({
      data: {
        name: String(data.get("name") ?? ""),
        email: String(data.get("email") ?? ""),
        password: String(data.get("password") ?? ""),
      },
    });
    if (isFail(result)) {
      setError(readyMessage(result.error.code, result.error.message));
    } else {
      form.reset();
      setDone("Admin ditambahkan.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="row-card mb-4 p-4">
      <p className="font-display text-xl">Tambah admin</p>
      <p className="mt-1 text-sm text-muted">Hanya owner. Daftar publik sudah ditutup.</p>
      {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
      {done ? <p className="mt-2 text-sm text-ok">{done}</p> : null}
      <input name="name" placeholder="Nama" required className="field mt-3 text-[16px]" />
      <input name="email" type="email" placeholder="Email" required autoComplete="off" className="field mt-3 text-[16px]" />
      <input name="password" type="password" placeholder="Kata sandi" required minLength={8} autoComplete="new-password" className="field mt-3 text-[16px]" />
      <button disabled={busy} className="tap mt-3 w-full bg-accent text-accent-ink disabled:opacity-60">
        {busy ? "Memproses…" : "Buat admin"}
      </button>
    </form>
  );
}

function Workspace({ onLeave, role, who }: { onLeave: () => void; role: string; who: string }) {
  const [tab, setTab] = useState<"koneksi" | "tarik" | "data" | "log" | "galat" | "pengaturan">("koneksi");
  const [accounts, setAccounts] = useState<Item[]>([]);
  const [akunSiap, setAkunSiap] = useState(false);
  const [akunGagal, setAkunGagal] = useState(false);
  const [galatBaru, setGalatBaru] = useState(0);
  const [paksa, setPaksa] = useState<"perlu" | "galat" | null>(null);
  const [rentang, setRentang] = useState<{ dari: string; sampai: string; n: number } | null>(null);
  const [tarikTerbuka, setTarikTerbuka] = useState(false);

  async function muatGalat() {
    try {
      const response = await fetch("/api/galat", { cache: "no-store", headers: { "cache-control": "no-cache", pragma: "no-cache" } });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body) return;
      setGalatBaru(typeof body.jumlahBelumDilihat === "number" ? body.jumlahBelumDilihat : 0);
    } catch {
      /* lencana tidak boleh merusak halaman */
    }
  }

  async function tandaiGalat() {
    const response = await fetch("/api/galat/tandai-dilihat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    if (response.ok) await muatGalat();
  }

  useEffect(() => {
    void akunList().then((result) => {
      if (isFail(result)) setAkunGagal(true);
      else {
        setAccounts(result.items);
        setAkunGagal(false);
      }
      setAkunSiap(true);
    });
  }, [tab]);

  useEffect(() => { void muatGalat(); }, [tab]);

  const leave = () => {
    void fetch("/api/logout", { method: "POST" }).finally(onLeave);
  };

  const tabs = [
    { key: "koneksi", label: "Koneksi", Icon: Link2, badge: 0 },
    { key: "tarik", label: "Tarik data", Icon: Download, badge: 0 },
    { key: "data", label: "Statistik", Icon: BarChart3, badge: 0 },
    { key: "log", label: "Log", Icon: ScrollText, badge: 0 },
    { key: "galat", label: "Eror", Icon: TriangleAlert, badge: galatBaru },
    { key: "pengaturan", label: "Pengaturan", Icon: Settings, badge: 0 },
  ] as const;

  return (
    <div className="min-h-screen max-w-full bg-bg text-ink min-[960px]:grid min-[960px]:grid-cols-[260px_1fr]">
      <aside className="desktop-sidebar hidden min-[960px]:sticky min-[960px]:top-0 min-[960px]:flex min-[960px]:h-screen min-[960px]:flex-col min-[960px]:border-r min-[960px]:border-line min-[960px]:px-5 min-[960px]:py-6">
        <div className="flex items-center gap-3">
          <span className="brand-mark">AC</span>
          <div>
            <p className="text-base font-extrabold leading-tight">API Center</p>
            <p className="text-xs font-medium text-muted">Sidiq Workspace</p>
          </div>
        </div>
        <nav className="mt-6 grid gap-1">
          {tabs.map(({ key, label, Icon, badge }) => (
            <div key={key} className="flex items-center gap-1">
              <button type="button" className={`desktop-nav-button tap min-w-0 flex-1 justify-start gap-3 text-left ${tab === key ? "is-active" : ""}`} onClick={() => setTab(key)}>
                <Icon size={18} strokeWidth={2} aria-hidden />
                {label}
              </button>
              {badge > 0 ? (
                <button type="button" className="tap shrink-0 bg-bad px-2 text-white" aria-label={`${badge} eror, saring daftar`} onClick={() => { setPaksa("galat"); setTab("koneksi"); }}>
                  {badge > 99 ? "99+" : badge}
                </button>
              ) : null}
            </div>
          ))}
        </nav>
        <div className="mt-auto">
          <p className="text-sm text-muted">{role || "admin"}{who ? ` · ${who}` : ""}</p>
          <button type="button" className="tap mt-3 w-full border border-bad text-bad" onClick={leave}>Keluar</button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="mobile-app-header min-[960px]:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="brand-mark">AC</span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">API Center Sidiq</p>
              <p className="truncate text-sm font-bold">{tabs.find((item) => item.key === tab)?.label}</p>
            </div>
          </div>
          <span className="max-w-[42%] truncate rounded-lg bg-[var(--color-warn-bg)] px-2.5 py-1 text-xs font-semibold text-accent">
            {role === "owner" ? "Owner" : "Admin"}{who ? ` · ${who}` : ""}
          </span>
        </header>
        <div className="pb-nav mx-auto w-full min-w-0 max-w-[1040px] overflow-x-clip px-3.5 pt-3.5 min-[480px]:px-5 min-[960px]:px-8 min-[960px]:pt-8">
        {tab === "koneksi" ? <KoneksiHome role={role} accounts={accounts} akunSiap={akunSiap} akunGagal={akunGagal} shopee={<AkunPanel />} galatBaru={galatBaru} onOpenGalat={() => setTab("galat")} onGalatDilihat={() => void tandaiGalat()} paksaSaring={paksa} onPaksaSelesai={() => setPaksa(null)} onAccounts={() => { void akunList().then((result) => { if (!isFail(result)) { setAccounts(result.items); setAkunGagal(false); } else setAkunGagal(true); }); }} /> : null}
        {tab === "tarik" ? (
          <div className="min-w-0">
            <header className="mb-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">Sinkronisasi data</p>
              <h1 className="mt-1 text-[26px] font-extrabold">Tarik data</h1>
              <p className="mt-1 text-sm text-muted">Satukan laporan dari seluruh koneksi dalam satu proses.</p>
            </header>
            {role === "owner" || role === "admin" ? (
              <>
              <section className="hero-card mb-5 p-5 min-[960px]:hidden">
                <div className="grid size-11 place-items-center rounded-2xl bg-white/15"><Download size={21} aria-hidden /></div>
                <h2 className="mt-5 text-xl font-extrabold">Data terbaru, tanpa langkah rumit</h2>
                <p className="mt-2 text-sm text-white/75">Pilih akun, laporan, dan rentang tanggal. Proses berjalan aman di server.</p>
                <button type="button" className="tap mt-5 w-full gap-2 bg-white text-accent" onClick={() => setTarikTerbuka(true)}>
                  <Download size={17} aria-hidden />Tarik sekarang
                </button>
              </section>
              <section className="row-card mb-4 grid grid-cols-3 divide-x divide-line p-4 text-center min-[960px]:hidden">
                <div><p className="text-lg font-extrabold">{accounts.length}</p><p className="text-[11px] text-muted">Akun</p></div>
                <div><p className="text-lg font-extrabold">2</p><p className="text-[11px] text-muted">Jenis laporan</p></div>
                <div><p className="text-lg font-extrabold">XLSX</p><p className="text-[11px] text-muted">Ekspor</p></div>
              </section>
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Tarik data sekarang"
                className={`${tarikTerbuka ? "fixed flex" : "hidden"} inset-0 z-[70] items-end justify-center min-[960px]:static min-[960px]:z-auto min-[960px]:block`}
              >
                <button type="button" aria-label="Tutup tarik data" className="absolute inset-0 h-full w-full bg-[#21170f]/55 backdrop-blur-sm min-[960px]:hidden" onClick={() => setTarikTerbuka(false)} />
                <div className="relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-[1.75rem] bg-bg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl min-[960px]:max-h-none min-[960px]:overflow-visible min-[960px]:rounded-none min-[960px]:bg-transparent min-[960px]:p-0 min-[960px]:shadow-none">
                  <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line min-[960px]:hidden" />
                  <div className="mb-4 flex items-center justify-between min-[960px]:hidden">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">Sinkronisasi</p>
                      <h2 className="text-xl font-extrabold">Tarik sekarang</h2>
                    </div>
                    <button type="button" className="tap border border-line bg-white" onClick={() => setTarikTerbuka(false)}>Tutup</button>
                  </div>
                <TarikDataPanel accounts={accounts} akunSiap={akunSiap} akunGagal={akunGagal} onTampilkan={(dari, sampai) => { setRentang({ dari, sampai, n: Date.now() }); setTarikTerbuka(false); setTab("data"); }} onLabel={async (id, label) => {
                  const result = await akunUpdate({ data: { id, label } });
                  if (!result.ok) return result.error.message;
                  setAccounts((now) => now.map((item) => item.id === id ? { ...item, label } : item));
                  return "";
                }} />
                </div>
              </div>
              </>
            ) : <p className="mt-3 text-sm text-muted">Hanya owner atau admin yang bisa menarik data.</p>}
          </div>
        ) : null}
        {tab === "data" ? (
          <div className="min-w-0">
            <header className="mb-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">Analitik</p>
              <h1 className="mt-1 text-[26px] font-extrabold">Statistik</h1>
              <p className="mt-1 text-sm text-muted">Pantau performa dan hasil data yang telah tersimpan.</p>
            </header>
            <DataIklan rentang={rentang} />
          </div>
        ) : null}
        {tab === "log" ? <LogPanel /> : null}
        {tab === "galat" ? <GalatPanel galatBaru={galatBaru} onTandai={() => void tandaiGalat()} onChange={() => void muatGalat()} /> : null}
        {tab === "pengaturan" ? (
          <div>
            <header className="mb-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">Workspace</p>
              <h1 className="mt-1 text-[26px] font-extrabold">Pengaturan</h1>
              <p className="mt-1 text-sm text-muted">Kelola akses dan preferensi akun Anda.</p>
            </header>
            <div className="row-card flex items-center gap-3 p-4">
              <span className="brand-mark">AC</span>
              <div className="min-w-0 flex-1"><p className="truncate font-bold">{who || "Pengguna"}</p><p className="text-xs text-muted">{role === "owner" ? "Owner" : "Admin"} · API Center Sidiq</p></div>
              <span className="rounded-full bg-ok-bg px-2.5 py-1 text-xs font-bold text-ok">Aktif</span>
            </div>
            {role === "owner" ? <div className="mt-4"><KunciMcp /><ProxySitus /><OwnerAdminForm /></div> : <p className="mt-4 text-sm text-muted">Hanya owner yang bisa menambah admin.</p>}
            <button type="button" className="tap mt-4 w-full border border-bad text-bad min-[960px]:hidden" onClick={leave}>Keluar</button>
          </div>
        ) : null}
        </div>
      </div>
      <nav className="bottom-nav fixed inset-x-0 bottom-0 z-30 border-t border-line bg-nav/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl min-[960px]:hidden">
        <div className="grid h-[4.25rem] grid-cols-6">
          {tabs.map(({ key, label, Icon, badge }) => (
            <div key={key} className="relative flex h-full flex-col items-center justify-center">
              <button type="button" className={`bottom-nav-item flex h-full w-full flex-col items-center justify-center gap-1 px-0.5 text-[9px] font-semibold leading-3 min-[380px]:text-[10px] ${tab === key ? "is-active" : ""}`} onClick={() => setTab(key)}>
                <Icon size={18} strokeWidth={tab === key ? 2.4 : 2} aria-hidden />
                <span className="max-w-full text-center leading-none">{key === "tarik" ? <>Tarik<br />data</> : label}</span>
              </button>
              {badge > 0 ? <button type="button" className="absolute right-0.5 top-0.5 z-10 grid min-h-5 min-w-5 place-items-center rounded-full bg-bad px-1 text-[10px] font-bold text-white" aria-label={`${badge} eror, saring daftar`} onClick={() => { setPaksa("galat"); setTab("koneksi"); }}>{badge > 99 ? "99+" : badge}</button> : null}
            </div>
          ))}
        </div>
      </nav>
    </div>
  );
}

function NotReady() {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="row-card w-full max-w-sm p-6">
        <h1 className="font-display text-3xl">API Center Sidiq</h1>
        <p className="mt-3 font-display text-xl">Layanan belum siap</p>
        <p className="mt-1 text-sm text-muted">Sambungan data belum lengkap. Akun dan penarikan menunggu secret diisi.</p>
      </div>
    </main>
  );
}

export function CenterPage({ initial }: { initial: { phase: "login" | "unready" | "app"; role: string; who: string } }) {
  const [phase, setPhase] = useState<"login" | "unready" | "app">(initial.phase);
  const [role, setRole] = useState(initial.role);
  const [who, setWho] = useState(initial.who);

  if (phase === "unready") return <NotReady />;
  if (phase === "login") {
    return (
      <main className="grid min-h-screen place-items-center overflow-x-clip px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="w-full max-w-sm">
          <h1 className="mb-4 text-center font-display text-3xl">API Center Sidiq</h1>
          <LoginCard
            onReady={(nextRole) => {
              setRole(nextRole);
              setPhase("app");
            }}
          />
        </div>
      </main>
    );
  }
  return (
    <main className="min-h-screen max-w-full overflow-x-clip">
      <Workspace role={role} who={who} onLeave={() => setPhase("login")} />
    </main>
  );
}
