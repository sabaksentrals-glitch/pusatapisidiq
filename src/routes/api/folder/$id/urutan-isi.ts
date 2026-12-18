import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";
import { assertCanWrite } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/folder/$id/urutan-isi")({
  server: {
    handlers: {
      PUT: async ({ request, params }) => {
        try {
          const user = await requireUser();
          assertCanWrite(user, request);
          const body = (await request.json()) as { items?: Array<{ jenis?: string; id?: string }> };
          const { urutkanIsiFolder } = await import("@/lib/koneksi/service.server");
          return json(200, await urutkanIsiFolder(user, params.id, body.items ?? []), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
