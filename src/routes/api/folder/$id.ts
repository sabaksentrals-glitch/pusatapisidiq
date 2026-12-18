import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/folder/$id")({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          const body = (await request.json()) as { nama?: string; urutan?: number; arah?: string };
          const { updateFolder } = await import("@/lib/koneksi/service.server");
          return json(200, { item: await updateFolder(user, request, params.id, body) }, "data");
        } catch (err) {
          return fail(err);
        }
      },
      DELETE: async ({ request, params }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          const { deleteFolder } = await import("@/lib/koneksi/service.server");
          return json(200, await deleteFolder(user, request, params.id), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
