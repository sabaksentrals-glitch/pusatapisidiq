import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { assertWriter, requireUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/cek-semua")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          assertWriter(user);
          const { jalankanCekOtomatis } = await import("@/lib/status/cek-otomatis.server");
          return json(200, await jalankanCekOtomatis({ paksa: true, cepat: true }), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});