import { createHash } from "node:crypto";

export type ShopeeDetail = {
  httpStatus: number;
  shopeeCode: number | "NON_JSON" | null;
  shopeeMsg: string;
};

export class AppError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;
  detail?: ShopeeDetail;

  constructor(
    status: number,
    code: string,
    message: string,
    fields?: Record<string, string>,
    detail?: ShopeeDetail,
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.detail = detail;
  }
}

export type ErrorBody = {
  error: { code: string; message: string; fields?: Record<string, string>; detail?: ShopeeDetail };
};

export function errorBody(err: AppError): ErrorBody {
  return {
    error: {
      code: err.code,
      message: err.message,
      ...(err.fields ? { fields: err.fields } : {}),
      ...(err.detail ? { detail: err.detail } : {}),
    },
  };
}

function envText(name: string): string {
  const value = process.env[name];
  return typeof value === "string" ? value : "";
}

/** Halaman dan /api/session: empat secret yang sama, tanpa menganggap belum-login sebagai config hilang. */
export function pageConfigReady(): boolean {
  return (
    envText("NEON_DATABASE_URL").trim().length > 0 &&
    envText("SHOPEE_TOKEN_KEY").length >= 32 &&
    envText("MCP_API_KEY").length >= 32 &&
    envText("OWNER_SETUP_CODE").trim().length > 0
  );
}
export function dataConfigReady(): boolean {
  return envText("NEON_DATABASE_URL").trim().length > 0 && envText("SHOPEE_TOKEN_KEY").length >= 32;
}

export function mcpKeyReady(): boolean {
  return envText("MCP_API_KEY").length >= 32;
}

export function assertDataConfig(): void {
  if (!envText("NEON_DATABASE_URL").trim()) {
    throw new AppError(503, "DB_NOT_CONNECTED", "Layanan belum siap.");
  }
  if (envText("SHOPEE_TOKEN_KEY").length < 32) {
    throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
  }
}

export function assertMcpConfig(): void {
  if (!mcpKeyReady()) {
    throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
  }
  assertDataConfig();
}

/** AES-256 key: SHA-256 of the secret text. Not hex, not base64, not a raw slice. */
export function aesKey(): Buffer {
  const secret = envText("SHOPEE_TOKEN_KEY");
  if (secret.length < 32) {
    throw new AppError(503, "CONFIG_MISSING", "Layanan belum siap.");
  }
  return createHash("sha256").update(secret).digest();
}

export function todayWib(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function assertDateRange(dari: string, sampai: string): void {
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  const fields: Record<string, string> = {};
  if (!dateRe.test(dari)) fields.dari = "Tanggal mulai harus YYYY-MM-DD";
  if (!dateRe.test(sampai)) fields.sampai = "Tanggal akhir harus YYYY-MM-DD";
  if (Object.keys(fields).length) {
    throw new AppError(400, "VALIDATION_ERROR", "Tanggal tidak valid", fields);
  }
  if (dari > sampai) {
    throw new AppError(400, "VALIDATION_ERROR", "Rentang tanggal terbalik", {
      dari: "Tanggal mulai tidak boleh sesudah tanggal akhir",
    });
  }
  const span =
    Math.round(
      (Date.parse(`${sampai}T00:00:00Z`) - Date.parse(`${dari}T00:00:00Z`)) / 86400000,
    ) + 1;
  if (span > 31) {
    throw new AppError(400, "VALIDATION_ERROR", "Rentang maksimal 31 hari", {
      sampai: "Rentang maksimal 31 hari",
    });
  }
  if (sampai > todayWib()) {
    throw new AppError(400, "VALIDATION_ERROR", "Tanggal akhir tidak boleh lewat hari ini", {
      sampai: "Tidak boleh lewat hari ini (WIB)",
    });
  }
}
