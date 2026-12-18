import { neon } from '@neondatabase/serverless';
import crypto from 'crypto';

const DATABASE_URL = process.env.NEON_DATABASE_URL;
const TOKEN_KEY = process.env.SHOPEE_TOKEN_KEY;
const MCP_API_KEY = process.env.MCP_API_KEY;

export function getConfigStatus() {
  const missing: string[] = [];
  if (!DATABASE_URL) missing.push('NEON_DATABASE_URL');
  if (!TOKEN_KEY || TOKEN_KEY.length < 32) missing.push('SHOPEE_TOKEN_KEY');
  if (!MCP_API_KEY || MCP_API_KEY.length < 32) missing.push('MCP_API_KEY');
  return { ready: missing.length === 0, missing };
}

export function getSql() {
  if (!DATABASE_URL) throw new Error('DB_NOT_CONNECTED');
  return neon(DATABASE_URL);
}

function aesKey(): Buffer {
  if (!TOKEN_KEY || TOKEN_KEY.length < 32) throw new Error('CONFIG_MISSING');
  return crypto.createHash('sha256').update(TOKEN_KEY).digest();
}

// AES-256-GCM encryption. Key = SHA-256(SHOPEE_TOKEN_KEY), not raw/hex/base64.
export function encryptToken(token: string): string {
  const key = aesKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

export function decryptToken(enc: string): string {
  const key = aesKey();
  const buf = Buffer.from(enc, 'base64');
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const data = buf.subarray(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

export function tokenHint(token: string): string {
  return token.slice(-4);
}

export async function ensureSchema() {
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS affiliate_accounts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      owner_user_id TEXT NOT NULL,
      label TEXT NOT NULL,
      token_enc TEXT,
      token_hint CHAR(4),
      token_status TEXT CHECK (token_status IN ('valid','kedaluwarsa','belum_dicek','error','dihapus')) DEFAULT 'belum_dicek',
      token_checked_at TIMESTAMPTZ,
      last_pull_at TIMESTAMPTZ,
      last_error_code TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      deleted_at TIMESTAMPTZ
    );
  `;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS affiliate_accounts_owner_label ON affiliate_accounts (owner_user_id, label) WHERE deleted_at IS NULL;`;
  await sql`
    CREATE TABLE IF NOT EXISTS affiliate_daily_summary (
      account_id UUID REFERENCES affiliate_accounts(id),
      tanggal DATE NOT NULL,
      klik INT DEFAULT 0,
      pesanan INT DEFAULT 0,
      komisi_kotor_idr BIGINT DEFAULT 0,
      produk_terjual INT DEFAULT 0,
      total_pembelian_idr BIGINT DEFAULT 0,
      pembeli_baru INT DEFAULT 0,
      ditarik_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (account_id, tanggal)
    );
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS affiliate_conversions (
      account_id UUID REFERENCES affiliate_accounts(id),
      order_id TEXT NOT NULL,
      checkout_id TEXT,
      waktu_pesan TIMESTAMPTZ,
      tanggal DATE NOT NULL,
      status_pesanan TEXT,
      nama_produk TEXT NOT NULL,
      jumlah INT DEFAULT 1,
      harga_idr BIGINT DEFAULT 0,
      total_pembelian_idr BIGINT DEFAULT 0,
      komisi_idr BIGINT DEFAULT 0,
      status_komisi TEXT,
      ditarik_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (account_id, order_id, nama_produk)
    );
  `;
  await sql`CREATE INDEX IF NOT EXISTS affiliate_conversions_account_tanggal ON affiliate_conversions (account_id, tanggal DESC);`;
  await sql`
    CREATE TABLE IF NOT EXISTS pull_jobs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      account_ids UUID[] NOT NULL,
      dari DATE NOT NULL,
      sampai DATE NOT NULL,
      status TEXT CHECK (status IN ('antri','jalan','selesai','sebagian','gagal')) DEFAULT 'antri',
      hasil JSONB,
      started_at TIMESTAMPTZ,
      finished_at TIMESTAMPTZ
    );
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS mcp_audit (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      at TIMESTAMPTZ DEFAULT NOW(),
      ip TEXT,
      tool TEXT,
      ok BOOLEAN,
      error_code TEXT
    );
  `;
  // Better-auth tables will be handled by better-auth adapter, but we can add users if needed.
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT,
      email TEXT UNIQUE,
      emailVerified BOOLEAN DEFAULT FALSE,
      image TEXT,
      role TEXT DEFAULT 'member',
      createdAt TIMESTAMPTZ DEFAULT NOW(),
      updatedAt TIMESTAMPTZ DEFAULT NOW()
    );
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      userId TEXT REFERENCES users(id),
      expiresAt TIMESTAMPTZ,
      token TEXT UNIQUE,
      createdAt TIMESTAMPTZ DEFAULT NOW(),
      updatedAt TIMESTAMPTZ DEFAULT NOW(),
      ipAddress TEXT,
      userAgent TEXT
    );
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      userId TEXT REFERENCES users(id),
      accountId TEXT,
      providerId TEXT,
      accessToken TEXT,
      refreshToken TEXT,
      expiresAt TIMESTAMPTZ,
      createdAt TIMESTAMPTZ DEFAULT NOW(),
      updatedAt TIMESTAMPTZ DEFAULT NOW()
    );
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS verifications (
      id TEXT PRIMARY KEY,
      identifier TEXT,
      value TEXT,
      expiresAt TIMESTAMPTZ,
      createdAt TIMESTAMPTZ DEFAULT NOW(),
      updatedAt TIMESTAMPTZ DEFAULT NOW()
    );
  `;
}
