import { createMiddleware } from "@tanstack/react-start";

/** Session checked against NEON_DATABASE_URL only. Does not touch platform auth or PGLite. */
export const adminMiddleware = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const { requireUser } = await import("./admin-session.server");
  const user = await requireUser();
  return next({ context: { userId: user.id, role: user.role } });
});
