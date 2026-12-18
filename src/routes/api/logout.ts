import { createFileRoute } from "@tanstack/react-router";
import { logoutResponse } from "@/lib/affiliate/admin-session.server";

export const Route = createFileRoute("/api/logout")({
  server: {
    handlers: {
      POST: async ({ request }) => logoutResponse(request),
    },
  },
});
