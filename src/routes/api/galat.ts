import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";

export const Route = createFileRoute("/api/galat")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await requireUser();
          const url = new URL(request.url);
          const { bacaGalat } = await import("@/lib/koneksi/galat.server");
          return json(200, await bacaGalat(user, {
            ref: url.searchParams.get("ref") ?? undefined,
            koneksi: url.searchParams.get("koneksi") ?? undefined,
            kode: url.searchParams.get("kode") ?? undefined,
            dari: url.searchParams.get("dari") ?? undefined,
            sampai: url.searchParams.get("sampai") ?? undefined,
            belumDilihat: url.searchParams.get("belumDilihat") === "1",
            cursor: url.searchParams.get("cursor") ?? undefined,
          }), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
