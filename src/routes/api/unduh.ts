import { createFileRoute } from "@tanstack/react-router";
import { AppError } from "@/lib/affiliate/config.server";
import { fail } from "@/lib/affiliate/http";
import { readSession } from "@/lib/affiliate/admin-session.server";

export const Route = createFileRoute("/api/unduh")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const url = new URL(request.url);
          const token = url.searchParams.get("t") ?? "";
          const { bacaTautan } = await import("@/lib/affiliate/baris.server");
          const { badanUnduh } = await import("@/lib/affiliate/ekspor.server");
          if (token) {
            const tautan = await bacaTautan(token);
            if (!tautan) throw new AppError(403, "FORBIDDEN", "Tautan unduh tidak berlaku.");
            return badanUnduh(tautan);
          }
          const user = await readSession(request);
          if (!user) throw new AppError(401, "UNAUTHENTICATED", "Silakan masuk dulu.");
          if (user.role !== "owner" && user.role !== "admin") {
            throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
          }
          const jenis = url.searchParams.get("jenis");
          const format = url.searchParams.get("format");
          if (jenis !== "pesanan" && jenis !== "klik" && jenis !== "galaksion") {
            throw new AppError(400, "VALIDATION_ERROR", "Jenis unduhan tidak valid");
          }
          if (format !== "csv" && format !== "xlsx") throw new AppError(400, "VALIDATION_ERROR", "Format tidak valid");
          return badanUnduh({
            jenis,
            format,
            dari: url.searchParams.get("dari") ?? "",
            sampai: url.searchParams.get("sampai") ?? "",
            akun: url.searchParams.get("akun") ?? undefined,
            koneksi: url.searchParams.get("koneksi") ?? undefined,
            zona: url.searchParams.get("zona") ?? undefined,
            status: url.searchParams.get("status") ?? undefined,
            tag: url.searchParams.get("tag") ?? undefined,
          });
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
