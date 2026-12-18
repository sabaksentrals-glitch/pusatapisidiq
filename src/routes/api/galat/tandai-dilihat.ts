import { createFileRoute } from "@tanstack/react-router";
import { AppError } from "@/lib/affiliate/config.server";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser } from "@/lib/affiliate/admin-session.server";
import { assertCanWrite } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/galat/tandai-dilihat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await requireUser();
          assertCanWrite(user, request);
          const body = (await request.json().catch(() => ({}))) as { sampai?: string };
          if (user.role !== "owner" && user.role !== "admin") {
            throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.");
          }
          const { tandaiGalatSampai } = await import("@/lib/koneksi/galat.server");
          return json(200, await tandaiGalatSampai(body.sampai), "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
