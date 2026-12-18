import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { requireAdminId } from "@/lib/affiliate/admin-session.server";
import { assertSameOrigin } from "@/lib/koneksi/access.server";

export const Route = createFileRoute("/api/akun")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const userId = await requireAdminId();
          const { listAccounts } = await import("@/lib/affiliate/service.server");
          return json(200, { items: await listAccounts(userId) }, "data");
        } catch (err) {
          return fail(err);
        }
      },
      POST: async ({ request }) => {
        try {
          const userId = await requireAdminId();
          assertSameOrigin(request);
          const body = (await request.json()) as { label?: string; token?: string };
          const { createAccount } = await import("@/lib/affiliate/service.server");
          const item = await createAccount(userId, body.label, body.token);
          return json(201, { item }, "data");
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
