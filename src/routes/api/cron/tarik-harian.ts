import { createHash, timingSafeEqual } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { AppError } from "@/lib/affiliate/config.server";
import { fail, json } from "@/lib/affiliate/http";

function cronGate(request: Request): void {
  const secret = process.env.CRON_SECRET ?? "";
  if (!secret.trim()) throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
  const header = request.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : "";
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(secret).digest();
  if (!given || !timingSafeEqual(a, b)) throw new AppError(401, "UNAUTHENTICATED", "Tidak diizinkan.");
}

async function run(request: Request) {
  cronGate(request);
  const { bersihkanDataLama } = await import("@/lib/affiliate/retensi.server");
  await bersihkanDataLama().catch(() => undefined);
  const { startHarian } = await import("@/lib/koneksi/ads.server");
  return json(200, await startHarian(request));
}

export const Route = createFileRoute("/api/cron/tarik-harian")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await run(request);
        } catch (err) {
          return fail(err);
        }
      },
      POST: async ({ request }) => {
        try {
          return await run(request);
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
