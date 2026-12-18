import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  GALAKSION_PAGE,
  halamanGalaksion,
  kunciHeaderGalaksion,
  petaZonaGalaksion,
  putusanAuth,
  susunQueryGalaksion,
} from "./galaksion.server.ts";

function sen(nilai: number): number {
  return Math.round(nilai * 100);
}

describe("galaksion", () => {
  it("query 20 Nov memecah tanggal WIB dan tidak memakai groupBy date atau campaigns", () => {
    const zona = susunQueryGalaksion("2026-11-20", true);
    assert.equal(zona.dateFrom, "2026-11-20 00:00:00");
    assert.equal(zona.dateTo, "2026-11-20 23:59:59");
    assert.equal(zona["groupBy[0]"], "campaign");
    assert.equal(zona["groupBy[1]"], "zone");
    assert.equal(zona["orderBy[field]"], "impressions");
    assert.equal(zona["orderBy[direction]"], "desc");
    assert.equal("campaigns[0]" in zona, false);
    assert.notEqual(zona["groupBy[0]"], "date");
    const harian = susunQueryGalaksion("2026-11-20", false);
    assert.equal("groupBy[1]" in harian, false);
    assert.equal(harian["groupBy[0]"], "campaign");
  });

  it("paging lanjut saat baris penuh walau countTotal 0, dan totals bukan baris", () => {
    const penuh = Array.from({ length: GALAKSION_PAGE }, (_, i) => ({ i }));
    const halaman = halamanGalaksion({ rows: penuh, countTotal: 0 }, GALAKSION_PAGE);
    assert.equal(halaman.rows.length, GALAKSION_PAGE);
    assert.equal(halaman.lanjut, true);
    const pendek = halamanGalaksion({ rows: penuh.slice(0, 2), countTotal: 0 }, GALAKSION_PAGE);
    assert.equal(pendek.lanjut, false);
    const kosong = halamanGalaksion({ countTotal: 0, totals: { money: 12.08, impressions: 60973 } }, GALAKSION_PAGE);
    assert.equal(kosong.rows.length, 0);
    assert.equal(kosong.lanjut, false);
  });

  it("memetakan kampanye 20 Nov dan membuang zona tanpa kampanye", () => {
    const mapped = petaZonaGalaksion(
      [
        { campaignId: 2334930, zone: 11, impressions: 20000, clicks: 10, conversions: 1, money: 4 },
        { campaignId: 2334930, zone: 12, impressions: 17910, clicks: 5, conversions: 0, money: 3.47 },
        { campaignId: 2334874, zone: 21, impressions: 23063, clicks: 3, conversions: 1, money: 4.61 },
        { zone: 99, impressions: 999, money: 9 },
      ],
      "2026-11-20",
    );
    assert.equal(mapped.length, 3);
    assert.equal(mapped.every((row) => row.kampanyeId && row.zonaId && row.tanggal === "2026-11-20"), true);
    const jumlah = (id: string) =>
      mapped.filter((row) => row.kampanyeId === id).reduce(
        (sum, row) => ({ tayangan: sum.tayangan + row.tayangan, spend: sum.spend + row.spend }),
        { tayangan: 0, spend: 0 },
      );
    const pertama = jumlah("2334930");
    const kedua = jumlah("2334874");
    assert.equal(pertama.tayangan, 37910);
    assert.equal(sen(pertama.spend), 747);
    assert.equal(kedua.tayangan, 23063);
    assert.equal(sen(kedua.spend), 461);
    const total = mapped.reduce(
      (sum, row) => ({ tayangan: sum.tayangan + row.tayangan, spend: sum.spend + row.spend }),
      { tayangan: 0, spend: 0 },
    );
    assert.equal(total.tayangan, 60973);
    assert.equal(sen(total.spend), 1208);
  });

  it("403 dan 401 login galaksion diulang, 400 bukan, 403 sumber lain ditolak", () => {
    assert.equal(putusanAuth({ jenis: "galaksion", cara_kunci: "login" }, 403), "ulang");
    assert.equal(putusanAuth({ jenis: "galaksion", cara_kunci: "login" }, 401), "ulang");
    assert.equal(putusanAuth({ jenis: "galaksion", cara_kunci: "login" }, 400), "lain");
    assert.equal(putusanAuth({ jenis: "propellerads", cara_kunci: "login" }, 403), "tolak");
    assert.equal(putusanAuth({ jenis: "galaksion", cara_kunci: "header" }, 403), "tolak");
  });

  it("header galaksion JSON plus X-Auth-Token, tanpa Bearer", () => {
    const headers = new Headers();
    headers.set("Authorization", "Bearer rahasia");
    kunciHeaderGalaksion(headers, "token-sesi");
    assert.equal(headers.get("Accept"), "application/json");
    assert.equal(headers.get("Content-Type"), "application/json");
    assert.equal(headers.get("X-Auth-Token"), "token-sesi");
    assert.equal(headers.get("Authorization"), null);
  });
});
