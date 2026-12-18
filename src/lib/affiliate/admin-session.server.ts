import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { getRequest } from "@tanstack/react-start/server";
import { AppError } from "./config.server";
import { q, tx } from "./db.server";
import { json } from "./http";

const COOKIE = "acs_session";
const signupHits = new Map<string, number[]>();

export type SessionUser = { id: string; email: string; name: string; role: string };

/** True only when the owner's Neon URL and token key are both present. No other database is consulted. */
export function secretsReady(): boolean {
  const url = process.env.NEON_DATABASE_URL?.trim() ?? "";
  const key = process.env.SHOPEE_TOKEN_KEY ?? "";
  return url.length > 0 && key.length >= 32;
}

export function assertSecrets(): void {
  if (!secretsReady()) throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
}

function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const actual = scryptSync(password, salt, 32);
  const expected = Buffer.from(hash, "hex");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const raw = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim() || "unknown";
  return raw.slice(0, 64);
}

function allowSignup(ip: string): boolean {
  const now = Date.now();
  const recent = (signupHits.get(ip) ?? []).filter((at) => now - at < 60 * 60 * 1000);
  if (recent.length >= 5) {
    signupHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  signupHits.set(ip, recent);
  return true;
}

function setupCodeMatches(given: string): boolean {
  const expected = process.env.OWNER_SETUP_CODE ?? "";
  const left = createHash("sha256").update(given).digest();
  const right = createHash("sha256").update(expected).digest();
  return timingSafeEqual(left, right);
}

function forbidden(): Response {
  return json(403, { error: { code: "FORBIDDEN", message: "Kamu tidak punya akses" } });
}

function uniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && err.code === "23505";
}

function cookieHeader(token: string, request: Request): string {
  const secure = new URL(request.url).protocol === "https:";
  return [
    `${COOKIE}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    "Max-Age=604800",
    secure ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export function configMissingResponse(): Response {
  return json(503, { error: { code: "CONFIG_MISSING", message: "Layanan belum siap." } });
}

export async function readSession(request: Request): Promise<SessionUser | null> {
  if (!secretsReady()) return null;
  const token = readCookie(request.headers.get("cookie"), COOKIE);
  if (!token) return null;
  const rows = await q<SessionUser>(
    `select u.id, u.email, u.name, u.role
     from admin_sessions s
     join admin_users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()
     limit 1`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export async function requireUser(): Promise<SessionUser> {
  assertSecrets();
  const request = getRequest();
  if (!request) throw new AppError(401, "UNAUTHENTICATED", "Silakan masuk dulu.");
  const user = await readSession(request);
  if (!user) throw new AppError(401, "UNAUTHENTICATED", "Silakan masuk dulu.");
  return user;
}

export function assertWriter(user: SessionUser): void {
  if (user.role !== "owner" && user.role !== "admin") {
    throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.");
  }
}

export async function requireAdminId(): Promise<string> {
  const user = await requireUser();
  return user.id;
}

export async function sessionResponse(request: Request): Promise<Response> {
  if (!secretsReady()) return configMissingResponse();
  const user = await readSession(request);
  return json(200, { user }, "data");
}

export async function loginResponse(request: Request): Promise<Response> {
  if (!process.env.NEON_DATABASE_URL?.trim()) return configMissingResponse();
  if (!secretsReady()) return configMissingResponse();
  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    throw new AppError(400, "VALIDATION_ERROR", "Permintaan tidak valid");
  }
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!email || password.length < 8) {
    throw new AppError(400, "VALIDATION_ERROR", "Email atau kata sandi tidak valid");
  }
  const rows = await q<{ id: string; password_hash: string; email: string; name: string; role: string }>(
    `select id, password_hash, email, name, role from admin_users where email = $1`,
    [email],
  );
  const user = rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    return json(401, { error: { code: "UNAUTHENTICATED", message: "Silakan masuk dulu." } });
  }
  const token = randomBytes(32).toString("hex");
  await q(
    `insert into admin_sessions (user_id, token_hash, expires_at)
     values ($1, $2, now() + interval '7 days')`,
    [user.id, hashToken(token)],
  );
  const response = json(200, {
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  }, "data");
  response.headers.set("set-cookie", cookieHeader(token, request));
  return response;
}

export async function registerResponse(request: Request): Promise<Response> {
  if (!process.env.NEON_DATABASE_URL?.trim()) return configMissingResponse();
  if (!(process.env.OWNER_SETUP_CODE ?? "").trim()) return configMissingResponse();
  if (!secretsReady()) return configMissingResponse();
  if (!allowSignup(clientIp(request))) {
    return json(429, { error: { code: "VALIDATION_ERROR", message: "Terlalu banyak percobaan. Coba lagi nanti." } });
  }
  let record: Record<string, unknown>;
  try {
    const parsed = await request.json();
    record = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    throw new AppError(400, "VALIDATION_ERROR", "Permintaan tidak valid");
  }
  const setupCode = typeof record.setupCode === "string" ? record.setupCode : "";
  const email = typeof record.email === "string" ? record.email.trim().toLowerCase() : "";
  const password = typeof record.password === "string" ? record.password : "";
  const name = typeof record.name === "string" ? record.name.trim() : "";
  if (!email || password.length < 8 || name.length < 1) {
    throw new AppError(400, "VALIDATION_ERROR", "Lengkapi data pendaftaran");
  }
  if (!setupCodeMatches(setupCode)) return forbidden();
  const passwordHash = hashPassword(password);
  const token = randomBytes(32).toString("hex");
  const createdId = await tx(async (query) => {
    await query(`select pg_advisory_xact_lock(4815162342)`);
    const rows = await query<{ n: number }>(`select count(*)::int as n from admin_users`);
    if (Number(rows[0]?.n ?? 1) !== 0) return null;
    const inserted = await query<{ id: string }>(
      `insert into admin_users (email, name, password_hash, role) values ($1, $2, $3, 'owner') returning id`,
      [email, name, passwordHash],
    );
    const id = inserted[0]?.id;
    if (!id) return null;
    await query(
      `insert into admin_sessions (user_id, token_hash, expires_at) values ($1, $2, now() + interval '7 days')`,
      [id, hashToken(token)],
    );
    return id;
  });
  if (!createdId) return forbidden();
  const response = json(201, { user: { id: createdId, email, name, role: "owner" } }, "data");
  response.headers.set("set-cookie", cookieHeader(token, request));
  return response;
}

export async function createAdminByOwner(
  ownerId: string,
  input: { name: string; email: string; password: string },
): Promise<{ id: string; email: string; name: string; role: "admin" }> {
  if (!process.env.NEON_DATABASE_URL?.trim()) {
    throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
  }
  assertSecrets();
  const actor = await q<{ role: string }>(`select role from admin_users where id = $1`, [ownerId]);
  if (actor[0]?.role !== "owner") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const password = input.password;
  if (!email || name.length < 1 || password.length < 8) {
    throw new AppError(400, "VALIDATION_ERROR", "Lengkapi nama, email, dan kata sandi");
  }
  try {
    const created = await q<{ id: string }>(
      `insert into admin_users (email, name, password_hash, role) values ($1, $2, $3, 'admin') returning id`,
      [email, name, hashPassword(password)],
    );
    return { id: created[0]!.id, email, name, role: "admin" };
  } catch (err) {
    if (uniqueViolation(err)) throw new AppError(409, "LABEL_EXISTS", "Email sudah dipakai.");
    throw err;
  }
}

export async function logoutResponse(request: Request): Promise<Response> {
  if (secretsReady()) {
    const token = readCookie(request.headers.get("cookie"), COOKIE);
    if (token) {
      await q(`delete from admin_sessions where token_hash = $1`, [hashToken(token)]);
    }
  }
  const response = json(200, { ok: true }, "data");
  response.headers.set("set-cookie", `${COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
  return response;
}
