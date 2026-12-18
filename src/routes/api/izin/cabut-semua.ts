import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/izin/cabut-semua")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          const { cabutSemua } = await import("@/lib/koneksi/ads.server");
          return json(200, await cabutSemua(user, request), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
