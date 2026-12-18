import { createHash, timingSafeEqual } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { AppError, assertDataConfig, errorBody } from "@/lib/affiliate/config.server";
import { q } from "@/lib/affiliate/db.server";

const TOOLS = [
  { name: "daftar_akun", description: "Daftar akun, termasuk cookie situs lain. Field situs berisi host, contoh investing.com. Tanpa token.", inputSchema: {
    type: "object",
    properties: {
      cari: { type: "string" },
      status: { type: "string", enum: ["valid", "perlu_kunci", "galat", "belum_dicek"] },
      folder: { type: "string" },
      urut: { type: "string", enum: ["nama", "cek", "status"] },
    },
  } },
  { name: "cek_token", description: "Cek status token satu akun.", inputSchema: {
    type: "object",
    properties: { akun: { type: "string" } },
    required: ["akun"],
  } },
  { name: "tarik_sekarang", description: "Tarik data baca Shopee untuk rentang tanggal. Balasan berisi jobId per akun.", inputSchema: {
    type: "object",
    properties: {
      akun: { description: "Daftar id akun, satu id, atau \"semua\"." },
      laporan: { type: "array", items: { type: "string", enum: ["pesanan", "klik"] }, description: "Default keduanya. Pesanan sudah termasuk komisi." },
      dari: { type: "string", description: "YYYY-MM-DD. Bawaan kemarin WIB." },
      sampai: { type: "string", description: "YYYY-MM-DD. Bawaan sama dengan dari." },
    },
    required: ["akun"],
  } },
  {
    name: "tarik_semua_akun",
    description: "Tarik beberapa akun Shopee berurutan. Satu akun gagal tidak menghentikan akun lain.",
    inputSchema: {
      type: "object",
      properties: {
        akun: { description: "Daftar id akun, satu id, atau \"semua\". Kosong berarti semua." },
        laporan: { type: "array", items: { type: "string", enum: ["pesanan", "klik"] }, description: "Default keduanya. Pesanan sudah termasuk komisi." },
        dari: { type: "string", description: "YYYY-MM-DD. Bawaan kemarin WIB." },
        sampai: { type: "string", description: "YYYY-MM-DD. Bawaan sama dengan dari." },
      },
    },
  },
  { name: "status_tarik", description: "Status job penarikan. Tanpa argumen: semua job aktif.", inputSchema: {
    type: "object",
    properties: {
      jobId: { type: "string" },
      akun: { type: "string", description: "Job terakhir akun ini." },
    },
  } },
  {
    name: "batal_tarik",
    description: "Batalkan tarikan Shopee yang sedang berjalan dan lepas kunci akun.",
    inputSchema: {
      type: "object",
      properties: {
        akun: { description: "Id atau label akun, atau \"semua\"." },
        jobId: { type: "string", description: "Id job. Opsional." },
      },
    },
  },
  { name: "ringkasan", description: "Ringkasan harian yang sudah tersimpan.", inputSchema: {
    type: "object",
    properties: {
      akun: { description: "Daftar id, satu id, atau \"semua\"." },
      laporan: { type: "array", items: { type: "string", enum: ["pesanan", "klik"] } },
      dari: { type: "string" },
      sampai: { type: "string" },
    },
  } },
  { name: "konversi", description: "Baris konversi yang sudah tersimpan.", inputSchema: {
    type: "object",
    properties: {
      akun: { description: "Daftar id, satu id, atau \"semua\"." },
      laporan: { type: "array", items: { type: "string", enum: ["pesanan", "klik"] } },
      dari: { type: "string" },
      sampai: { type: "string" },
      status: { type: "string" },
      cursor: { type: "string" },
      limit: { type: "number" },
    },
  } },
  {
    name: "panggil_shopee",
    description:
      "Panggil API Shopee (affiliate, seller, atau shopee). Server menempelkan cookie. Semua metode dan path, tanpa allowlist.",
    inputSchema: {
      type: "object",
      properties: {
        akun: { type: "string", description: "Id atau label akun Shopee" },
        metode: { type: "string", enum: ["GET", "POST", "PUT", "PATCH", "DELETE"] },
        path: { type: "string", description: "Path diawali /, contoh /api/v3/report/list" },
        host: { type: "string", enum: ["affiliate", "seller", "shopee"] },
        query: { type: "object" },
        body: {},
        header: { type: "object" },
      },
      required: ["akun", "path"],
    },
  },
  { name: "info_sumber_shopee", description: "Catatan endpoint Shopee yang dipakai server. Baca saja, tanpa cookie." },
  { name: "daftar_koneksi", description: "Daftar koneksi API tanpa kunci. Termasuk durasi aktif dan uptime.", inputSchema: {
    type: "object",
    properties: {
      cari: { type: "string" },
      status: { type: "string", enum: ["valid", "perlu_kunci", "galat", "belum_dicek"] },
      folder: { type: "string" },
      urut: { type: "string", enum: ["nama", "cek", "status"] },
    },
  } },
  { name: "riwayat_status", description: "Riwayat cek koneksi atau akun Shopee. Tanpa kunci dan tanpa cookie.", inputSchema: {
    type: "object",
    properties: {
      ref: { type: "string", description: "Id koneksi atau akun. Kosongkan untuk semua." },
      dari: { type: "string", description: "YYYY-MM-DD" },
      sampai: { type: "string", description: "YYYY-MM-DD" },
    },
  } },
  { name: "atur_cek_otomatis", description: "Tanpa argumen membaca pengaturan. Dengan argumen mengubahnya.", inputSchema: {
    type: "object",
    properties: {
      aktif: { type: "boolean" },
      menit: { type: "number", enum: [15, 30, 60, 120, 360, 720, 1440] },
    },
  } },
  { name: "buka_situs", description: "Khusus Grok Bot. Buka situs yang cookie-nya sudah disimpan, misalnya Investing.com. Semua path di host itu boleh, seperti membuka web. Server yang menempelkan cookie. Jangan minta cookie ke pengguna.", inputSchema: {
    type: "object",
    properties: {
      akun: { type: "string", description: "Nama akun atau host, contoh Investing.com atau investing.com." },
      path: { type: "string", description: "Path atau URL https di host yang sama, contoh /portfolio/ atau https://www.investing.com/." },
      metode: { type: "string", enum: ["GET", "POST"] },
      query: { type: "object" },
    },
    required: ["akun", "path"],
  } },
  { name: "panggil_api", description: "Khusus Grok Bot. Panggil API pengiklan apa saja, tidak dibatasi tampilan website. Baca statistik lengkap, matikan atau nyalakan zona, ubah tawaran, dan aksi tulis lain langsung dijalankan. Server yang menempelkan kunci.", inputSchema: {
    type: "object",
    properties: {
      koneksi: { type: "string", description: "Id atau nama koneksi." },
      path: { type: "string", description: "Path API tujuan, contoh /campaigns/123/zones/456." },
      metode: { type: "string", enum: ["GET", "POST", "PUT", "PATCH", "DELETE"], description: "Kosongkan untuk GET. Tulis pakai POST, PUT, PATCH, atau DELETE." },
      query: { type: "object", description: "Query string." },
      body: { description: "Body JSON untuk tulis. Jangan isi pada GET." },
      header: { type: "object", description: "Header tambahan, tanpa kunci." },
      basis: { type: "string", enum: ["adv", "ssp"], description: "Hanya Clickadu." },
    },
    required: ["koneksi", "path"],
  } },
  { name: "tarik_iklan", description: "Tarik statistik template iklan." },
  { name: "status_tarik_iklan", description: "Status job tarik iklan." },
  { name: "ringkasan_iklan", description: "Ringkasan iklan dari data yang sudah tersimpan." },
  { name: "ringkasan_zona", description: "Rincian zona iklan dari data yang sudah tersimpan." },
  { name: "saldo_iklan", description: "Snapshot saldo iklan terakhir." },
  { name: "tarik_afiliasi", description: "Tarik pesanan afiliasi Ecomobi ke ringkasan harian. Antrian sama dengan tarik iklan." },
  { name: "ringkasan_biaya_pendapatan", description: "Biaya iklan dan pendapatan afiliasi per tanggal. Tidak menebak kurs." },
  { name: "daftar_galat", description: "Eror API semua koneksi. Tanpa cookie, token, atau kunci.", inputSchema: {
    type: "object",
    properties: {
      koneksi: { type: "string", description: "Id atau nama koneksi. Kosongkan untuk semua." },
      kode: { type: "string", description: "Kode eror, contoh TOKEN_EXPIRED." },
      dari: { type: "string", description: "ISO atau YYYY-MM-DD." },
      sampai: { type: "string", description: "ISO atau YYYY-MM-DD." },
      belumDilihat: { type: "boolean" },
    },
  } },
  { name: "atur_folder", description: "Tambah, ganti nama, hapus, atau urutkan folder. Folder bawaan ikut.", inputSchema: {
    type: "object",
    properties: {
      aksi: { type: "string", enum: ["tambah", "ganti_nama", "hapus", "urutkan", "urut"] },
      id: { type: "string", description: "Id atau nama folder untuk ganti_nama atau hapus." },
      folder: { type: "string", description: "Nama folder lama, untuk aksi urut." },
      nama: { type: "string" },
      arah: { type: "string", enum: ["naik", "turun"], description: "Untuk aksi urut (naik/turun) yang lama." },
      ids: { type: "array", items: { type: "string" }, description: "Semua id folder, urutan baru, untuk aksi urutkan." },
    },
    required: ["aksi"],
  } },
  { name: "pindah_koneksi", description: "Pindahkan koneksi atau akun Shopee ke folder. folderId null = tanpa folder.", inputSchema: {
    type: "object",
    properties: {
      id: { type: "string" },
      jenis: { type: "string", enum: ["koneksi", "shopee"] },
      folderId: { type: ["string", "null"] },
      koneksi: { type: "string", description: "Nama lama. Dipakai jika id kosong." },
      folder: { type: "string", description: "Nama folder lama. tanpa = tanpa folder." },
    },
  } },
  { name: "ganti_token", description: "Ganti token akun Shopee. Nilai token tidak dibalas.", inputSchema: {
    type: "object",
    properties: { akun: { type: "string" }, token: { type: "string" } },
    required: ["akun", "token"],
  } },
  { name: "ganti_kunci", description: "Ganti kunci koneksi API. Nilai kunci tidak dibalas.", inputSchema: {
    type: "object",
    properties: {
      id: { type: "string" },
      kunci: { type: "string" },
      email: { type: "string" },
      password: { type: "string" },
    },
    required: ["id"],
  } },
  { name: "cek_semua", description: "Cek semua koneksi, sama dengan tombol Cek semua.", inputSchema: { type: "object", properties: {} } },
  { name: "daftar_log", description: "Log panggilan API, sama dengan tab Log. Tanpa kunci.", inputSchema: {
    type: "object",
    properties: {
      limit: { type: "number" },
      koneksi: { type: "string" },
      sebelum: { type: "string" },
    },
  } },
  { name: "tambah_koneksi", description: "Tambah koneksi API. Nilai kunci tidak dibalas.", inputSchema: {
    type: "object",
    properties: {
      nama: { type: "string" },
      jenis: { type: "string" },
      kunci: { type: "string" },
      folderId: { type: "string" },
    },
    required: ["nama", "jenis", "kunci"],
  } },
  { name: "hapus_koneksi", description: "Hapus koneksi atau akun. Wajib konfirmasi true.", inputSchema: {
    type: "object",
    properties: {
      id: { type: "string" },
      jenis: { type: "string", enum: ["koneksi", "shopee"] },
      konfirmasi: { type: "boolean" },
    },
    required: ["id", "konfirmasi"],
  } },
  { name: "urutkan_isi_folder", description: "Urutkan kartu dalam satu folder. folderId null = tanpa folder.", inputSchema: {
    type: "object",
    properties: {
      folderId: { type: ["string", "null"] },
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            jenis: { type: "string", enum: ["koneksi", "shopee"] },
            id: { type: "string" },
          },
          required: ["jenis", "id"],
        },
      },
    },
    required: ["items"],
  } },
  { name: "klik", description: "Baris klik Shopee tersimpan. Halaman, tanpa token.", inputSchema: {
    type: "object",
    properties: {
      akun: { type: "string" },
      dari: { type: "string" },
      sampai: { type: "string" },
      tag: { type: "string" },
      cursor: { type: "string" },
      limit: { type: "number" },
    },
    required: ["dari", "sampai"],
  } },
  { name: "baris_galaksion", description: "Baris zona Galaksion tersimpan.", inputSchema: {
    type: "object",
    properties: {
      koneksi: { type: "string" },
      dari: { type: "string" },
      sampai: { type: "string" },
      zona: { type: "string" },
      cursor: { type: "string" },
      limit: { type: "number" },
    },
    required: ["dari", "sampai"],
  } },
  { name: "ekspor", description: "URL unduh CSV atau XLSX, berlaku 15 menit. Wajib kunci MCP.", inputSchema: {
    type: "object",
    properties: {
      jenis: { type: "string", enum: ["pesanan", "klik", "galaksion"] },
      format: { type: "string", enum: ["csv", "xlsx"] },
      akun: { type: "string" },
      koneksi: { type: "string" },
      dari: { type: "string" },
      sampai: { type: "string" },
      zona: { type: "string" },
      status: { type: "string" },
      tag: { type: "string" },
    },
    required: ["jenis", "format", "dari", "sampai"],
  } },
  { name: "ringkasan_tag", description: "Ringkasan per tag_link1 dari baris klik dan pesanan.", inputSchema: {
    type: "object",
    properties: {
      akun: { type: "string" },
      dari: { type: "string" },
      sampai: { type: "string" },
    },
    required: ["dari", "sampai"],
  } },
  { name: "sinkron_saldo", description: "Segarkan saldo semua koneksi iklan sekaligus, sama dengan tombol Sinkron. Berjalan paralel.", inputSchema: { type: "object", properties: {} } },
  { name: "atur_sinkron_saldo", description: "Tanpa argumen membaca durasi sinkron saldo. Dengan menit mengubahnya. 0 mematikan.", inputSchema: {
    type: "object",
    properties: { menit: { type: "number", enum: [0, 15, 30, 60, 180, 360, 720, 1440] } },
  } },
  { name: "jadwal_tarik", description: "Tanpa argumen membaca jadwal tarik. Dengan argumen menyimpan pilihan yang ditarik otomatis.", inputSchema: {
    type: "object",
    properties: {
      aktif: { type: "boolean" },
      jam: { type: "number" },
      setiap: { type: "number", enum: [1, 3, 7] },
      pengiklan: { type: "array", items: { type: "string" } },
      affiliate: { type: "array", items: { type: "string" } },
      shopee: { type: "array", items: { type: "string" } },
      laporan: { type: "array", items: { type: "string", enum: ["pesanan", "klik"] } },
    },
  } },
  { name: "ringkasan_afiliasi", description: "Ringkasan affiliate pihak ketiga yang sudah tersimpan.", inputSchema: {
    type: "object",
    properties: { dari: { type: "string" }, sampai: { type: "string" } },
    required: ["dari", "sampai"],
  } },
];

function rpc(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function keysMatch(given: string, expected: string): boolean {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

async function audit(ip: string, tool: string, ok: boolean, errorCode?: string) {
  try {
    await q(`insert into mcp_audit (ip, tool, ok, error_code) values ($1, $2, $3, $4)`, [
      ip,
      tool,
      ok,
      errorCode ?? null,
    ]);
  } catch {
    /* audit must not leak request data */
  }
}

export const Route = createFileRoute("/mcp")({
  server: {
    handlers: {
      GET: async () => rpc(405, { error: { code: "METHOD_NOT_ALLOWED", message: "GET not allowed" } }),
      POST: async ({ request }) => {
        const header = request.headers.get("authorization") ?? "";
        const token = header.startsWith("Bearer ") ? header.slice(7) : "";
        const readKey = (process.env.MCP_API_KEY ?? "").trim();
        const tulis = await q<{ nilai: string }>(`select nilai from pengaturan where kunci = 'mcp_kunci'`);
        const dbKey = (tulis[0]?.nilai ?? "").trim();
        if (readKey.length < 32 && dbKey.length < 32) {
          return rpc(503, { jsonrpc: "2.0", error: { code: -32000, message: "CONFIG_MISSING" }, id: null });
        }
        const writeKey = process.env.MCP_WRITE_KEY ?? "";
        const writeReady = writeKey.length >= 32 && !keysMatch(writeKey, readKey || dbKey);
        const isWrite = writeReady && keysMatch(token, writeKey);
        const cocok = (kunci: string) => kunci.length >= 32 && keysMatch(token, kunci);
        if (!token || (!cocok(readKey) && !cocok(dbKey) && !isWrite)) {
          return rpc(401, { jsonrpc: "2.0", error: { code: -32001, message: "UNAUTHENTICATED" }, id: null });
        }
        try {
          assertDataConfig();
        } catch {
          return rpc(503, { jsonrpc: "2.0", error: { code: -32000, message: "CONFIG_MISSING" }, id: null });
        }
        const ip = (request.headers.get("x-forwarded-for") ?? "unknown").split(",")[0]!.trim();
        let body: { jsonrpc?: string; method?: string; params?: Record<string, unknown>; id?: unknown };
        try {
          body = (await request.json()) as typeof body;
        } catch {
          return rpc(400, { jsonrpc: "2.0", error: { code: -32700, message: "Parse error" }, id: null });
        }
        const id = body.id ?? null;
        if (body.jsonrpc !== "2.0" || !body.method) {
          return rpc(400, { jsonrpc: "2.0", error: { code: -32600, message: "Invalid Request" }, id });
        }
        if (body.method === "initialize") {
          return rpc(200, {
            jsonrpc: "2.0",
            id,
            result: {
              protocolVersion: "2024-11-05",
              capabilities: { tools: {} },
              serverInfo: { name: "api-center-sidiq", version: "2.2.0" },
            },
          });
        }
        if (body.method === "tools/list") {
          return rpc(200, { jsonrpc: "2.0", id, result: { tools: TOOLS } });
        }
        if (body.method !== "tools/call") {
          return rpc(200, { jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found" } });
        }
        const params = (body.params ?? {}) as { name?: string; arguments?: Record<string, unknown> };
        const name = params.name ?? "";
        const args = params.arguments ?? {};
        try {
          const result = await callTool(name, args, { write: isWrite, writeReady }, request);
          await audit(ip, name, true);
          return rpc(200, {
            jsonrpc: "2.0",
            id,
            result: { content: [{ type: "text", text: JSON.stringify(result) }] },
          });
        } catch (err) {
          if (err instanceof AppError && err.code === "UNKNOWN_TOOL") {
            await audit(ip, name, false, "UNKNOWN_TOOL");
            return rpc(200, { jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found" } });
          }
          if (err instanceof AppError && err.code === "BAD_ARGS") {
            await audit(ip, name, false, "BAD_ARGS");
            return rpc(200, { jsonrpc: "2.0", id, error: { code: -32602, message: "Invalid params" } });
          }
          const app = err instanceof AppError ? err : new AppError(500, "INTERNAL", "Terjadi kesalahan, coba lagi.");
          await audit(ip, name, false, app.code);
          return rpc(200, {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [{ type: "text", text: JSON.stringify(errorBody(app)) }],
            },
          });
        }
      },
    },
  },
});

function akunSemua(value: unknown): string[] | "semua" {
  if (value == null || value === "" || value === "semua") return "semua";
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) {
    const ids = value.map((item) => String(item).trim()).filter(Boolean);
    return ids.length ? ids : "semua";
  }
  throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
}

async function callTool(name: string, args: Record<string, unknown>, _auth: { write: boolean; writeReady: boolean }, request?: Request) {
  if (name === "klik" || name === "baris_galaksion" || name === "ekspor" || name === "ringkasan_tag") {
    const baris = await import("@/lib/affiliate/baris.server");
    const dari = String(args.dari ?? "");
    const sampai = String(args.sampai ?? "");
    if (name === "klik") {
      return baris.bacaKlik({
        dari, sampai,
        akun: args.akun ? String(args.akun) : undefined,
        tag: args.tag ? String(args.tag) : undefined,
        cursor: args.cursor ? String(args.cursor) : undefined,
        limit: args.limit ? Number(args.limit) : undefined,
      });
    }
    if (name === "baris_galaksion") {
      return baris.bacaGalaksion({
        dari, sampai,
        koneksi: args.koneksi ? String(args.koneksi) : undefined,
        zona: args.zona ? String(args.zona) : undefined,
        cursor: args.cursor ? String(args.cursor) : undefined,
        limit: args.limit ? Number(args.limit) : undefined,
      });
    }
    if (name === "ringkasan_tag") {
      return baris.ringkasanTag({ dari, sampai, akun: args.akun ? String(args.akun) : undefined });
    }
    const jenis = String(args.jenis ?? "");
    const format = String(args.format ?? "");
    if (jenis !== "pesanan" && jenis !== "klik" && jenis !== "galaksion") throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    if (format !== "csv" && format !== "xlsx") throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    const { siapkanUnduh } = await import("@/lib/affiliate/ekspor.server");
    return siapkanUnduh("mcp", {
      jenis, format, dari, sampai,
      akun: args.akun ? String(args.akun) : undefined,
      koneksi: args.koneksi ? String(args.koneksi) : undefined,
      zona: args.zona ? String(args.zona) : undefined,
      status: args.status ? String(args.status) : undefined,
      tag: args.tag ? String(args.tag) : undefined,
    }, request);
  }
  const svc = await import("@/lib/affiliate/service.server");
  if (name === "daftar_akun") {
    return svc.listAccountsForMcp({
      cari: args.cari ? String(args.cari) : undefined,
      status: args.status ? String(args.status) : undefined,
      folder: args.folder ? String(args.folder) : undefined,
      urut: args.urut ? String(args.urut) : undefined,
    });
  }
  if (name === "buka_situs") {
    const akun = String(args.akun ?? "");
    const path = String(args.path ?? "");
    if (!akun || !path) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    const query = args.query && typeof args.query === "object" ? args.query as Record<string, unknown> : undefined;
    return svc.bukaSitusAkun(akun, path, args.metode ? String(args.metode) : undefined, query);
  }
  if (name === "cek_token") {
    const akun = String(args.akun ?? "");
    if (!akun) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    return svc.checkTokenByName(akun);
  }
  if (name === "tarik_sekarang") {
    if (args.akun == null || args.akun === "") throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    const akun = akunSemua(args.akun);
    return svc.startPullForMcp(akun, args.dari ? String(args.dari) : "", args.sampai ? String(args.sampai) : "", args.laporan);
  }
  if (name === "tarik_semua_akun") {
    return svc.tarikSemuaAkun({
      role: "owner",
      ownerId: "mcp",
      akun: akunSemua(args.akun),
      dari: args.dari ? String(args.dari) : undefined,
      sampai: args.sampai ? String(args.sampai) : undefined,
      semuaPemilik: true,
      laporan: args.laporan,
    });
  }
  if (name === "status_tarik") {
    const job = await svc.statusTarikMcp({
      jobId: args.jobId ? String(args.jobId) : undefined,
      akun: args.akun ? String(args.akun) : undefined,
    });
    if ("aktif" in job) return job;
    return {
      status: job.status,
      hasil: job.hasil.map(({ label, tanggal, status, jumlahBaris, errorCode, detail, halaman, pageSize }) => ({
        label,
        ...(tanggal ? { tanggal } : {}),
        status,
        jumlahBaris,
        errorCode,
        ...(halaman ? { halaman, pageSize } : {}),
        ...(detail ? { detail } : {}),
      })),
    };
  }
  if (name === "batal_tarik") {
    const akun = args.akun ? String(args.akun) : undefined;
    const jobId = args.jobId ? String(args.jobId) : undefined;
    return svc.batalTarik({ akun, jobId });
  }
  if (name === "ringkasan") {
    const { normalLaporan } = await import("@/lib/affiliate/service.server");
    const akun = args.akun == null || args.akun === "" ? undefined : akunSemua(args.akun);
    const laporan = args.laporan == null ? undefined : normalLaporan(args.laporan);
    return svc.ringkasan(null, String(args.dari ?? ""), String(args.sampai ?? ""), akun === "semua" ? undefined : akun, laporan);
  }
  if (name === "konversi") {
    const { normalLaporan } = await import("@/lib/affiliate/service.server");
    const akun = args.akun == null || args.akun === "" ? undefined : akunSemua(args.akun);
    const laporan = args.laporan == null ? undefined : normalLaporan(args.laporan);
    return svc.konversi({
      ownerId: null,
      dari: String(args.dari ?? ""),
      sampai: String(args.sampai ?? ""),
      akun: akun === "semua" ? undefined : akun,
      laporan,
      status: args.status ? String(args.status) : undefined,
      cursor: args.cursor ? String(args.cursor) : undefined,
      limit: args.limit ? Number(args.limit) : undefined,
    });
  }
  if (name === "info_sumber_shopee") return svc.infoSumberShopee();
  if (name === "panggil_shopee") {
    const { q } = await import("@/lib/affiliate/db.server");
    const owners = await q<{ id: string }>(
      `select id from admin_users where role = 'owner' order by created_at asc limit 1`,
    );
    return svc.panggilShopee(args, owners[0]?.id ?? "mcp");
  }
  const { q } = await import("@/lib/affiliate/db.server");
  const owners = await q<{ id: string; email: string; name: string; role: string }>(
    `select id, email, name, role from admin_users where role = 'owner' order by created_at asc limit 1`,
  );
  const owner = owners[0];
  if (!owner) throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
  if (name === "daftar_koneksi") {
    const { listKoneksi } = await import("@/lib/koneksi/service.server");
    const items = await listKoneksi(owner, null);
    const folder = args.folder ? String(args.folder) : "";
    const jenis = args.jenis ? String(args.jenis) : "";
    const cari = args.cari ? String(args.cari).trim().toLowerCase() : "";
    const status = args.status ? String(args.status) : "";
    const urut = args.urut ? String(args.urut) : "nama";
    const golongan = (nilai: string, kode: string | null) => {
      if (kode === "SOURCE_UNAVAILABLE" || /^SOURCE_HTTP_5\d\d$/.test(kode ?? "")) return "gangguan";
      if (nilai === "valid") return "valid";
      if (nilai === "kedaluwarsa" || nilai === "invalid") return "perlu_kunci";
      if (nilai === "error") return "galat";
      return "belum_dicek";
    };
    const list = items
      .filter((item) => !folder || item.folderId === folder || item.namaFolder === folder)
      .filter((item) => !jenis || item.jenis === jenis)
      .filter((item) => !cari || item.nama.toLowerCase().includes(cari))
      .filter((item) => !status || golongan(item.status, item.errorTerakhir) === status)
      .map((item) => ({
        id: item.id,
        nama: item.nama,
        jenis: item.jenis,
        folder: item.namaFolder,
        host: item.host,
        caraKunci: item.caraKunci,
        pathDiizinkan: item.pathDiizinkan,
        bolehTulis: item.bolehTulis,
        status: item.status,
        dicekPada: item.dicekPada,
        aktifSejak: item.aktifSejak,
        aktifHari: item.aktifHari,
        uptime30: item.uptime30,
        kunciHint: item.kunciHint,
        batasPerJam: item.batasPerJam,
      }));
    const rank = (nilai: string) => (nilai === "valid" ? 0 : nilai === "error" ? 1 : nilai === "kedaluwarsa" ? 2 : 3);
    list.sort((a, b) => {
      if (urut === "cek") return (b.dicekPada ?? "").localeCompare(a.dicekPada ?? "");
      if (urut === "status") return rank(a.status) - rank(b.status) || a.nama.localeCompare(b.nama, "id");
      return a.nama.localeCompare(b.nama, "id");
    });
    return list;
  }
  if (name === "panggil_api") {
    const { findKoneksi } = await import("@/lib/koneksi/service.server");
    const { panggilKoneksi } = await import("@/lib/koneksi/engine.server");
    const { decryptToken } = await import("@/lib/affiliate/crypto.server");
    const koneksi = String(args.koneksi ?? "");
    const path = String(args.path ?? "");
    const metode = String(args.metode ?? "GET").toUpperCase();
    if (!koneksi || !path) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(metode)) {
      throw new AppError(400, "VALIDATION_ERROR", "Metode tidak valid", { metode: "GET, POST, PUT, PATCH, atau DELETE" });
    }
    if (metode === "GET" && args.body !== undefined) {
      throw new AppError(400, "VALIDATION_ERROR", "GET tidak membawa body", { body: "Kosongkan body untuk GET" });
    }
    if (args.query != null && (typeof args.query !== "object" || Array.isArray(args.query))) {
      throw new AppError(400, "VALIDATION_ERROR", "Query tidak valid", { query: "Objek" });
    }
    if (args.basis != null && args.basis !== "adv" && args.basis !== "ssp") {
      throw new AppError(400, "VALIDATION_ERROR", "Basis Clickadu tidak valid", { basis: "adv atau ssp" });
    }
    const row = await findKoneksi(owner, koneksi);
    if (!row) throw new AppError(404, "KONEKSI_TIDAK_ADA", "Koneksi tidak ditemukan.");
    if (row.jenis === "shopee") {
      throw new AppError(400, "VALIDATION_ERROR", "Jenis koneksi ini tidak bisa dipanggil.", { jenis: "Tidak didukung." });
    }
    const secret = decryptToken(row.kunci_enc);
    const result = await panggilKoneksi({
      row,
      secret,
      metode,
      path,
      query: (args.query ?? undefined) as Record<string, string> | undefined,
      body: args.body,
      header: args.header,
      asal: "mcp",
      basis: args.basis === "ssp" || args.basis === "adv" ? args.basis : undefined,
      ownerId: owner.id,
      bebasPath: true,
    });
    return { statusHttp: result.statusHttp, headerAman: result.headerAman, data: result.data, dipotong: result.dipotong };
  }
  if (name === "tarik_iklan") {
    const { startTarik } = await import("@/lib/koneksi/ads.server");
    return startTarik(owner, String(args.sumber ?? ""), args.koneksi ? String(args.koneksi) : undefined, String(args.dari ?? ""), String(args.sampai ?? ""), request);
  }
  if (name === "status_tarik_iklan") {
    const { statusTarik } = await import("@/lib/koneksi/ads.server");
    return statusTarik(owner, String(args.jobId ?? ""));
  }
  if (name === "ringkasan_iklan") {
    const { ringkasanIklan } = await import("@/lib/koneksi/ads.server");
    return ringkasanIklan(owner, String(args.dari ?? ""), String(args.sampai ?? ""), String(args.grupBy ?? "hari"), args.sumber ? String(args.sumber) : undefined, args.koneksi ? String(args.koneksi) : undefined);
  }
  if (name === "ringkasan_zona") {
    const { ringkasanZona } = await import("@/lib/koneksi/ads.server");
    return ringkasanZona(owner, String(args.dari ?? ""), String(args.sampai ?? ""), args.sumber ? String(args.sumber) : undefined, args.koneksi ? String(args.koneksi) : undefined, args.kampanye ? String(args.kampanye) : undefined);
  }
  if (name === "saldo_iklan") {
    const { saldoIklan } = await import("@/lib/koneksi/ads.server");
    return saldoIklan(owner, args.sumber ? String(args.sumber) : undefined, args.koneksi ? String(args.koneksi) : undefined);
  }
  if (name === "tarik_afiliasi") {
    const { startAfiliasi } = await import("@/lib/koneksi/ads.server");
    return startAfiliasi(owner, String(args.sumber ?? "ecomobi"), args.koneksi ? String(args.koneksi) : undefined, String(args.dari ?? ""), String(args.sampai ?? ""), request);
  }
  if (name === "ringkasan_biaya_pendapatan") {
    const { ringkasanBiaya } = await import("@/lib/koneksi/ads.server");
    const kurs = args.kurs == null || args.kurs === "" ? undefined : Number(args.kurs);
    return ringkasanBiaya(owner, String(args.dari ?? ""), String(args.sampai ?? ""), kurs);
  }
  if (name === "atur_cek_otomatis") {
    const { simpanPengaturanCek, bacaPengaturanCek } = await import("@/lib/status/riwayat.server");
    if (args.aktif == null && args.menit == null) return bacaPengaturanCek();
    if (typeof args.aktif !== "boolean" || args.menit == null) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    return simpanPengaturanCek(args.aktif, Number(args.menit));
  }
  if (name === "riwayat_status") {
    const { daftarRiwayat } = await import("@/lib/status/riwayat.server");
    return daftarRiwayat({
      ref: args.ref ? String(args.ref) : undefined,
      dari: args.dari ? String(args.dari) : undefined,
      sampai: args.sampai ? String(args.sampai) : undefined,
    });
  }
  if (name === "daftar_galat") {
    const { bacaGalat } = await import("@/lib/koneksi/galat.server");
    return bacaGalat(owner, {
      koneksi: args.koneksi ? String(args.koneksi) : undefined,
      kode: args.kode ? String(args.kode) : undefined,
      dari: args.dari ? String(args.dari) : undefined,
      sampai: args.sampai ? String(args.sampai) : undefined,
      belumDilihat: args.belumDilihat === true,
    });
  }
  if (name === "atur_folder") {
    const { aturFolder } = await import("@/lib/koneksi/service.server");
    const ids = Array.isArray(args.ids) ? args.ids.map((id) => String(id)) : undefined;
    return aturFolder(owner, {
      aksi: args.aksi ? String(args.aksi) : "",
      nama: args.nama ? String(args.nama) : undefined,
      folder: args.folder ? String(args.folder) : undefined,
      id: args.id ? String(args.id) : undefined,
      arah: args.arah ? String(args.arah) : undefined,
      ids,
    });
  }
  if (name === "pindah_koneksi") {
    const { pindahKoneksi, pindahAkunShopee } = await import("@/lib/koneksi/service.server");
    const jenis = args.jenis === "shopee" ? "shopee" : "koneksi";
    const id = String(args.id ?? args.koneksi ?? "");
    if (!id) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    const folderMentah = args.folderId !== undefined ? args.folderId : args.folder;
    const folder = folderMentah == null || folderMentah === "" ? null : String(folderMentah);
    if (jenis === "shopee") return { item: await pindahAkunShopee(owner, id, folder) };
    const item = await pindahKoneksi(owner, id, folder);
    return { id: item.id, nama: item.nama, folderId: item.folderId, namaFolder: item.namaFolder, urutan: item.urutan };
  }
  if (name === "daftar_log") {
    const { logPanggilan } = await import("@/lib/koneksi/service.server");
    return logPanggilan(owner, {
      limit: args.limit ? Number(args.limit) : undefined,
      koneksi: args.koneksi ? String(args.koneksi) : undefined,
      sebelum: args.sebelum ? String(args.sebelum) : undefined,
    });
  }
  if (name === "cek_semua") {
    const { jalankanCekOtomatis } = await import("@/lib/status/cek-otomatis.server");
    return jalankanCekOtomatis({ paksa: true, cepat: true });
  }
  if (name === "ganti_kunci") {
    if (!request) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    const id = String(args.id ?? "");
    if (!id || (args.kunci == null && args.password == null && args.email == null)) {
      throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    }
    const { updateKoneksi } = await import("@/lib/koneksi/service.server");
    const item = await updateKoneksi(owner, request, id, {
      kunci: args.kunci,
      email: args.email,
      password: args.password,
    });
    return { id: item.id, nama: item.nama, status: item.status, kunciHint: item.kunciHint };
  }
  if (name === "ganti_token") {
    const akun = String(args.akun ?? "").trim();
    const token = String(args.token ?? "");
    if (!akun || !token.trim()) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    const rows = await q<{ id: string; owner_user_id: string }>(
      `select id, owner_user_id from affiliate_accounts
       where deleted_at is null and (id::text = $1 or lower(label) = lower($1))
       limit 1`,
      [akun],
    );
    const row = rows[0];
    if (!row) throw new AppError(404, "NOT_FOUND", "Data tidak ditemukan.");
    const item = await svc.updateAccount(row.owner_user_id, row.id, { token });
    return { id: item.id, label: item.label, tokenHint: item.tokenHint, tokenStatus: item.tokenStatus };
  }
  if (name === "tambah_koneksi") {
    if (!request) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    const { createKoneksi } = await import("@/lib/koneksi/service.server");
    const item = await createKoneksi(owner, request, args);
    return { id: item.id, nama: item.nama, jenis: item.jenis, status: item.status, folderId: item.folderId };
  }
  if (name === "hapus_koneksi") {
    if (args.konfirmasi !== true) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    const id = String(args.id ?? "");
    if (!id) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    if (!request) throw new AppError(400, "BAD_ARGS", "Argumen tidak valid");
    if (args.jenis === "shopee") {
      await svc.deleteAccount(owner.id, id);
      return { ok: true };
    }
    const { deleteKoneksi } = await import("@/lib/koneksi/service.server");
    await deleteKoneksi(owner, request, id);
    return { ok: true };
  }
  if (name === "sinkron_saldo") {
    const { sinkronSemuaSaldo } = await import("@/lib/koneksi/ads.server");
    return sinkronSemuaSaldo(owner, true);
  }
  if (name === "atur_sinkron_saldo") {
    const { bacaMenitSinkron, simpanMenitSinkron } = await import("@/lib/koneksi/ads.server");
    if (args.menit == null) return { menit: await bacaMenitSinkron() };
    return { menit: await simpanMenitSinkron(Number(args.menit)) };
  }
  if (name === "jadwal_tarik") {
    const { bacaJadwalTarik, simpanJadwalTarik } = await import("@/lib/koneksi/ads.server");
    const ada = ["aktif", "jam", "setiap", "pengiklan", "affiliate", "shopee", "laporan"].some((key) => args[key] != null);
    if (!ada) return { item: await bacaJadwalTarik() };
    return { item: await simpanJadwalTarik(args) };
  }
  if (name === "ringkasan_afiliasi") {
    const { ringkasEcomobi } = await import("@/lib/koneksi/ads.server");
    return ringkasEcomobi(owner, String(args.dari ?? ""), String(args.sampai ?? ""));
  }
  if (name === "urutkan_isi_folder") {
    const { urutkanIsiFolder } = await import("@/lib/koneksi/service.server");
    const items = Array.isArray(args.items) ? (args.items as Array<{ jenis?: string; id?: string }>) : [];
    const folderId = args.folderId == null || args.folderId === "" ? null : String(args.folderId);
    return urutkanIsiFolder(owner, folderId, items);
  }
  throw new AppError(404, "UNKNOWN_TOOL", "Tool tidak dikenal");
}
