import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { assertWriter, requireUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/koneksi/$id/interval")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          assertWriter(user);
          const body = (await request.json()) as { menit?: number | null };
          const menit = body.menit == null ? null : Number(body.menit);
          const { setIntervalKoneksi } = await import("@/lib/koneksi/service.server");
          return json(200, { item: await setIntervalKoneksi(user, params.id, menit) }, "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
