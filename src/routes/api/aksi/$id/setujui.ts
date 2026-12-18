import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/aksi/$id/setujui")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          const { setujuiAksi } = await import("@/lib/koneksi/ads.server");
          return json(200, await setujuiAksi(user, request, params.id), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
