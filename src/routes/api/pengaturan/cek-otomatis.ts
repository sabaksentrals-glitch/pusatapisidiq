import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { assertWriter, requireUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/pengaturan/cek-otomatis")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          assertWriter(user);
          const { bacaPengaturanCek } = await import("@/lib/status/riwayat.server");
          return json(200, await bacaPengaturanCek(), "data");
        } catch (err) {
          return fail(err);
        }
      },
      POST: async ({ request }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          assertWriter(user);
          const body = (await request.json()) as { aktif?: boolean; menit?: number };
          const { simpanPengaturanCek } = await import("@/lib/status/riwayat.server");
          return json(200, await simpanPengaturanCek(Boolean(body.aktif), Number(body.menit)), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
