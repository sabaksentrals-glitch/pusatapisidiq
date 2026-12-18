const RAHASIA = /cookie|token|password|passwd|authorization|secret|kunci|sandi|x-auth|csrf|session|api[_-]?key/i;

/** Buang kredensial dari objek mentah sebelum disimpan atau diekspor. */
export function bersihRaw(value: unknown, depth = 0): unknown {
  if (depth > 8) return null;
  if (Array.isArray(value)) return value.slice(0, 200).map((item) => bersihRaw(item, depth + 1));
  if (!value || typeof value !== "object") {
    if (typeof value === "string" && value.length > 4_000) return value.slice(0, 4_000);
    return value;
  }
  const out: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (RAHASIA.test(key)) continue;
    out[key] = bersihRaw(child, depth + 1);
  }
  return out;
}

/** Cegah formula injection. Angka murni (termasuk minus) tetap angka. */
export function amanSel(value: string): string {
  if (!value) return value;
  if (/^[=+@\t\r]/.test(value)) return `'${value}`;
  if (value.startsWith("-") && !/^-?\d+(\.\d+)?$/.test(value)) return `'${value}`;
  return value;
}

export function csvSel(value: unknown, angka = false): string {
  if (angka && typeof value === "number" && Number.isFinite(value)) return String(value);
  const text = amanSel(value == null ? "" : String(value));
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}
