import { NextRequest, NextResponse } from "next/server";
import { getConfigStatus, ensureSchema, getSql } from "@/lib/db";
import crypto from "crypto";

function timingSafeEqual(a: string, b: string) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function audit(ip: string, tool: string, ok: boolean, error_code?: string) {
  try {
    const sql = getSql();
    await sql`INSERT INTO mcp_audit (ip, tool, ok, error_code) VALUES (${ip}, ${tool}, ${ok}, ${error_code || null})`;
  } catch {}
}

export async function GET() {
  return NextResponse.json({ error: { code: "METHOD_NOT_ALLOWED", message: "GET not allowed" } }, { status: 405 });
}

export async function POST(req: NextRequest) {
  const config = getConfigStatus();
  if (!config.ready) {
    return NextResponse.json({ jsonrpc: "2.0", error: { code: -32000, message: "CONFIG_MISSING" }, id: null }, { status: 503 });
  }
  await ensureSchema();
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const expected = process.env.MCP_API_KEY || "";
  if (!token || !expected || !timingSafeEqual(token, expected)) {
    return NextResponse.json({ jsonrpc: "2.0", error: { code: -32001, message: "UNAUTHENTICATED" }, id: null }, { status: 401 });
  }
  const ip = req.headers.get("x-forwarded-for") || "unknown";
  // Rate limit simple (in memory for demo, real should use DB or redis)
  // Skip full rate for now

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ jsonrpc: "2.0", error: { code: -32700, message: "Parse error" }, id: null });
  }
  const { jsonrpc, method, params, id } = body;
  if (jsonrpc !== "2.0") {
    return NextResponse.json({ jsonrpc: "2.0", error: { code: -32600, message: "Invalid Request" }, id });
  }
  const sql = getSql();
  // Owner is the MCP key holder; we need a dummy owner or use a fixed owner. Since internal, assume single owner.
  // For multi, but contract says key acts as OWNER. We'll query without owner filter or use a system user. For simplicity, get all non-deleted.
  try {
    if (method === "initialize") {
      return NextResponse.json({
        jsonrpc: "2.0",
        result: {
          protocolVersion: "2024-11-05",
          capabilities: {
            tools: {}
          },
          serverInfo: {
            name: "api-center-sidiq",
            version: "1.0.0"
          }
        },
        id
      });
    }
    if (method === "tools/list") {
      // Optional, but for MCP
      return NextResponse.json({ jsonrpc: "2.0", result: { tools: [
        { name: "daftar_akun", description: "List accounts" },
        { name: "cek_token", description: "Check token" },
        { name: "tarik_sekarang", description: "Pull data now" },
        { name: "status_tarik", description: "Job status" },
        { name: "ringkasan", description: "Summary" },
        { name: "konversi", description: "Conversions" },
      ] }, id });
    }
    if (method === "tools/call") {
      const tool = params?.name;
      const args = params?.arguments || {};
      let result: any;
      let isError = false;
      if (tool === "daftar_akun") {
        result = await sql`
          SELECT id, label, token_hint as "tokenHint", token_status as "tokenStatus",
                 token_checked_at as "tokenCheckedAt", last_pull_at as "lastPullAt", last_error_code as "lastErrorCode"
          FROM affiliate_accounts WHERE deleted_at IS NULL
        `;
      } else if (tool === "cek_token") {
        const akun = args.akun;
        const [acc] = await sql`SELECT label, token_status, token_checked_at FROM affiliate_accounts WHERE (id::text = ${akun} OR lower(label) = lower(${akun})) AND deleted_at IS NULL`;
        if (!acc) {
          isError = true;
          result = { error: { code: "NOT_FOUND", message: "Data tidak ditemukan." } };
        } else {
          result = { label: acc.label, tokenStatus: acc.token_status, tokenCheckedAt: acc.token_checked_at };
        }
      } else if (tool === "tarik_sekarang") {
        // Check running job
        const [running] = await sql`SELECT id FROM pull_jobs WHERE status IN ('antri','jalan') LIMIT 1`;
        if (running) {
          isError = true;
          result = { error: { code: "PULL_RUNNING", message: "Penarikan masih berjalan, tunggu selesai." } };
        } else {
          // Create job (stub, real would call Shopee)
          const [job] = await sql`
            INSERT INTO pull_jobs (account_ids, dari, sampai, status)
            VALUES (ARRAY[]::uuid[], ${args.dari}, ${args.sampai}, 'antri')
            RETURNING id
          `;
          result = { jobId: job.id };
          // In real, start async pull
        }
      } else if (tool === "status_tarik") {
        const [job] = await sql`SELECT status, hasil FROM pull_jobs WHERE id = ${args.jobId}`;
        if (!job) {
          isError = true;
          result = { error: { code: "NOT_FOUND", message: "Data tidak ditemukan." } };
        } else {
          result = { status: job.status, hasil: job.hasil || [] };
        }
      } else if (tool === "ringkasan") {
        // Stub from DB
        result = { total: { klik: 0, pesanan: 0, komisiKotorIdr: 0, produkTerjual: 0, totalPembelianIdr: 0, pembeliBaru: 0 }, perHariPerAkun: [] };
      } else if (tool === "konversi") {
        result = { items: [], nextCursor: null };
      } else {
        return NextResponse.json({ jsonrpc: "2.0", error: { code: -32601, message: "Method not found" }, id });
      }
      await audit(ip, tool, !isError, isError ? result?.error?.code : undefined);
      if (isError) {
        return NextResponse.json({ jsonrpc: "2.0", result: { content: [{ type: "text", text: JSON.stringify(result) }], isError: true }, id });
      }
      return NextResponse.json({ jsonrpc: "2.0", result: { content: [{ type: "text", text: JSON.stringify(result) }] }, id });
    }
    return NextResponse.json({ jsonrpc: "2.0", error: { code: -32601, message: "Method not found" }, id });
  } catch (e: any) {
    await audit(ip, method || "unknown", false, "INTERNAL");
    return NextResponse.json({ jsonrpc: "2.0", error: { code: -32603, message: "Internal error" }, id });
  }
}
