import { createFileRoute } from "@tanstack/react-router";

function missing(): Response {
  return new Response(
    JSON.stringify({ error: { code: "CONFIG_MISSING", message: "Layanan belum siap." } }),
    {
      status: 503,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    },
  );
}

export const Route = createFileRoute("/api/session")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!process.env.NEON_DATABASE_URL?.trim()
          || (process.env.SHOPEE_TOKEN_KEY ?? "").length < 32
          || (process.env.MCP_API_KEY ?? "").length < 32
          || !(process.env.OWNER_SETUP_CODE ?? "").trim()) {
          return missing();
        }
        const { sessionResponse } = await import("@/lib/affiliate/admin-session.server");
        return sessionResponse(request);
      },
    },
  },
});
