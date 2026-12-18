import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/koneksi/$id")({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          const body = (await request.json()) as Record<string, unknown>;
          const { updateKoneksi } = await import("@/lib/koneksi/service.server");
          return json(200, { item: await updateKoneksi(user, request, params.id, body) }, "data");
        } catch (err) {
          return fail(err);
        }
      },
      DELETE: async ({ request, params }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          const { deleteKoneksi } = await import("@/lib/koneksi/service.server");
          await deleteKoneksi(user, request, params.id);
          return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
