import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/folder")({
  server: {
    handlers: {
      GET: async () => {
        try {
          await requireUser();
          const { listFolders } = await import("@/lib/koneksi/service.server");
          return json(200, { items: await listFolders() }, "data");
        } catch (err) {
          return fail(err);
        }
      },
      POST: async ({ request }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          const body = (await request.json()) as { nama?: string; urutan?: number };
          const { createFolder } = await import("@/lib/koneksi/service.server");
          return json(201, { item: await createFolder(user, request, body) }, "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
