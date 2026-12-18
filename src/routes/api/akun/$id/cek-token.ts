import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireAdminId } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/akun/$id/cek-token")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        try {
          const userId = await requireAdminId();
          assertSameOrigin(request);
          const { checkToken } = await import("@/lib/affiliate/service.server");
          return json(200, await checkToken(userId, params.id), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
