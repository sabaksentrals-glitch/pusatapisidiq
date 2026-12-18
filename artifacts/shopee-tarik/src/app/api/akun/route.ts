import { NextRequest, NextResponse } from "next/server";
import { getConfigStatus, ensureSchema, getSql, encryptToken, tokenHint } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const config = getConfigStatus();
  if (!config.ready) {
    return NextResponse.json({ error: { code: "CONFIG_MISSING", message: "Layanan belum siap." } }, { status: 503 });
  }
  await ensureSchema();
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk dulu." } }, { status: 401 });
  }
  if (!["owner", "admin"].includes(session.user.role || "member")) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Kamu tidak punya akses untuk tindakan ini." } }, { status: 403 });
  }
  const sql = getSql();
  const items = await sql`
    SELECT id, label, token_hint as "tokenHint", token_status as "tokenStatus",
           token_checked_at as "tokenCheckedAt", last_pull_at as "lastPullAt", last_error_code as "lastErrorCode"
    FROM affiliate_accounts
    WHERE owner_user_id = ${session.user.id} AND deleted_at IS NULL
    ORDER BY created_at DESC
  `;
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const config = getConfigStatus();
  if (!config.ready) {
    return NextResponse.json({ error: { code: "CONFIG_MISSING", message: "Layanan belum siap." } }, { status: 503 });
  }
  await ensureSchema();
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk dulu." } }, { status: 401 });
  }
  if (!["owner", "admin"].includes(session.user.role || "member")) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Kamu tidak punya akses untuk tindakan ini." } }, { status: 403 });
  }
  const body = await req.json();
  const label = (body.label || "").trim();
  const token = (body.token || "").trim();
  if (!label || label.length < 1 || label.length > 40) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Label tidak valid", fields: { label: "Label 1-40 karakter" } } }, { status: 400 });
  }
  if (!token || token.length < 20 || token.length > 8192) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Token tidak valid", fields: { token: "Token 20 karakter s/d 8KB" } } }, { status: 400 });
  }
  // TODO: actually check token against Shopee (read-only), for now mark as belum_dicek or simulate
  // In real, call Shopee to validate
  const tokenEnc = encryptToken(token);
  const hint = tokenHint(token);
  const sql = getSql();
  try {
    const [item] = await sql`
      INSERT INTO affiliate_accounts (owner_user_id, label, token_enc, token_hint, token_status)
      VALUES (${session.user.id}, ${label}, ${tokenEnc}, ${hint}, 'belum_dicek')
      RETURNING id, label, token_hint as "tokenHint", token_status as "tokenStatus", token_checked_at as "tokenCheckedAt", last_pull_at as "lastPullAt", last_error_code as "lastErrorCode"
    `;
    return NextResponse.json({ item }, { status: 201 });
  } catch (e: any) {
    if (e.message?.includes("unique")) {
      return NextResponse.json({ error: { code: "LABEL_EXISTS", message: "Nama akun sudah dipakai." } }, { status: 409 });
    }
    return NextResponse.json({ error: { code: "INTERNAL", message: "Terjadi kesalahan, coba lagi." } }, { status: 500 });
  }
}
