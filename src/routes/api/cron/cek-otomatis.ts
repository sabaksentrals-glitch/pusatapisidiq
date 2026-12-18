import { createFileRoute } from "@tanstack/react-router";
import { fail, json } from "@/lib/affiliate/http";
import { assertCronSecret } from "@/lib/status/cron";

async function run(request: Request) {
  assertCronSecret(request);
  const { dorongTarik } = await import("@/lib/affiliate/service.server");
  await dorongTarik(20_000).catch((err) => {
    const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 160) : "galat";
    console.error(`dorong tarik cron: ${message}`);
  });
  const { jalankanCekOtomatis } = await import("@/lib/status/cek-otomatis.server");
  const { bersihkanDataLama } = await import("@/lib/affiliate/retensi.server");
  await bersihkanDataLama().catch(() => undefined);
  return json(200, await jalankanCekOtomatis({ paksa: false }), "data");
}

export const Route = createFileRoute("/api/cron/cek-otomatis")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await run(request);
        } catch (err) {
          return fail(err);
        }
      },
      POST: async ({ request }) => {
        try {
          return await run(request);
        } catch (err) {
          return fail(err);
        }
      },
    },
  },
});
