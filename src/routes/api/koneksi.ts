import { createFileRoute } from "@tanstack/react-router";
import { AppError } from "@/lib/affiliate/config.server";
import { fail, json } from "@/lib/affiliate/http";
import { requireUser, type SessionUser } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

function folderDiminta(raw: string | null): string {
  const value = (raw ?? "").trim();
  if (!value || value === "semua") return "semua";
  return value.slice(0, 40);
}

export const Route = createFileRoute("/api/koneksi")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const started = Date.now();
        let user: SessionUser | null = null;
        let folder = "semua";
        try {
          user = await requireUser();
          const raw = new URL(request.url).searchParams.get("folder_id");
          folder = folderDiminta(raw);
          const { listKoneksi, catatBacaKoneksi } = await import("@/lib/koneksi/service.server");
          const { q } = await import("@/lib/affiliate/db.server");
          let efektif = folder;
          if (folder !== "semua" && folder !== "tanpa") {
            const ada = await q<{ id: string }>(`select id::text as id from folder_koneksi where id::text = $1`, [folder], 2_000);
            if (!ada[0]) efektif = "semua";
          }
          const items = await listKoneksi(user, efektif === "semua" ? null : efektif);
          const meta = {
            total: items.length,
            folderId: efektif,
            userId: user.id.replace(/-/g, "").slice(0, 8),
          };
          void catatBacaKoneksi(user, { folder: efektif, jumlah: items.length, durasiMs: Date.now() - started, status: 200 }).catch((err: unknown) => {
            const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
            console.error(`log daftar koneksi: ${message}`);
          });
          return json(200, { items, meta }, "data");
        } catch (err) {
          if (user) {
            const { catatBacaKoneksi } = await import("@/lib/koneksi/service.server");
            const kode = err instanceof AppError ? err.code : "INTERNAL";
            const status = err instanceof AppError ? err.status : 500;
            void catatBacaKoneksi(user, { folder, jumlah: 0, durasiMs: Date.now() - started, status, kode }).catch(() => undefined);
          }
          return fail(err);
        }
      },
      POST: async ({ request }) => {
        try {
          const user = await requireUser();
          assertSameOrigin(request);
          const body = (await request.json()) as Record<string, unknown>;
          const { createKoneksi } = await import("@/lib/koneksi/service.server");
          return json(201, { item: await createKoneksi(user, request, body) }, "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
