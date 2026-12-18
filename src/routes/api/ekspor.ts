import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";
import type { FilterUnduh } from "@/lib/affiliate/baris.server";

export const Route = createFileRoute("/api/ekspor")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          assertSameOrigin(request);
          const user = await requireUser();
          if (user.role !== "owner" && user.role !== "admin") {
            return json(403, { error: { code: "FORBIDDEN", message: "Kamu tidak punya akses" } });
          }
          const body = (await request.json()) as Partial<FilterUnduh>;
          const jenis = body.jenis;
          const format = body.format;
          if (jenis !== "pesanan" && jenis !== "klik" && jenis !== "galaksion" && jenis !== "iklan") {
            return json(400, { error: { code: "VALIDATION_ERROR", message: "Jenis unduhan tidak valid" } });
          }
          if (format !== "csv" && format !== "xlsx") {
            return json(400, { error: { code: "VALIDATION_ERROR", message: "Format tidak valid" } });
          }
          const { siapkanUnduh } = await import("@/lib/affiliate/ekspor.server");
          const item = await siapkanUnduh(user.id, {
            jenis,
            format,
            dari: String(body.dari ?? ""),
            sampai: String(body.sampai ?? ""),
            akun: body.akun ? String(body.akun) : undefined,
            koneksi: body.koneksi ? String(body.koneksi) : undefined,
            zona: body.zona ? String(body.zona) : undefined,
            status: body.status ? String(body.status) : undefined,
            tag: body.tag ? String(body.tag) : undefined,
          }, request);
          return json(200, item, "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
