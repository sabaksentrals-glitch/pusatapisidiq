import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/log-panggilan")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await requireUser();
          const url = new URL(request.url);
          if (url.searchParams.get("galat") === "1") {
            const { daftarGalat } = await import("@/lib/koneksi/galat.server");
            return json(200, await daftarGalat(user, {
              koneksi: url.searchParams.get("koneksi") ?? undefined,
              kode: url.searchParams.get("kode") ?? undefined,
              dari: url.searchParams.get("dari") ?? undefined,
              sampai: url.searchParams.get("sampai") ?? undefined,
              ringkas: url.searchParams.get("ringkas") === "1",
            }), "data");
          }
          const limit = url.searchParams.get("limit");
          const { logPanggilan } = await import("@/lib/koneksi/service.server");
          return json(200, await logPanggilan(user, {
            limit: limit ? Number(limit) : undefined,
            sebelum: url.searchParams.get("sebelum") ?? undefined,
            koneksi: url.searchParams.get("koneksi") ?? undefined,
          }), "data");
        } catch (err) {
          return fail(err);
        }
      },
      POST: async ({ request }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          if (user.role !== "owner" && user.role !== "admin") {
            const { AppError } = await import("@/lib/affiliate/config.server");
            throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.");
          }
          const body = (await request.json().catch(() => null)) as { dilihat?: boolean } | null;
          if (!body || body.dilihat !== true) {
            const { AppError } = await import("@/lib/affiliate/config.server");
            throw new AppError(400, "VALIDATION_ERROR", "Permintaan tidak valid");
          }
          const { tandaiGalatDilihat } = await import("@/lib/koneksi/galat.server");
          return json(200, await tandaiGalatDilihat(), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
