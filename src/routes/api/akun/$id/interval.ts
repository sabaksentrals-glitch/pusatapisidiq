import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { assertWriter, requireUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/akun/$id/interval")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          assertWriter(user);
          const body = (await request.json()) as { menit?: number | null };
          const menit = body.menit == null ? null : Number(body.menit);
          const { setIntervalAkun } = await import("@/lib/affiliate/service.server");
          return json(200, await setIntervalAkun(user.id, params.id, menit), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
