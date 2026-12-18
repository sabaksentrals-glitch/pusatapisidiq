/** Interceptor fetch untuk rute /api/* — data contoh, tanpa backend. Tidak mencatat nilai rahasia. */
import {
  HINT_RAHASIA,
  getStore,
  hariContoh,
  klikContoh,
  pesananContoh,
  perbaruiJumlahFolder,
  type KoneksiContoh,
} from "@/lib/contoh-data";

function jsonResponse(body: unknown, status = 200, extra?: HeadersInit): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...(extra ?? {}) },
  });
}

function textResponse(body: string, type: string, nama: string): Response {
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": type,
      "content-disposition": `attachment; filename="${nama}"`,
    },
  });
}

async function bacaJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const raw = await request.text();
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const aman = { ...(parsed as Record<string, unknown>) };
    for (const kunci of ["password", "kunci", "token", "setupCode", "cookie", "authorization", "apiKey", "secret"]) {
      if (kunci in aman) aman[kunci] = HINT_RAHASIA;
    }
    return aman;
  } catch {
    return {};
  }
}

function namaFolder(id: string | null): string | null {
  if (!id) return null;
  return getStore().folders.find((f) => f.id === id)?.nama ?? null;
}

function handle(url: URL, method: string, body: Record<string, unknown>): Response {
  const store = getStore();
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const m = method.toUpperCase();

  if (path === "/api/login" && m === "POST") {
    store.session = { masuk: true, role: "owner", who: "Contoh" };
    return jsonResponse({ user: { role: "owner", name: "Contoh" } });
  }
  if (path === "/api/daftar" && m === "POST") {
    store.session = { masuk: true, role: "owner", who: "Contoh" };
    return jsonResponse({ user: { role: "owner", name: "Contoh" } });
  }
  if (path === "/api/logout" && m === "POST") {
    store.session = { masuk: false, role: "", who: "" };
    return jsonResponse({ ok: true });
  }

  if (path === "/api/koneksi" && m === "GET") {
    return jsonResponse({
      items: store.koneksi.map((row) => ({ ...row })),
      meta: { total: store.koneksi.length, folderId: "semua", userId: "user-contoh" },
    });
  }
  if (path === "/api/koneksi" && m === "POST") {
    const nama = String(body.nama ?? "Koneksi contoh").trim() || "Koneksi contoh";
    const jenis = String(body.jenis ?? "kustom");
    const folderId = (body.folderId as string | null) || null;
    const item: KoneksiContoh = {
      id: `kn-contoh-${store.knSeq++}`,
      nama,
      jenis,
      folderId,
      namaFolder: namaFolder(folderId),
      host: `contoh-${jenis}.example`,
      status: "belum_dicek",
      kunciHint: HINT_RAHASIA,
      dicekPada: null,
      bolehTulis: true,
      caraKunci: typeof body.caraKunci === "string" ? body.caraKunci : "bearer",
      errorTerakhir: null,
      aktifSejak: null,
      aktifHari: null,
      uptime30: null,
      titik14: Array(14).fill("abu") as Array<"hijau" | "merah" | "abu">,
      barisStatus: "ok",
      intervalCekMenit: null,
      urutan: store.koneksi.length,
    };
    store.koneksi.push(item);
    perbaruiJumlahFolder();
    return jsonResponse({ item });
  }

  const koneksiSub = path.match(/^\/api\/koneksi\/([^/]+)(?:\/(interval|cek))?$/);
  if (koneksiSub) {
    const id = decodeURIComponent(koneksiSub[1]!);
    const aksi = koneksiSub[2];
    const item = store.koneksi.find((row) => row.id === id);
    if (!item) return jsonResponse({ error: { message: "Koneksi tidak ditemukan." } }, 404);
    if (aksi === "interval" && m === "POST") {
      item.intervalCekMenit = body.menit == null ? null : Number(body.menit);
      return jsonResponse({ item: { ...item } });
    }
    if (aksi === "cek" && m === "POST") {
      item.status = "valid";
      item.dicekPada = new Date().toISOString();
      item.errorTerakhir = null;
      item.aktifSejak = item.aktifSejak ?? new Date().toISOString();
      return jsonResponse({ item: { ...item } });
    }
    if (!aksi && m === "PATCH") {
      if (typeof body.folderId !== "undefined") {
        item.folderId = (body.folderId as string | null) || null;
        item.namaFolder = namaFolder(item.folderId);
        perbaruiJumlahFolder();
      }
      if (typeof body.nama === "string") item.nama = body.nama;
      if (typeof body.bolehTulis === "boolean") item.bolehTulis = body.bolehTulis;
      if (body.arah === "naik" || body.arah === "turun") {
        const arah = body.arah === "naik" ? -1 : 1;
        const idx = store.koneksi.findIndex((row) => row.id === id);
        const tukar = idx + arah;
        if (idx >= 0 && tukar >= 0 && tukar < store.koneksi.length) {
          const a = store.koneksi[idx]!;
          const b = store.koneksi[tukar]!;
          const u = a.urutan ?? idx;
          a.urutan = b.urutan ?? tukar;
          b.urutan = u;
          store.koneksi[idx] = b;
          store.koneksi[tukar] = a;
        }
      }
      if ("kunci" in body || "password" in body || "email" in body) {
        item.kunciHint = HINT_RAHASIA;
      }
      return jsonResponse({ item: { ...item } });
    }
    if (!aksi && m === "DELETE") {
      store.koneksi = store.koneksi.filter((row) => row.id !== id);
      perbaruiJumlahFolder();
      return jsonResponse({ ok: true });
    }
  }

  if (path === "/api/folder" && m === "GET") {
    perbaruiJumlahFolder();
    return jsonResponse({ items: store.folders.map((row) => ({ ...row })) });
  }
  if (path === "/api/folder" && m === "POST") {
    const nama = String(body.nama ?? "").trim();
    if (!nama) return jsonResponse({ error: { message: "Nama folder wajib." } }, 400);
    const item = { id: `folder-contoh-${store.folderSeq++}`, nama, urutan: store.folders.length, jumlahKoneksi: 0 };
    store.folders.push(item);
    return jsonResponse({ item });
  }
  const folderSub = path.match(/^\/api\/folder\/([^/]+)$/);
  if (folderSub) {
    const id = decodeURIComponent(folderSub[1]!);
    const folder = store.folders.find((row) => row.id === id);
    if (!folder) return jsonResponse({ error: { message: "Folder tidak ditemukan." } }, 404);
    if (m === "PATCH") {
      if (typeof body.nama === "string" && body.nama.trim()) {
        folder.nama = body.nama.trim();
        for (const kn of store.koneksi) if (kn.folderId === id) kn.namaFolder = folder.nama;
      }
      if (body.arah === "naik" || body.arah === "turun") {
        const arah = body.arah === "naik" ? -1 : 1;
        const idx = store.folders.findIndex((row) => row.id === id);
        const tukar = idx + arah;
        if (idx >= 0 && tukar >= 0 && tukar < store.folders.length) {
          const a = store.folders[idx]!;
          const b = store.folders[tukar]!;
          const u = a.urutan;
          a.urutan = b.urutan;
          b.urutan = u;
          store.folders[idx] = b;
          store.folders[tukar] = a;
        }
      }
      return jsonResponse({ item: { ...folder } });
    }
    if (m === "DELETE") {
      store.folders = store.folders.filter((row) => row.id !== id);
      for (const kn of store.koneksi) {
        if (kn.folderId === id) {
          kn.folderId = null;
          kn.namaFolder = null;
        }
      }
      return jsonResponse({ ok: true });
    }
  }

  if (path === "/api/template-koneksi" && m === "GET") {
    return jsonResponse({ items: store.templates });
  }

  if (path === "/api/pengaturan/cek-otomatis" && m === "GET") {
    return jsonResponse({ ...store.cekOtomatis });
  }
  if (path === "/api/pengaturan/cek-otomatis" && m === "POST") {
    if (typeof body.aktif === "boolean") store.cekOtomatis.aktif = body.aktif;
    if (typeof body.menit === "number") store.cekOtomatis.menit = body.menit;
    return jsonResponse({ ...store.cekOtomatis });
  }

  if (path === "/api/cek-semua" && m === "POST") {
    const sekarang = new Date().toISOString();
    for (const kn of store.koneksi) {
      kn.dicekPada = sekarang;
      if (kn.status !== "error") kn.status = "valid";
    }
    return jsonResponse({ ok: true, dicek: store.koneksi.length });
  }

  const akunInterval = path.match(/^\/api\/akun\/([^/]+)\/interval$/);
  if (akunInterval && m === "POST") {
    const id = decodeURIComponent(akunInterval[1]!);
    const item = store.akun.find((row) => row.id === id);
    if (!item) return jsonResponse({ error: { message: "Akun tidak ditemukan." } }, 404);
    item.intervalCekMenit = body.menit == null ? null : Number(body.menit);
    return jsonResponse({ ok: true, item: { ...item } });
  }
  const akunFolder = path.match(/^\/api\/akun-shopee\/([^/]+)\/folder$/);
  if (akunFolder && (m === "PATCH" || m === "POST")) {
    const id = decodeURIComponent(akunFolder[1]!);
    const item = store.akun.find((row) => row.id === id);
    if (!item) return jsonResponse({ error: { message: "Akun tidak ditemukan." } }, 404);
    item.folderId = (body.folderId as string | null) || null;
    return jsonResponse({ ok: true, item: { ...item } });
  }

  if (path === "/api/galat" && m === "GET") {
    const jumlahBelumDilihat = store.galatDilihat ? 0 : store.galat.length;
    const masalahAktif = store.koneksi
      .filter((row) => row.status === "error")
      .map((row) => ({
        sumber: "koneksi",
        refId: row.id,
        namaKoneksi: row.nama,
        folder: row.namaFolder ?? "",
        kode: row.errorTerakhir ?? "CONTOH_ERROR",
      }));
    return jsonResponse({ items: store.galat, masalahAktif, jumlahBelumDilihat });
  }
  if (path === "/api/galat/tandai-dilihat" && m === "POST") {
    store.galatDilihat = true;
    return jsonResponse({ ok: true, jumlahBelumDilihat: 0 });
  }

  if (path === "/api/log-panggilan" && m === "GET") {
    const limit = Number(url.searchParams.get("limit") || 50);
    return jsonResponse({ items: store.logs.slice(0, limit) });
  }

  if (path === "/api/ekspor" && m === "POST") {
    const jenis = body.jenis === "klik" ? "klik" : "pesanan";
    const urlUnduh = `/contoh-unduh/shopee-${jenis}.csv?dari=${encodeURIComponent(String(body.dari ?? hariContoh(1)))}&akun=${encodeURIComponent(String(body.akun ?? ""))}`;
    return jsonResponse({ url: urlUnduh });
  }

  if (path.startsWith("/contoh-unduh/") && m === "GET") {
    const jenis = path.includes("klik") ? "klik" : "pesanan";
    const akun = url.searchParams.get("akun") || undefined;
    const baris = jenis === "klik" ? klikContoh(akun) : pesananContoh(akun);
    const keys = baris[0] ? Object.keys(baris[0]) : [];
    const csv = [keys.join(","), ...baris.map((row) => keys.map((k) => JSON.stringify((row as Record<string, unknown>)[k] ?? "")).join(","))].join("\n");
    const catatan = `# DATA CONTOH — bukan data asli\n${csv}\n`;
    return textResponse(catatan, "text/csv; charset=utf-8", `contoh-shopee-${jenis}.csv`);
  }

  return jsonResponse({ error: { message: `Rute contoh tidak tersedia: ${m} ${path}` } }, 404);
}

export function pasangMockApi() {
  if (typeof window === "undefined") return;
  const w = window as Window & { __sidiqMockApi?: boolean };
  if (w.__sidiqMockApi) return;
  w.__sidiqMockApi = true;
  const asli = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const url = new URL(request.url, window.location.origin);
    const lokal = url.origin === window.location.origin && (url.pathname.startsWith("/api/") || url.pathname.startsWith("/contoh-unduh/"));
    if (!lokal) return asli(input, init);
    const body = request.method.toUpperCase() === "GET" || request.method.toUpperCase() === "HEAD" ? {} : await bacaJson(request);
    return handle(url, request.method, body);
  };
}
