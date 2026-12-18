import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";
import { assertCanWrite } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/koneksi/$id/folder")({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        try {
          const user = await requireUser();
          assertCanWrite(user, request);
          const body = (await request.json()) as { folderId?: string | null };
          const { pindahKoneksi } = await import("@/lib/koneksi/service.server");
          const folder = body.folderId == null || body.folderId === "" ? null : String(body.folderId);
          const item = await pindahKoneksi(user, params.id, folder);
          return json(200, { item }, "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
