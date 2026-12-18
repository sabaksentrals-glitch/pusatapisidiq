import { createFileRoute } from "@tanstack/react-router";
import { fail } from "@/lib/affiliate/http";

function missing(): Response {
  return new Response(
    JSON.stringify({ error: { code: "CONFIG_MISSING", message: "Layanan belum siap." } }),
    {
      status: 503,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    },
  );
}

export const Route = createFileRoute("/api/daftar")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!process.env.NEON_DATABASE_URL?.trim()) return missing();
        if (!(process.env.OWNER_SETUP_CODE ?? "").trim()) return missing();
        if ((process.env.SHOPEE_TOKEN_KEY ?? "").length < 32) return missing();
        try {
          const { registerResponse } = await import("@/lib/affiliate/admin-session.server");
          return await registerResponse(request);
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
