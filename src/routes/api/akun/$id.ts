import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireAdminId } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/akun/$id")({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        try {
          const userId = await requireAdminId();
          assertSameOrigin(request);
          const body = (await request.json()) as { label?: string; token?: string };
          const { updateAccount } = await import("@/lib/affiliate/service.server");
          const item = await updateAccount(userId, params.id, body);
          return json(200, { item }, "data");
        } catch (err) {
          return fail(err);
        }
      },
      DELETE: async ({ request, params }) => {
        try {
          const userId = await requireAdminId();
          assertSameOrigin(request);
          const { deleteAccount } = await import("@/lib/affiliate/service.server");
          await deleteAccount(userId, params.id);
          return new Response(null, {
            status: 204,
            headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" },
          });
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
