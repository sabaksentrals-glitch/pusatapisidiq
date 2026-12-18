import { AppError } from "@/lib/affiliate/config.server";
import { assertWriter, type SessionUser } from "@/lib/affiliate/admin-session.server";

const PUBLISHED_HOST = "pusatapisidiq.grok.me";

function firstToken(value: string | null): string {
  return (value ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
}

function bareHost(value: string | null): string {
  const token = firstToken(value);
  if (!token) return "";
  try {
    return new URL(`https://${token}`).hostname;
  } catch {
    return token.split(":")[0] ?? "";
  }
}

function isPreviewHost(hostname: string): boolean {
  return hostname === "grok-sandbox.com" || hostname.endsWith(".grok-sandbox.com");
}

export function expectedHosts(request: Request): string[] {
  const forwarded = bareHost(request.headers.get("x-forwarded-host"));
  const host = bareHost(request.headers.get("host"));
  const names = new Set<string>();
  if (forwarded) names.add(forwarded);
  else if (host) names.add(host);
  names.add(PUBLISHED_HOST);
  if (forwarded && isPreviewHost(forwarded)) names.add(forwarded);
  if (host && isPreviewHost(host)) names.add(host);
  return [...names];
}

function originHostOf(origin: string): string {
  try {
    return new URL(origin).hostname;
  } catch {
    return "";
  }
}

export function assertSameOrigin(request: Request): void {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin") return;
  const raw = request.headers.get("origin")?.trim() ?? "";
  const expected = expectedHosts(request);
  const originHost = raw && raw !== "null" ? originHostOf(raw) : "";
  if (originHost && expected.includes(originHost)) return;
  if (raw && site !== "none") {
    throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.", {
      reason: "CSRF_REJECTED",
      originHost: originHost || raw.slice(0, 200),
      expectedHosts: expected.join(","),
    });
  }
}

export function visibleOwner(user: SessionUser): string | null {
  return user.role === "owner" ? null : user.id;
}

export function assertCanWrite(user: SessionUser, request: Request): void {
  assertSameOrigin(request);
  assertWriter(user);
}
