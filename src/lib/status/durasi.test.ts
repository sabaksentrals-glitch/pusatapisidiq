import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AppError } from "../affiliate/config.server.ts";
import { assertCronSecret } from "./cron.ts";
import { formatWibPenuh, jatuhTempo, pilihJatuhTempo, ringkasCek, ringkasHarian, teksDurasi } from "./durasi.ts";

describe("durasi aktif", () => {
  const now = new Date("2026-11-21T07:00:00.000Z");

  it("valid sejak kemarin tampil Aktif 1 hari", () => {
    const sejak = new Date("2026-11-20T01:00:00.000Z");
    const teks = teksDurasi({ status: "valid", aktifSejak: sejak, dicekPada: sejak, kode: null, now });
    assert.equal(teks.aktifHari, 1);
    assert.equal(teks.baris, "Aktif 1 hari (sejak 20/11/2026 08.00)");
  });

  it("kurang dari sehari tampil jam", () => {
    const sejak = new Date(now.getTime() - 3 * 3_600_000 - 1_000);
    const teks = teksDurasi({ status: "valid", aktifSejak: sejak, dicekPada: sejak, kode: null, now });
    assert.equal(teks.aktifHari, 0);
    assert.match(teks.baris, /^Aktif 3 jam \(sejak /);
  });

  it("koneksi error tampil Mati sejak dan kode", () => {
    const dicek = new Date("2026-11-21T01:00:00.000Z");
    const teks = teksDurasi({ status: "error", aktifSejak: null, dicekPada: dicek, kode: "TOKEN_INVALID", now });
    assert.equal(teks.aktifHari, null);
    assert.equal(teks.baris, "Mati sejak 21/11/2026 08.00 · TOKEN_INVALID");
  });

  it("jam WIB sama di server dan klien, tanpa Intl", () => {
    assert.equal(formatWibPenuh("2026-11-21T14:08:00.000Z"), "21/11/2026, 21.08.00");
    assert.equal(formatWibPenuh(null), "—");
  });
});

describe("riwayat titik dan uptime", () => {
  it("hijau jika semua valid, merah jika ada error, abu jika kosong", () => {
    const now = new Date("2026-11-21T07:00:00.000Z");
    const today = new Date("2026-11-21T02:00:00.000Z");
    const yesterday = new Date("2026-11-20T02:00:00.000Z");
    const ringkas = ringkasCek(
      [
        { at: today, status: "valid" },
        { at: today, status: "valid" },
        { at: yesterday, status: "valid" },
        { at: yesterday, status: "error" },
      ],
      now,
    );
    assert.equal(ringkas.titik14.at(-1), "hijau");
    assert.equal(ringkas.titik14.at(-2), "merah");
    assert.equal(ringkas.titik14[0], "abu");
    assert.equal(ringkas.titik14.length, 14);
  });

  it("uptime 30 hari membulatkan cek valid dibagi total", () => {
    const now = new Date("2026-11-21T07:00:00.000Z");
    const events = [
      ...Array.from({ length: 29 }, () => ({ at: new Date("2026-11-21T01:00:00.000Z"), status: "valid" })),
      { at: new Date("2026-11-21T03:00:00.000Z"), status: "error" },
    ];
    assert.equal(ringkasCek(events, now).uptime30, 97);
    assert.equal(ringkasCek([], now).uptime30, null);
  });

  it("agregat harian sama dengan hitung per kejadian", () => {
    const now = new Date("2026-11-21T07:00:00.000Z");
    const events = [
      { at: new Date("2026-11-21T01:00:00.000Z"), status: "valid" },
      { at: new Date("2026-11-21T02:00:00.000Z"), status: "valid" },
      { at: new Date("2026-11-20T02:00:00.000Z"), status: "error" },
      { at: new Date("2026-11-20T03:00:00.000Z"), status: "valid" },
    ];
    const perHari = new Map<string, { hari: string; total: number; valid: number }>();
    for (const event of events) {
      const hari = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(event.at);
      const bag = perHari.get(hari) ?? { hari, total: 0, valid: 0 };
      bag.total += 1;
      if (event.status === "valid") bag.valid += 1;
      perHari.set(hari, bag);
    }
    const a = ringkasCek(events, now);
    const b = ringkasHarian([...perHari.values()], now);
    assert.deepEqual(b.titik14, a.titik14);
    assert.equal(b.uptime30, a.uptime30);
  });
});

describe("cek otomatis", () => {
  it("interval 15 menit: lewat 16 menit jatuh tempo, 5 menit belum", () => {
    const now = new Date("2026-11-21T07:00:00.000Z");
    const lama = new Date(now.getTime() - 16 * 60_000);
    const baru = new Date(now.getTime() - 5 * 60_000);
    assert.equal(jatuhTempo(lama, 15, now), true);
    assert.equal(jatuhTempo(baru, 15, now), false);
    assert.equal(jatuhTempo(null, 15, now), true);
    const rows = [
      { id: "a", dicekPada: lama, intervalMenit: 15 },
      { id: "b", dicekPada: baru, intervalMenit: null },
      { id: "c", dicekPada: baru, intervalMenit: 15 },
    ];
    assert.deepEqual(
      pilihJatuhTempo(rows, 60, false, now).map((row) => row.id),
      ["a"],
    );
    assert.equal(pilihJatuhTempo(rows, 60, true, now).length, 3);
  });

  it("CRON_SECRET kosong menolak 503", () => {
    const prev = process.env.CRON_SECRET;
    delete process.env.CRON_SECRET;
    try {
      assertCronSecret(new Request("https://pusatapisidiq.grok.me/api/cron/cek-otomatis"));
      assert.fail("seharusnya melempar");
    } catch (err) {
      assert.ok(err instanceof AppError);
      assert.equal(err.status, 503);
      assert.equal(err.code, "CONFIG_MISSING");
    } finally {
      if (prev === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = prev;
    }
  });
});
