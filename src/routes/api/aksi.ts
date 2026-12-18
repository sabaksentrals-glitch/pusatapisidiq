import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";

export const Route = createFileRoute("/api/aksi")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await requireUser();
          const url = new URL(request.url);
          const { listAksi } = await import("@/lib/koneksi/ads.server");
          const limit = Number(url.searchParams.get("limit") ?? "50");
          return json(200, await listAksi(user, url.searchParams.get("status") ?? "menunggu", limit), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
