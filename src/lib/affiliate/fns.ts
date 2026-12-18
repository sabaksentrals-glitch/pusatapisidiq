import { createServerFn } from "@tanstack/react-start";
import { adminMiddleware } from "@/lib/affiliate/admin-middleware";
import { AppError, errorBody, type ShopeeDetail } from "./config.server";

type Fail = { ok: false; error: { code: string; message: string; fields?: Record<string, string>; detail?: ShopeeDetail } };

function asFail(err: unknown): Fail {
  if (err instanceof AppError) return { ok: false, ...errorBody(err) };
  return { ok: false, error: { code: "INTERNAL", message: "Terjadi kesalahan, coba lagi." } };
}

export const hapusDataTanggal = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { dari: string; sampai: string; bagian?: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") {
        throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      }
      const { hapusTanggalStatistik } = await import("./retensi.server");
      return { ok: true as const, ...(await hapusTanggalStatistik(data.dari, data.sampai, data.bagian ?? "semua")) };
    } catch (err) {
      return asFail(err);
    }
  });

export const cekIsiBerkas = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { dari: string; sampai: string; akun?: string[] }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") {
        throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      }
      const { hitungCekAkun } = await import("./berkas-tarik.server");
      const akun = await hitungCekAkun(data.akun ?? [], data.dari, data.sampai);
      return { ok: true as const, akun };
    } catch (err) {
      return asFail(err);
    }
  });

export const cekJumlahBerkas = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { jenis: "pesanan" | "klik"; dari: string; sampai: string; akun?: string[] }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") {
        throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      }
      const { hitungBerkasAkun } = await import("./berkas-tarik.server");
      const akun = await hitungBerkasAkun(data.akun ?? [], data.dari, data.sampai, data.jenis);
      return { ok: true as const, jenis: data.jenis, akun };
    } catch (err) {
      return asFail(err);
    }
  });

export const bersihkanRetensi = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .handler(async () => {
    try {
      const { bersihkanDataLama } = await import("./retensi.server");
      return { ok: true as const, ...(await bersihkanDataLama()) };
    } catch (err) {
      return asFail(err);
    }
  });

export const barisLihat = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator((input: { jenis: "pesanan" | "klik"; dari: string; sampai: string; akun?: string; cursor?: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      const { bacaKlik, bacaPesanan } = await import("./baris.server");
      const saring = { dari: data.dari, sampai: data.sampai, akun: data.akun || undefined, cursor: data.cursor || undefined, limit: 80 };
      const hasil = data.jenis === "klik" ? await bacaKlik(saring) : await bacaPesanan(saring);
      return { ok: true as const, jenis: data.jenis, ...hasil };
    } catch (err) {
      return asFail(err);
    }
  });

export const homeGate = createServerFn({ method: "GET" }).handler(async () => {
  const { pageConfigReady } = await import("./config.server");
  if (!pageConfigReady()) return { phase: "unready" as const, role: "", who: "" };
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const { readSession } = await import("./admin-session.server");
    const request = getRequest();
    const user = request ? await readSession(request) : null;
    if (!user) return { phase: "login" as const, role: "", who: "" };
    return { phase: "app" as const, role: user.role, who: user.name && !user.name.includes("@") ? user.name : "" };
  } catch {
    return { phase: "login" as const, role: "", who: "" };
  }
});

export const akunList = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    try {
      const { listAccounts } = await import("./service.server");
      return { ok: true as const, items: await listAccounts(context.userId) };
    } catch (err) {
      return asFail(err);
    }
  });

export const buatAdmin = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { name: string; email: string; password: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      const { createAdminByOwner } = await import("./admin-session.server");
      return { ok: true as const, user: await createAdminByOwner(context.userId, data) };
    } catch (err) {
      return asFail(err);
    }
  });

async function simpanKunciMcp(baru: boolean): Promise<{ kunci: string; url: string }> {
  const { q } = await import("./db.server");
  const { randomBytes } = await import("node:crypto");
  const ada = await q<{ nilai: string }>(`select nilai from pengaturan where kunci = 'mcp_kunci'`);
  let kunci = (ada[0]?.nilai ?? "").trim();
  if (baru || kunci.length < 32) {
    const env = (process.env.MCP_API_KEY ?? "").trim();
    kunci = !baru && env.length >= 32 ? env : randomBytes(32).toString("hex");
    await q(
      `insert into pengaturan (kunci, nilai) values ('mcp_kunci', $1)
       on conflict (kunci) do update set nilai = excluded.nilai`,
      [kunci],
    );
  }
  return { kunci, url: "/mcp" };
}

export const kunciMcpBaca = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    try {
      if (context.role !== "owner") throw new AppError(403, "FORBIDDEN", "Hanya owner yang bisa melihat kunci MCP.");
      return { ok: true as const, ...(await simpanKunciMcp(false)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const kunciMcpBaru = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    try {
      if (context.role !== "owner") throw new AppError(403, "FORBIDDEN", "Hanya owner yang bisa mengganti kunci MCP.");
      return { ok: true as const, ...(await simpanKunciMcp(true)) };
    } catch (err) {
      return asFail(err);
    }
  });

function proxyBersih(raw: unknown): string {
  const teks = String(raw ?? "").trim();
  if (!teks) return "";
  let url: URL;
  try {
    url = new URL(teks);
  } catch {
    throw new AppError(400, "VALIDATION_ERROR", "Format proxy tidak dikenali. Contoh: http://user:sandi@host:8000");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new AppError(400, "VALIDATION_ERROR", "Proxy harus diawali http:// atau https://");
  }
  const host = url.hostname.toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".local") || /^(10\.|127\.|0\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host)) {
    throw new AppError(400, "VALIDATION_ERROR", "Host proxy tidak diizinkan.");
  }
  return url.toString();
}

export const proxySitusBaca = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    try {
      if (context.role !== "owner") throw new AppError(403, "FORBIDDEN", "Hanya owner yang bisa melihat proxy.");
      const { q } = await import("./db.server");
      const rows = await q<{ nilai: string }>(`select nilai from pengaturan where kunci = 'situs_proxy'`);
      const nilai = (rows[0]?.nilai ?? "").trim();
      let host = "";
      if (nilai) {
        try {
          const url = new URL(nilai);
          host = url.port ? `${url.hostname}:${url.port}` : url.hostname;
        } catch {
          host = "";
        }
      }
      return { ok: true as const, ada: Boolean(nilai), host };
    } catch (err) {
      return asFail(err);
    }
  });

export const proxySitusSimpan = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { proxy: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner") throw new AppError(403, "FORBIDDEN", "Hanya owner yang bisa menyimpan proxy.");
      const nilai = proxyBersih(data.proxy);
      const { q } = await import("./db.server");
      if (!nilai) {
        await q(`delete from pengaturan where kunci = 'situs_proxy'`);
        return { ok: true as const, ada: false, host: "" };
      }
      await q(
        `insert into pengaturan (kunci, nilai) values ('situs_proxy', $1)
         on conflict (kunci) do update set nilai = excluded.nilai`,
        [nilai],
      );
      const url = new URL(nilai);
      return { ok: true as const, ada: true, host: url.port ? `${url.hostname}:${url.port}` : url.hostname };
    } catch (err) {
      return asFail(err);
    }
  });

export const akunCreate = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { label: string; token: string; bebas?: boolean }) => input)
  .handler(async ({ context, data }) => {
    try {
      const { createAccount } = await import("./service.server");
      return { ok: true as const, item: await createAccount(context.userId, data.label, data.token, Boolean(data.bebas)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const akunUpdate = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { id: string; label?: string; token?: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      const { updateAccount } = await import("./service.server");
      return {
        ok: true as const,
        item: await updateAccount(context.userId, data.id, { label: data.label, token: data.token }),
      };
    } catch (err) {
      return asFail(err);
    }
  });

export const akunDelete = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((id: string) => id)
  .handler(async ({ context, data }) => {
    try {
      const { deleteAccount } = await import("./service.server");
      await deleteAccount(context.userId, data);
      return { ok: true as const };
    } catch (err) {
      return asFail(err);
    }
  });

export const akunCek = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((id: string) => id)
  .handler(async ({ context, data }) => {
    try {
      const { checkToken } = await import("./service.server");
      return { ok: true as const, ...(await checkToken(context.userId, data)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const tarikMulai = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { akun: string | string[]; dari: string; sampai: string; laporan?: Array<"pesanan" | "klik"> }) => input)
  .handler(async ({ context, data }) => {
    try {
      const { startPull } = await import("./service.server");
      return { ok: true as const, ...(await startPull(context.userId, data.akun, data.dari, data.sampai, data.laporan)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const tarikStatus = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator((jobId: string) => jobId)
  .handler(async ({ data }) => {
    try {
      const { jobStatus } = await import("./service.server");
      return { ok: true as const, ...(await jobStatus(data)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const tarikSemua = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { akun: string[] | "semua"; dari?: string; sampai?: string; laporan?: Array<"pesanan" | "klik"> }) => input)
  .handler(async ({ context, data }) => {
    try {
      const { tarikSemuaAkun } = await import("./service.server");
      return {
        ok: true as const,
        ...(await tarikSemuaAkun({
          role: context.role,
          ownerId: context.userId,
          akun: data.akun,
          dari: data.dari,
          sampai: data.sampai,
          laporan: data.laporan,
        })),
      };
    } catch (err) {
      return asFail(err);
    }
  });

export const tarikSemuaStatus = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator((input: string | { jobId?: string; jobIds?: string[] }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") {
        throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.");
      }
      const { ringkasTarik, ringkasJobs } = await import("./service.server");
      if (typeof data === "string") return { ok: true as const, ...(await ringkasTarik(data)) };
      const ids = data.jobIds?.length ? data.jobIds : data.jobId ? [data.jobId] : [];
      if (ids.length > 1) return { ok: true as const, ...(await ringkasJobs(ids)) };
      return { ok: true as const, ...(await ringkasTarik(ids[0] ?? "")) };
    } catch (err) {
      return asFail(err);
    }
  });

export const tarikBatal = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { akun?: string; jobId?: string; jobIds?: string[]; akunIds?: string[] }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") {
        throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      }
      const { batalTarik } = await import("./service.server");
      return { ok: true as const, ...(await batalTarik(data)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const tampilkanShopee = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { akun: string[]; dari: string; sampai: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") {
        throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      }
      const { tampilkanShopee: simpan } = await import("./service.server");
      return { ok: true as const, ...(await simpan(data.akun, data.dari, data.sampai)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const dataRingkas = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator((input: { akun?: string; dari: string; sampai: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      const { ringkasan } = await import("./service.server");
      return {
        ok: true as const,
        ...(await ringkasan(context.userId, data.dari, data.sampai, data.akun)),
      };
    } catch (err) {
      return asFail(err);
    }
  });

export const dataKonversi = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator((input: { akun?: string; dari: string; sampai: string; status?: string; q?: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      const { konversi } = await import("./service.server");
      return { ok: true as const, ...(await konversi({ ownerId: context.userId, ...data })) };
    } catch (err) {
      return asFail(err);
    }
  });

export const jadwalTarikBaca = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      const { bacaJadwalTarik } = await import("@/lib/koneksi/ads.server");
      return { ok: true as const, item: await bacaJadwalTarik() };
    } catch (err) {
      return asFail(err);
    }
  });

export const jadwalTarikSimpan = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { aktif?: boolean; jam?: number; setiap?: number; pengiklan?: string[]; affiliate?: string[]; shopee?: string[]; laporan?: string[] }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      const { simpanJadwalTarik } = await import("@/lib/koneksi/ads.server");
      return { ok: true as const, item: await simpanJadwalTarik(data) };
    } catch (err) {
      return asFail(err);
    }
  });

export const afiliasiTarik = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { koneksi?: string[]; dari: string; sampai: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") {
        throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      }
      const { startAfiliasi } = await import("@/lib/koneksi/ads.server");
      const { getRequest } = await import("@tanstack/react-start/server");
      const user = { id: context.userId, role: context.role, email: "", name: "" };
      return { ok: true as const, ...(await startAfiliasi(user, "ecomobi", data.koneksi, data.dari, data.sampai, getRequest())) };
    } catch (err) {
      return asFail(err);
    }
  });

export const iklanUlang = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { nama: string; dari: string; sampai: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") {
        throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      }
      const { ulangIklan } = await import("@/lib/koneksi/ads.server");
      const { getRequest } = await import("@tanstack/react-start/server");
      const user = { id: context.userId, role: context.role, email: "", name: "" };
      return { ok: true as const, ...(await ulangIklan(user, data.nama, data.dari, data.sampai, getRequest())) };
    } catch (err) {
      return asFail(err);
    }
  });

export const iklanKampanye = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { nama: string[]; dari: string; sampai: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") {
        throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      }
      const { lengkapiKampanye } = await import("@/lib/koneksi/ads.server");
      const user = { id: context.userId, role: context.role, email: "", name: "" };
      return { ok: true as const, ...(await lengkapiKampanye(user, data.nama, data.dari, data.sampai)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const iklanTarik = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { sumber?: string | string[]; dari: string; sampai: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") {
        throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      }
      const { startTarik } = await import("@/lib/koneksi/ads.server");
      const { getRequest } = await import("@tanstack/react-start/server");
      const user = { id: context.userId, role: context.role, email: "", name: "" };
      return { ok: true as const, ...(await startTarik(user, data.sumber || "semua", undefined, data.dari, data.sampai, getRequest())) };
    } catch (err) {
      return asFail(err);
    }
  });

export const iklanBatal = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((jobId: string) => jobId)
  .handler(async ({ context, data }) => {
    try {
      const { batalTarikIklan } = await import("@/lib/koneksi/ads.server");
      const user = { id: context.userId, role: context.role, email: "", name: "" };
      return { ok: true as const, ...(await batalTarikIklan(user, data)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const iklanTarikStatus = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator((jobId: string) => jobId)
  .handler(async ({ context, data }) => {
    try {
      const { statusTarik } = await import("@/lib/koneksi/ads.server");
      const user = { id: context.userId, role: context.role, email: "", name: "" };
      return { ok: true as const, ...(await statusTarik(user, data)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const afiliasiRingkas = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator((input: { dari: string; sampai: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      const { ringkasEcomobi } = await import("@/lib/koneksi/ads.server");
      const user = { id: context.userId, role: context.role, email: "", name: "" };
      return { ok: true as const, ...(await ringkasEcomobi(user, data.dari, data.sampai)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const iklanSaldo = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    try {
      const { saldoIklan } = await import("@/lib/koneksi/ads.server");
      const user = { id: context.userId, role: context.role, email: "", name: "" };
      return { ok: true as const, ...(await saldoIklan(user)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const iklanSinkron = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      const { sinkronSemuaSaldo } = await import("@/lib/koneksi/ads.server");
      const user = { id: context.userId, role: context.role, email: "", name: "" };
      return { ok: true as const, ...(await sinkronSemuaSaldo(user)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const modalSinkronBaca = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      const { bacaMenitSinkron } = await import("@/lib/koneksi/ads.server");
      return { ok: true as const, menit: await bacaMenitSinkron() };
    } catch (err) {
      return asFail(err);
    }
  });

export const modalSinkronSimpan = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator((input: { menit: number }) => input)
  .handler(async ({ context, data }) => {
    try {
      if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
      const { simpanMenitSinkron } = await import("@/lib/koneksi/ads.server");
      return { ok: true as const, menit: await simpanMenitSinkron(Number(data.menit)) };
    } catch (err) {
      return asFail(err);
    }
  });

export const iklanRingkas = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator((input: { dari: string; sampai: string; grupBy?: string; sumber?: string; koneksi?: string }) => input)
  .handler(async ({ context, data }) => {
    try {
      const { ringkasanIklan } = await import("@/lib/koneksi/ads.server");
      const user = { id: context.userId, role: context.role, email: "", name: "" };
      return {
        ok: true as const,
        ...(await ringkasanIklan(user, data.dari, data.sampai, data.grupBy || "hari", data.sumber, data.koneksi)),
      };
    } catch (err) {
      return asFail(err);
    }
  });
