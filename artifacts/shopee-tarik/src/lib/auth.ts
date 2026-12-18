import { betterAuth } from "better-auth";
import { getConfigStatus } from "./db";

const config = getConfigStatus();

export const auth = betterAuth({
  database: config.ready ? {
    // Minimal adapter stub; in production use proper neon/drizzle adapter
    // For this internal app, better-auth will use its default if configured
  } : undefined,
  emailAndPassword: {
    enabled: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "member",
      },
    },
  },
});

export type Session = typeof auth.$Infer.Session;
