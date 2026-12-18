import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";

export const Route = createFileRoute("/api/template-koneksi")({
  server: {
    handlers: {
      GET: async () => {
        try {
          await requireUser();
          const { listTemplates } = await import("@/lib/koneksi/service.server");
          return json(200, { items: listTemplates() }, "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
