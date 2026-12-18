import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { assertWriter, requireUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/koneksi/$id/cek")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          assertWriter(user);
          const { checkKoneksi } = await import("@/lib/koneksi/service.server");
          return json(200, await checkKoneksi(user, params.id), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
