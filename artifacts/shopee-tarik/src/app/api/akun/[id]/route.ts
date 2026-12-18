import { NextRequest, NextResponse } from "next/server";
import { getConfigStatus, ensureSchema, getSql, encryptToken, tokenHint } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const config = getConfigStatus();
  if (!config.ready) return NextResponse.json({ error: { code: "CONFIG_MISSING", message: "Layanan belum siap." } }, { status: 503 });
  await ensureSchema();
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk dulu." } }, { status: 401 });
  if (!["owner", "admin"].includes(session.user.role || "member")) return NextResponse.json({ error: { code: "FORBIDDEN", message: "Kamu tidak punya akses untuk tindakan ini." } }, { status: 403 });
  const body = await req.json();
  const sql = getSql();
  const [existing] = await sql`SELECT * FROM affiliate_accounts WHERE id = ${params.id} AND owner_user_id = ${session.user.id} AND deleted_at IS NULL`;
  if (!existing) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Data tidak ditemukan." } }, { status: 404 });
  let updates: any = { updated_at: new Date() };
  if (body.label) {
    const label = body.label.trim();
    if (label.length < 1 || label.length > 40) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Label tidak valid", fields: { label: "Label 1-40 karakter" } } }, { status: 400 });
    updates.label = label;
  }
  if (body.token) {
    const token = body.token.trim();
    if (token.length < 20 || token.length > 8192) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Token tidak valid", fields: { token: "Token 20 karakter s/d 8KB" } } }, { status: 400 });
    updates.token_enc = encryptToken(token);
    updates.token_hint = tokenHint(token);
    updates.token_status = "belum_dicek";
    updates.token_checked_at = null;
  }
  const setClause = Object.keys(updates).map((k, i) => `${k} = $${i+1}`).join(", ");
  // Simplified update
  const [item] = await sql`
    UPDATE affiliate_accounts SET
      label = COALESCE(${body.label?.trim() || null}, label),
      token_enc = COALESCE(${body.token ? encryptToken(body.token.trim()) : null}, token_enc),
      token_hint = COALESCE(${body.token ? tokenHint(body.token.trim()) : null}, token_hint),
      token_status = CASE WHEN ${body.token ? true : false} THEN 'belum_dicek' ELSE token_status END,
      updated_at = NOW()
    WHERE id = ${params.id} AND owner_user_id = ${session.user.id} AND deleted_at IS NULL
    RETURNING id, label, token_hint as "tokenHint", token_status as "tokenStatus", token_checked_at as "tokenCheckedAt", last_pull_at as "lastPullAt", last_error_code as "lastErrorCode"
  `;
  return NextResponse.json({ item });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const config = getConfigStatus();
  if (!config.ready) return NextResponse.json({ error: { code: "CONFIG_MISSING", message: "Layanan belum siap." } }, { status: 503 });
  await ensureSchema();
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk dulu." } }, { status: 401 });
  if (!["owner", "admin"].includes(session.user.role || "member")) return NextResponse.json({ error: { code: "FORBIDDEN", message: "Kamu tidak punya akses untuk tindakan ini." } }, { status: 403 });
  const sql = getSql();
  await sql`
    UPDATE affiliate_accounts SET token_enc = NULL, token_hint = NULL, token_status = 'dihapus', deleted_at = NOW(), updated_at = NOW()
    WHERE id = ${params.id} AND owner_user_id = ${session.user.id}
  `;
  return new NextResponse(null, { status: 204 });
}
