import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";
import { assertCanWrite } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/folder/urutan")({
  server: {
    handlers: {
      PUT: async ({ request }) => {
        try {
          const user = await requireUser();
          assertCanWrite(user, request);
          const body = (await request.json()) as { ids?: string[] };
          const { urutkanFolder } = await import("@/lib/koneksi/service.server");
          return json(200, await urutkanFolder(body.ids ?? []), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
