import { AppError, errorBody } from "./config.server";

export function json(status: number, body: unknown, kind: "error" | "data" = "error"): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "strict-origin-when-cross-origin",
      "cache-control": kind === "error" ? "no-store" : "private, no-cache",
    },
  });
}

export function fail(err: unknown): Response {
  if (err instanceof AppError) return json(err.status, errorBody(err));
  return json(500, { error: { code: "INTERNAL", message: "Terjadi kesalahan, coba lagi." } });
}
