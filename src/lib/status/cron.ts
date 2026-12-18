import { createHash, timingSafeEqual } from "node:crypto";
import { AppError } from "../affiliate/config.server.ts";

export function assertCronSecret(request: Request): void {
  const secret = process.env.CRON_SECRET ?? "";
  if (!secret.trim()) throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
  const header = request.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : "";
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(secret).digest();
  if (!given || !timingSafeEqual(a, b)) throw new AppError(401, "UNAUTHENTICATED", "Tidak diizinkan.");
}
