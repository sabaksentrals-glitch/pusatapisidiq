import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { amanSel, bersihRaw, csvSel } from "./bersih.ts";
import { clickReportPageQuery, clickReportQuery, klikMasihAda, klikPerluCsv, rowsFromClickCsv, rowsFromClicks, rowsFromPesananCsv, tabelExcel } from "./shopee-pull.ts";

describe("baris aman", () => {
  it("sel =1+1 jadi teks, angka minus tetap angka", () => {
    assert.equal(amanSel("=1+1"), "'=1+1");
    assert.equal(amanSel("+1"), "'+1");
    assert.equal(amanSel("@cmd"), "'@cmd");
    assert.equal(amanSel("-1+1"), "'-1+1");
    assert.equal(amanSel("-12.5"), "-12.5");
    assert.equal(csvSel("=1+1"), "'=1+1");
    assert.equal(csvSel(12, true), "12");
  });

  it("raw tidak menyimpan cookie token atau kunci", () => {
    const bersih = bersihRaw({
      click_id: "c1",
      sub_id: "a-b",
      cookie: "rahasia",
      token: "rahasia",
      nested: { authorization: "x", zona: 1 },
    }) as Record<string, unknown>;
    assert.equal(bersih.click_id, "c1");
    assert.equal("cookie" in bersih, false);
    assert.equal("token" in bersih, false);
    assert.equal("authorization" in (bersih.nested as object), false);
  });

  it("halaman klik 500 bukan page_size 1, sub_id dipecah, click_id unik", () => {
    const hitung = clickReportQuery("2026-11-20");
    assert.equal(hitung.page_size, 1);
    const halaman = clickReportPageQuery("2026-11-20", 2, 500);
    assert.equal(halaman.page_size, 500);
    assert.equal(halaman.page_num, 2);
    assert.equal(halaman.click_time_s, hitung.click_time_s);
    const rows = rowsFromClicks({
      code: 0,
      data: {
        total_count: 3,
        list: [
          { click_id: "a", click_time: 1_795_107_600, sub_id: "sidiq-ipal--video-malam", cookie: "jangan" },
          { click_id: "a", click_time: 1_795_107_600, sub_id: "dup" },
          { click_id: "b", sub_id: "x-y-z-w-v" },
        ],
      },
    }, "2026-11-20");
    assert.equal(rows.length, 2);
    assert.equal(rows[0]?.clickId, "a");
    assert.deepEqual(rows[0]?.tagLink, ["sidiq", "ipal", null, "video", "malam"]);
    assert.equal((rows[0]?.raw as { cookie?: string }).cookie, undefined);
    assert.equal(klikMasihAda({ data: { list: new Array(500).fill({}), total_count: 63202 } }, 1, 500), true);
    assert.equal(klikMasihAda({ data: { list: new Array(500).fill({}), total_count: 500, has_more: false } }, 1, 500), false);
    assert.equal(klikMasihAda({ data: { list: [{}], total_count: 11 } }, 1, 500), false);
    assert.equal(klikPerluCsv(121_934), true);
    assert.equal(klikPerluCsv(10_000), true);
    assert.equal(klikPerluCsv(9_999), false);
    assert.equal(klikPerluCsv(63_202, 20, 500), true);
    const csv = [
      "Click id,Click time,Click Region,Sub_id,Referrer",
      'c1,2026-11-18 08:01:02,ID,sidiq-ipal--video-malam,https://contoh',
      'c1,2026-11-18 08:01:02,ID,duplikat,',
      '"c2","18/11/2026 09:00:00",ID,"a-b-c-d-e","https://a,b"',
    ].join("\n");
    const dariCsv = rowsFromClickCsv(csv, "2026-11-18");
    assert.equal(dariCsv.length, 2);
    assert.equal(dariCsv[0]?.clickId, "c1");
    assert.equal(dariCsv[0]?.tanggal, "2026-11-18");
    assert.deepEqual(dariCsv[0]?.tagLink, ["sidiq", "ipal", null, "video", "malam"]);
    assert.equal(dariCsv[1]?.clickId, "c2");
    assert.deepEqual(dariCsv[1]?.tagLink, ["a", "b", "c", "d", "e"]);
  });

  it("csv pesanan dihitung dari file, komisi bersih tidak digandakan", () => {
    const csv = [
      "ID Pesanan,Status Pesanan,Waktu Pemesanan,Nama Barang,ID Barang,Jumlah,Harga(Rp),Nilai Pembelian(Rp),Komisi Barang Affiliate(Rp),Komisi Pesanan Affiliate(Rp),Komisi Bersih Affiliate(Rp),Sub_id1,Sub_id2",
      "ORD1,Tertunda,2026-11-19 10:00:00,Sabun,111,2,15000,30000,1200,2500,2500,sidiq,ria",
      "ORD1,Tertunda,2026-11-19 10:00:00,Sikat,222,1,10000,10000,300,2500,2500,sidiq,ria",
      "ORD2,Dibatalkan,19/11/2026 11:00:00,Tisu,333,1,5000,5000,0,0,0,a,b",
    ].join("\n");
    const rows = rowsFromPesananCsv(csv, "2026-11-19");
    assert.ok(rows);
    assert.equal(rows.length, 3);
    assert.equal(new Set(rows.map((row) => row.orderId)).size, 2);
    assert.equal(rows[0]?.komisiBersih, 2500);
    assert.equal(rows[1]?.komisiBersih, 2500);
    assert.equal(rows.reduce((sum, row) => sum + row.komisiBersih, 0), 5000);
    assert.equal(rows[0]?.total, 30000);
    assert.equal(rows[0]?.harga, 15000);
    assert.equal(rows[2]?.statusPesanan, "Dibatalkan");
    assert.deepEqual(rows[0]?.tagLink.slice(0, 2), ["sidiq", "ria"]);
    assert.equal(rowsFromPesananCsv("bukan,file\n1,2", "2026-11-19"), null);
  });

  it("koma di dalam kutip tidak menggeser nama kolom", () => {
    const csv = [
      "ID Pesanan,Nama Toko,Nama Barang,Nilai Pembelian(Rp),Komisi Bersih Affiliate(Rp),Sub_id1",
      'ORD1,"Toko, Jaya","Sabun, mandi",11881240,2511,ipal',
      "ORD2,Toko B,Tisu,5000,0,ipal",
    ].join("\n");
    const rows = rowsFromPesananCsv(csv, "2026-11-22");
    assert.ok(rows);
    assert.equal(rows[0]?.komisiBersih, 2511);
    assert.equal(rows[0]?.total, 11881240);
    assert.equal(rows[0]?.tagLink[0], "ipal");
    assert.equal(rows.reduce((sum, row) => sum + row.komisiBersih, 0), 2511);
  });

  it("affiliate net commission dibaca dari nama kolom, titik adalah sen", () => {
    const csv = [
      "Order ID,Item Name,Purchase Value,Affiliate Item Commission,Affiliate Net Commission,Sub_id1",
      "ORD1,Sabun,11881.24,100.5,414.1088,ipal",
      "ORD1,Sikat,9000,20,1459.269,ipal",
      "ORD2,Tisu,79.8,0,1.9424,ria",
    ].join("\n");
    const rows = rowsFromPesananCsv(csv, "2026-11-22");
    assert.ok(rows);
    assert.equal(rows[0]?.komisiBersih, 414);
    assert.equal(rows[1]?.komisiBersih, 1459);
    assert.equal(rows[2]?.komisiBersih, 2);
    assert.equal(rows[0]?.total, 11881);
    assert.equal(rows.reduce((sum, row) => sum + row.komisiBersih, 0), 1875);
    assert.equal(rows[0]?.tagLink[0], "ipal");
  });

  it("koma di nama tidak menaruh persen di kolom komisi", () => {
    const csv = [
      "Order ID,Item Name,Agreement Rate,Affiliate Net Commission,Affiliate Item Status",
      "ORD1,Sabun,98.00%,674.7888,Pending",
      "ORD2,Sabun, cair,2.00%,267.288,Pending",
    ].join("\n");
    const rows = rowsFromPesananCsv(csv, "2026-11-22");
    assert.ok(rows);
    assert.equal(rows[0]?.komisiBersih, 675);
    assert.equal(rows[1]?.komisiBersih, 267);
    assert.equal(rows[1]?.namaProduk, "Sabun, cair");
    assert.equal(rows[1]?.statusKomisi, "Pending");
    const excel = tabelExcel(csv);
    assert.equal(excel[0]?.[3], "Komisi Bersih");
    assert.equal(excel[1]?.[3], "674,7888");
    assert.equal(excel[2]?.[2], "2,00%");
    assert.equal(excel[2]?.[3], "267,288");
    assert.equal(excel[2]?.[4], "Tertunda");
  });
});
