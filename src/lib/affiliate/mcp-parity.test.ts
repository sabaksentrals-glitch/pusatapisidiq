import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const mcp = readFileSync(new URL("../../routes/mcp.ts", import.meta.url), "utf8");
const ui = [
  readFileSync(new URL("../../components/koneksi-home.tsx", import.meta.url), "utf8"),
  readFileSync(new URL("../../components/center-page.tsx", import.meta.url), "utf8"),
].join("\n");

/** Tombol UI ↔ tool MCP. Argumen wajib ada di skema tool yang sama. */
const PASANGAN: Array<{ tombol: string; tool: string; argumen: string[] }> = [
  { tombol: "Tarik ", tool: "tarik_semua_akun", argumen: ["akun", "laporan", "dari", "sampai"] },
  { tombol: "Tarik sekarang", tool: "tarik_sekarang", argumen: ["akun", "laporan", "dari", "sampai"] },
  { tombol: "Batalkan tarik", tool: "batal_tarik", argumen: ["akun", "jobId"] },
  { tombol: "Cek token", tool: "cek_token", argumen: ["akun"] },
  { tombol: "Cek token", tool: "cek_semua", argumen: [] },
  { tombol: "Ganti token", tool: "ganti_token", argumen: ["akun", "token"] },
  { tombol: "Ganti kunci", tool: "ganti_kunci", argumen: ["id", "kunci"] },
  { tombol: "+ Tambah", tool: "tambah_koneksi", argumen: ["nama", "jenis", "kunci"] },
  { tombol: "Hapus", tool: "hapus_koneksi", argumen: ["id", "konfirmasi"] },
  { tombol: "Lihat data tersimpan", tool: "ringkasan", argumen: ["akun", "laporan", "dari", "sampai"] },
  { tombol: "Lihat data tersimpan", tool: "konversi", argumen: ["akun", "laporan"] },
  { tombol: "Log", tool: "daftar_log", argumen: ["limit"] },
  { tombol: "Eror", tool: "daftar_galat", argumen: ["koneksi", "kode"] },
  { tombol: "Cari akun", tool: "daftar_akun", argumen: ["cari", "status", "folder", "urut"] },
  { tombol: "Cari nama", tool: "daftar_koneksi", argumen: ["cari", "status", "folder", "urut"] },
  { tombol: "Sinkron", tool: "sinkron_saldo", argumen: [] },
  { tombol: "Jadwal", tool: "jadwal_tarik", argumen: ["aktif", "jam", "setiap"] },
];

function blokTool(name: string): string {
  const start = mcp.indexOf(`name: "${name}"`);
  assert.ok(start >= 0, name);
  const next = mcp.indexOf("\n  { name:", start + 10);
  return mcp.slice(start, next > start ? next : start + 800);
}

describe("parity tombol UI dan MCP", () => {
  for (const row of PASANGAN) {
    it(`${row.tombol} → ${row.tool}`, () => {
      assert.ok(ui.includes(row.tombol), `tombol ${row.tombol} tidak ada di UI`);
      assert.ok(mcp.includes(`name: "${row.tool}"`), row.tool);
      assert.ok(mcp.includes(`if (name === "${row.tool}")`), `handler ${row.tool}`);
      const blok = blokTool(row.tool);
      for (const arg of row.argumen) assert.ok(blok.includes(arg), `${row.tool}.${arg}`);
    });
  }

  it("atur cek otomatis tanpa argumen tetap tool yang sama", () => {
    assert.ok(ui.includes("atur") || ui.includes("Cek otomatis") || ui.includes("interval"));
    assert.ok(mcp.includes('name: "atur_cek_otomatis"'));
    assert.ok(mcp.includes("args.aktif == null && args.menit == null"));
  });
});
