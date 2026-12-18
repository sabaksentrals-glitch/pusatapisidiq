import { SECURITY_HEADERS } from "../security-headers.mjs";

export default async function securityHeaders(_event: unknown, next: () => Promise<unknown> | unknown) {
  const result = await next();
  if (result instanceof Response) {
    const headers = new Headers(result.headers);
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
      if (!headers.has(key)) headers.set(key, value);
    }
    return new Response(result.body, { status: result.status, statusText: result.statusText, headers });
  }
  return result;
}
