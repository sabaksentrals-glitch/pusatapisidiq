import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";
import { assertCanWrite } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/akun-shopee/$id/folder")({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        try {
          const user = await requireUser();
          assertCanWrite(user, request);
          const body = (await request.json()) as { folderId?: string | null };
          const { pindahAkunShopee } = await import("@/lib/koneksi/service.server");
          const folder = body.folderId == null || body.folderId === "" ? null : String(body.folderId);
          return json(200, { item: await pindahAkunShopee(user, params.id, folder) }, "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
