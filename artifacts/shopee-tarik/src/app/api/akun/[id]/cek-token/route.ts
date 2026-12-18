import { NextRequest, NextResponse } from "next/server";
import { getConfigStatus, ensureSchema, getSql } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const config = getConfigStatus();
  if (!config.ready) return NextResponse.json({ error: { code: "CONFIG_MISSING", message: "Layanan belum siap." } }, { status: 503 });
  await ensureSchema();
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk dulu." } }, { status: 401 });
  if (!["owner", "admin"].includes(session.user.role || "member")) return NextResponse.json({ error: { code: "FORBIDDEN", message: "Kamu tidak punya akses untuk tindakan ini." } }, { status: 403 });
  const sql = getSql();
  const [acc] = await sql`SELECT * FROM affiliate_accounts WHERE id = ${params.id} AND owner_user_id = ${session.user.id} AND deleted_at IS NULL`;
  if (!acc) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Data tidak ditemukan." } }, { status: 404 });
  // TODO: actually call Shopee to check token (read-only). For now, just update checked_at and assume valid if present
  const now = new Date();
  await sql`
    UPDATE affiliate_accounts SET token_checked_at = ${now}, token_status = CASE WHEN token_enc IS NOT NULL THEN 'valid' ELSE 'error' END, last_error_code = NULL
    WHERE id = ${params.id}
  `;
  return NextResponse.json({ tokenStatus: acc.token_enc ? "valid" : "error", tokenCheckedAt: now });
}
