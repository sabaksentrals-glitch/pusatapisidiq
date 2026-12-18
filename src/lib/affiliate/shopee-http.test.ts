import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AppError } from "./config.server.ts";
import { clicksFromReport, clickReportQuery, idr, metricsFrom, PULL_HENTI, pullShopeeRange, reportListQuery, rollupJobStatus, rowsFromReport, summarizeConversions, tulisKonversi, type FlatRow } from "./shopee-pull.ts";
import { assertShopeeTarget, buildShopeeHeaders, csrfToken, shopeeFetch, shopeeLogValues } from "./shopee-http.ts";

const COOKIE = "SPC_EC=rahasia-cookie-shopee; csrftoken=csrf-1; SPC_ST=st";

function fail(fn: () => unknown): AppError {
  try {
    fn();
  } catch (err) {
    assert.ok(err instanceof AppError);
    return err;
  }
  assert.fail("seharusnya melempar");
}

describe("pagar panggil_shopee", () => {
  it("menolak path ../, skema, @, dan host lain", () => {
    for (const path of ["/../x", "//evil.com", "/@evil", "http://evil.com/x", "/a/../../x"]) {
      const err = fail(() => assertShopeeTarget("affiliate", path));
      assert.equal(err.status, 400);
      assert.equal(err.code, "VALIDATION_ERROR");
    }
    const host = fail(() => assertShopeeTarget("google", "/api/v3/user/profile"));
    assert.equal(host.status, 400);
    assert.equal(assertShopeeTarget("affiliate", "/api/v3/user/profile").host, "affiliate.shopee.co.id");
  });

  it("menempelkan CSRF dan tidak menaruh cookie di nilai log", () => {
    assert.equal(csrfToken(COOKIE), "csrf-1");
    const headers = buildShopeeHeaders(COOKIE, "affiliate.shopee.co.id", false);
    assert.equal(headers["X-CSRFToken"], "csrf-1");
    assert.equal(headers.Cookie, COOKIE);
    assert.equal(headers.Referer, "https://affiliate.shopee.co.id/");
    const values = shopeeLogValues({
      ownerId: "owner",
      accountId: "acc",
      label: "Shopee Ipal",
      asal: "shopee",
      metode: "GET",
      host: "affiliate.shopee.co.id",
      path: "/api/v3/user/profile",
      statusHttp: 200,
      durasiMs: 12,
      kodeError: null,
    });
    const packed = JSON.stringify(values);
    assert.equal(packed.includes(COOKIE), false);
    assert.equal(packed.includes("rahasia-cookie"), false);
    assert.equal(packed.includes("csrf-1"), false);
  });

  it("mengembalikan body JSON dan mengabaikan header Cookie pemanggil", async () => {
    let seenCookie = "";
    let seenCsrf = "";
    const fetchImpl: typeof fetch = async (_url, init) => {
      const headers = new Headers(init?.headers);
      seenCookie = headers.get("cookie") ?? "";
      seenCsrf = headers.get("x-csrftoken") ?? "";
      assert.equal(headers.get("x-evil"), "1");
      return new Response(JSON.stringify({ code: 0, data: { user_id: 7 } }), {
        status: 200,
        headers: { "content-type": "application/json", "set-cookie": "rahasia=1" },
      });
    };
    const result = await shopeeFetch({
      cookie: COOKIE,
      hostKey: "affiliate",
      path: "/api/v3/user/profile",
      header: { Cookie: "palsu=1", "X-Evil": "1" },
      fetchImpl,
    });
    assert.equal(seenCookie, COOKIE);
    assert.equal(seenCsrf, "csrf-1");
    assert.equal(result.httpStatus, 200);
    assert.equal(result.expired, false);
    assert.equal(result.header["content-type"], "application/json");
    assert.equal(JSON.stringify(result).includes("set-cookie"), false);
    assert.equal(JSON.stringify(result.header).includes("rahasia"), false);
    assert.deepEqual(result.body, { code: 0, data: { user_id: 7 } });
  });

  it("code 30001 tetap dikembalikan dan ditandai kedaluwarsa", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(JSON.stringify({ code: 30001, msg: "no login" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    const result = await shopeeFetch({
      cookie: "SPC_EC=x; SPC_ST=y",
      hostKey: "seller",
      path: "/api/v3/user/profile",
      fetchImpl,
    });
    assert.equal(result.expired, true);
    assert.equal(result.detail.shopeeCode, 30001);
    assert.equal(result.detail.endpoint, "GET /api/v3/user/profile");
    assert.equal((result.body as { code: number }).code, 30001);
  });
});

function laporan20Nov() {
  const purchase = Math.floor(new Date("2026-11-20T12:00:00+07:00").getTime() / 1000);
  const orders = 140;
  const lineCount = 178;
  const drafts: Array<{ o: number; items: Array<Record<string, unknown>>; dead: boolean }> = [];
  let line = 0;
  const baseBuy = Math.floor(10_322_696 / lineCount);
  let buyRem = 10_322_696 - baseBuy * lineCount;
  for (let o = 0; o < orders; o++) {
    const itemsN = o < 38 ? 2 : 1;
    const items: Array<Record<string, unknown>> = [];
    for (let k = 0; k < itemsN; k++) {
      const qty = line === 0 ? 94 : 1;
      const amount = baseBuy + (buyRem > 0 ? 1 : 0);
      if (buyRem > 0) buyRem -= 1;
      const status = line < 157 ? 1 : line < 174 ? 4 : 3;
      items.push({
        item_name: `Barang ${o}-${k}`,
        qty,
        item_price: amount * 100_000,
        actual_amount: amount * 100_000,
        display_order_status: status,
      });
      line += 1;
    }
    drafts.push({ o, items, dead: items[0]?.display_order_status !== 1 });
  }
  const live = drafts.filter((draft) => !draft.dead);
  const baseNet = Math.floor(425_134 / live.length);
  let netRem = 425_134 - baseNet * live.length;
  return drafts.map((draft) => {
    const bersih = draft.dead ? 99_000 : baseNet + (netRem > 0 ? 1 : 0);
    if (!draft.dead && netRem > 0) netRem -= 1;
    const items = draft.items.map((item, index) => ({
      ...item,
      item_commission: index === 0 ? bersih * 100_000 : 0,
    }));
    return {
      checkout_id: `c${draft.o}`,
      purchase_time: purchase,
      utm_content: draft.o === 0 ? "sidiq-ipal--video-malam" : "",
      affiliate_net_commission: bersih * 100_000,
      orders: [{ order_sn: `SN${draft.o}`, display_order_status: draft.items[0]?.display_order_status, items }],
    };
  });
}

describe("laporan shopee", () => {
  it("membagi rupiah skala 100000 dan memetakan barang", () => {
    assert.equal(idr(7500 * 100_000), 7500);
    assert.equal(idr(425_134 * 100_000), 425_134);
    assert.equal(idr(150_000_000_000_000), 1_500_000_000);
    const rows = rowsFromReport(
      {
        code: 0,
        data: {
          list: [
            {
              checkout_id: "c1",
              purchase_time: 1_763_000_000,
              utm_content: "sidiq-ipal--video-malam",
              affiliate_net_commission: 800 * 100_000,
              orders: [
                {
                  order_sn: "ORD1",
                  display_order_status: 1,
                  items: [
                    { item_name: "Kaos", qty: 2, item_price: 10_000 * 100_000, actual_amount: 20_000 * 100_000 },
                    { item_name: "Kaos", qty: 1, item_price: 10_000 * 100_000, actual_amount: 10_000 * 100_000 },
                  ],
                },
              ],
            },
          ],
        },
      },
      "2026-11-14",
    );
    assert.equal(rows.length, 2);
    assert.equal(rows[0]?.orderId, "ORD1");
    assert.equal(rows[0]?.statusPesanan, "Tertunda");
    assert.equal(rows[0]?.jumlah, 2);
    assert.equal(rows[0]?.komisi, 0);
    assert.equal(rows[1]?.komisi, 0);
    assert.equal(rows[0]?.komisiBersih, 800);
    assert.equal(rows[1]?.komisiBersih, 0);
    assert.deepEqual(rows[0]?.tagLink, ["sidiq", "ipal", null, "video", "malam"]);
    const sum = summarizeConversions(rows);
    assert.equal(sum.baris, 2);
    assert.equal(sum.pesanan, 1);
    assert.equal(sum.komisi, 800);
    assert.equal(sum.produk, 3);
    const metrics = metricsFrom({
      code: 0,
      data: { clicks: 4, orders: 1, est_commission: 800 * 100_000, item_sold: 2, order_amount: 20_000 * 100_000, new_buyers: 1 },
    });
    assert.equal(metrics?.klik, 4);
    assert.equal(metrics?.komisi, 800);
  });

  it("query konversi hanya waktu pesan, page_size 500, tanpa filter status", () => {
    const query = reportListQuery(1, "2026-11-20", "2026-11-20");
    assert.equal(query.page_size, 500);
    assert.equal(query.page_num, 1);
    assert.equal(query.version, 1);
    assert.equal("complete_time_s" in query, false);
    assert.equal("complete_time_e" in query, false);
    assert.equal("display_order_status" in query, false);
    assert.ok(query.purchase_time_s < query.purchase_time_e);
    const start = new Date("2026-11-20T00:00:00+07:00").getTime() / 1000;
    const end = new Date("2026-11-20T23:59:59+07:00").getTime() / 1000;
    assert.equal(query.purchase_time_s, Math.floor(start));
    assert.equal(query.purchase_time_e, Math.floor(end));
  });

  it("bentuk 20 Nov: 178 baris, 140 pesanan, 271 barang, komisi bersih 425134", () => {
    const list = laporan20Nov();
    const rows = rowsFromReport({ code: 0, data: { list, total_count: list.length } }, "2026-11-20");
    const sum = summarizeConversions(rows);
    assert.equal(sum.baris, 178);
    assert.equal(sum.pesanan, 140);
    assert.equal(sum.produk, 271);
    assert.equal(sum.pembelian, 10_322_696);
    assert.equal(sum.komisi, 425_134);
    assert.equal(rows.filter((row) => row.statusPesanan === "Tertunda").length, 157);
    assert.equal(rows.filter((row) => row.statusPesanan === "Belum Dibayar").length, 17);
    assert.equal(rows.filter((row) => row.statusPesanan === "Dibatalkan").length, 4);
    assert.equal(rows.every((row) => row.tanggal === "2026-11-20"), true);
    assert.deepEqual(rows[0]?.tagLink, ["sidiq", "ipal", null, "video", "malam"]);
  });

  it("komisi bersih dari display_order_status: UNPAID+1 tetap Tertunda, selain 1 nol", () => {
    const scale = 100_000;
    const rows = rowsFromReport(
      {
        code: 0,
        data: {
          list: [
            {
              checkout_id: "c-srnk",
              affiliate_net_commission: 8_818 * scale,
              orders: [
                {
                  order_sn: "261120SRNKCHMP",
                  order_status: "UNPAID",
                  display_order_status: 1,
                  items: [
                    { item_name: "A", qty: 1, item_commission: 3_000 * scale, actual_amount: 10_000 * scale },
                    { item_name: "B", qty: 1, item_commission: 2_000 * scale, actual_amount: 10_000 * scale },
                    { item_name: "C", qty: 1, item_commission: 2_000 * scale, actual_amount: 10_000 * scale },
                    { item_name: "D", qty: 1, item_commission: 1_818 * scale, actual_amount: 10_000 * scale },
                  ],
                },
              ],
            },
            {
              checkout_id: "c-stsk",
              affiliate_net_commission: 8_905 * scale,
              orders: [
                {
                  order_sn: "261120STSKPVBY",
                  order_status: "UNPAID",
                  display_order_status: 1,
                  items: [{ item_name: "ST", qty: 1, item_commission: 8_905 * scale, actual_amount: 50_000 * scale }],
                },
              ],
            },
            {
              checkout_id: "c-rrhp",
              affiliate_net_commission: 33_693 * scale,
              orders: [
                {
                  order_sn: "261120RRHP5TBU",
                  order_status: "PAID",
                  display_order_status: "1",
                  items: [{ item_name: "RR", qty: 1, item_commission: 40_000 * scale, actual_amount: 100_000 * scale }],
                },
              ],
            },
            {
              checkout_id: "c-unpaid",
              affiliate_net_commission: 5_000 * scale,
              orders: [
                {
                  order_sn: "261120SV181AHB",
                  order_status: "UNPAID",
                  display_order_status: 4,
                  items: [{ item_name: "E", qty: 1, item_commission: 5_000 * scale, actual_amount: 20_000 * scale }],
                },
              ],
            },
            {
              checkout_id: "c-status2",
              affiliate_net_commission: 7_000 * scale,
              orders: [
                {
                  order_sn: "STATUS-2",
                  order_status: "COMPLETED",
                  display_order_status: 2,
                  items: [{ item_name: "S2", qty: 1, item_commission: 7_000 * scale, actual_amount: 1 * scale }],
                },
              ],
            },
            {
              checkout_id: "c-campur",
              affiliate_net_commission: 9_000 * scale,
              orders: [
                {
                  order_sn: "BAYAR-A",
                  order_status: "UNPAID",
                  display_order_status: 1,
                  items: [{ item_name: "F", qty: 1, item_commission: 6_000 * scale, actual_amount: 1 * scale }],
                },
                {
                  order_sn: "BAYAR-B",
                  order_status: "PAID",
                  display_order_status: 2,
                  items: [{ item_name: "G", qty: 1, item_commission: 4_000 * scale, actual_amount: 1 * scale }],
                },
                {
                  order_sn: "BATAL",
                  order_status: "CANCEL",
                  display_order_status: 3,
                  items: [{ item_name: "H", qty: 1, item_commission: 2_000 * scale, actual_amount: 1 * scale }],
                },
              ],
            },
            {
              checkout_id: "c-batal-dulu",
              affiliate_net_commission: 1_500 * scale,
              orders: [
                {
                  order_sn: "DULU-BATAL",
                  order_status: "CANCEL",
                  display_order_status: 3,
                  items: [{ item_name: "X", qty: 1, item_commission: 100 * scale, actual_amount: 1 * scale }],
                },
                {
                  order_sn: "KEMUDIAN",
                  order_status: "UNPAID",
                  display_order_status: 1,
                  items: [
                    { item_name: "Y", qty: 1, item_commission: 200 * scale, actual_amount: 1 * scale },
                    { item_name: "Z", qty: 1, item_commission: 50 * scale, actual_amount: 1 * scale },
                  ],
                },
              ],
            },
          ],
        },
      },
      "2026-11-20",
    );
    const sn = rows.filter((row) => row.orderId === "261120SRNKCHMP");
    assert.equal(sn.length, 4);
    assert.equal(sn[0]?.statusPesanan, "Tertunda");
    assert.equal(sn[0]?.orderStatusMentah, "UNPAID");
    assert.deepEqual(sn.map((row) => row.komisiBersih), [8_818, 0, 0, 0]);
    assert.deepEqual(sn.map((row) => row.komisiBarang), [3_000, 2_000, 2_000, 1_818]);
    assert.equal(sn[0]?.komisi, 8_818);
    const stsk = rows.find((row) => row.orderId === "261120STSKPVBY");
    assert.equal(stsk?.statusPesanan, "Tertunda");
    assert.equal(stsk?.orderStatusMentah, "UNPAID");
    assert.equal(stsk?.komisiBersih, 8_905);
    const rrhp = rows.find((row) => row.orderId === "261120RRHP5TBU");
    assert.equal(rrhp?.statusPesanan, "Tertunda");
    assert.equal(rrhp?.komisiBersih, 33_693);
    const unpaid = rows.filter((row) => row.orderId === "261120SV181AHB");
    assert.equal(unpaid.length, 1);
    assert.equal(unpaid[0]?.statusPesanan, "Belum Dibayar");
    assert.equal(unpaid[0]?.orderStatusMentah, "UNPAID");
    assert.equal(unpaid[0]?.komisi, 0);
    assert.equal(unpaid[0]?.komisiBersih, 0);
    const status2 = rows.find((row) => row.orderId === "STATUS-2");
    assert.equal(status2?.statusPesanan, "Status 2");
    assert.equal(status2?.komisiBersih, 0);
    assert.equal(status2?.orderStatusMentah, "COMPLETED");
    const campur = rows.filter((row) => row.orderId === "BAYAR-A" || row.orderId === "BAYAR-B" || row.orderId === "BATAL");
    assert.deepEqual(
      campur.map((row) => row.komisiBersih),
      [9_000, 0, 0],
    );
    assert.equal(campur.find((row) => row.orderId === "BAYAR-A")?.statusPesanan, "Tertunda");
    assert.equal(campur.find((row) => row.orderId === "BATAL")?.statusPesanan, "Dibatalkan");
    const batalDulu = rows.filter((row) => row.orderId === "DULU-BATAL" || row.orderId === "KEMUDIAN");
    assert.deepEqual(
      batalDulu.map((row) => row.komisiBersih),
      [1_500, 0, 0],
    );
    assert.equal(batalDulu.find((row) => row.orderId === "KEMUDIAN")?.statusPesanan, "Tertunda");
    assert.equal(batalDulu.find((row) => row.orderId === "KEMUDIAN")?.komisi, 250);
    const sum = summarizeConversions(rows);
    assert.equal(sum.komisi, 8_818 + 8_905 + 33_693 + 9_000 + 1_500);
  });

  it("0 baris bukan selesai", () => {
    assert.deepEqual(rowsFromReport({ code: 0, data: { list: [] } }, "2026-11-20"), []);
    assert.equal(rollupJobStatus([null]), "selesai");
    assert.equal(rollupJobStatus(["SHOPEE_EMPTY_SUSPECT"]), "sebagian");
    assert.equal(rollupJobStatus(["SHOPEE_UNAVAILABLE"]), "gagal");
    assert.equal(rollupJobStatus([null, "SHOPEE_EMPTY_SUSPECT"]), "sebagian");
    assert.equal(rollupJobStatus(["TOKEN_EXPIRED", "SHOPEE_EMPTY_SUSPECT"]), "sebagian");
    assert.equal(rollupJobStatus(["DASHBOARD_UNAVAILABLE"]), "sebagian");
    assert.equal(rollupJobStatus([null, "DASHBOARD_UNAVAILABLE"]), "sebagian");
    assert.equal(rollupJobStatus(["CLICK_REPORT_UNAVAILABLE"]), "sebagian");
    assert.equal(rollupJobStatus([null, "CLICK_REPORT_UNAVAILABLE"]), "sebagian");
  });

  it("query klik 20 Nov hanya satu baris pada rentang WIB", () => {
    const query = clickReportQuery("2026-11-20");
    assert.equal(query.click_time_s, 1_795_107_600);
    assert.equal(query.click_time_e, 1_795_193_999);
    assert.equal(query.page_num, 1);
    assert.equal(query.page_size, 1);
    const akun = { Ipal: 2_349, Ria: 63_202, Rizkia: 28_284, Fixdrive: 11 } as const;
    for (const [nama, klik] of Object.entries(akun)) {
      assert.equal(clicksFromReport({ code: 0, data: { total_count: klik, list: [{}] } }), klik, nama);
    }
    assert.equal(clicksFromReport({ code: 0, data: { list: [] } }), null);
  });

  it("klik Ipal 20 Nov dari click_report, tanpa dashboard", async () => {
    const list = laporan20Nov();
    let expired = 0;
    let ok = 0;
    let klik: number | null = -1;
    let sawDashboard = false;
    const sum = { baris: 0, pesanan: 0, komisi: 0, produk: 0, pembelian: 0 };
    const fetchImpl: typeof fetch = async (input) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      assert.equal(url.href.includes("rahasia"), false);
      assert.equal(url.searchParams.has("complete_time_s"), false);
      if (url.pathname === "/api/v3/dashboard/detail") {
        sawDashboard = true;
        return new Response("forbidden", { status: 403, headers: { "content-type": "text/plain" } });
      }
      if (url.pathname === "/api/v1/click_report/list") {
        assert.equal(url.searchParams.get("click_time_s"), "1795107600");
        assert.equal(url.searchParams.get("click_time_e"), "1795193999");
        assert.equal(url.searchParams.get("page_num"), "1");
        assert.equal(url.searchParams.get("page_size"), "1");
        return new Response(JSON.stringify({ code: 0, data: { total_count: 2349, list: [{}] } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      assert.equal(url.pathname, "/api/v3/report/list");
      assert.equal(url.searchParams.get("page_size"), "500");
      assert.equal(url.searchParams.get("version"), "1");
      const page = Number(url.searchParams.get("page_num"));
      const size = Number(url.searchParams.get("page_size"));
      const slice = list.slice((page - 1) * size, page * size);
      return new Response(JSON.stringify({ code: 0, data: { list: slice, total_count: list.length } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const outcome = await pullShopeeRange("acc-ipal", COOKIE, "2026-11-20", "2026-11-20", fetchImpl, {
      saveRows: async (_id, _dari, _sampai, rows) => {
        const next = summarizeConversions(rows);
        sum.baris = next.baris;
        sum.pesanan = next.pesanan;
        sum.komisi = next.komisi;
        sum.produk = next.produk;
        sum.pembelian = next.pembelian;
      },
      saveSummary: async (_id, _day, metrics) => {
        klik = metrics.klik;
      },
      markExpired: async () => {
        expired += 1;
      },
      markEmpty: async () => {
        throw new Error("tidak boleh kosong");
      },
      markOk: async () => {
        ok += 1;
      },
    });
    assert.equal(sawDashboard, false);
    assert.equal(expired, 0);
    assert.equal(ok, 1);
    assert.equal(outcome.ok, true);
    assert.equal(outcome.errorCode, null);
    assert.equal(outcome.peringatan, null);
    assert.equal(outcome.jumlahBaris, 178);
    assert.equal(sum.baris, 178);
    assert.equal(sum.pesanan, 140);
    assert.equal(sum.produk, 271);
    assert.equal(sum.pembelian, 10_322_696);
    assert.equal(sum.komisi, 425_134);
    assert.equal(klik, 2_349);
  });

  it("click_report 403 tidak menggagalkan konversi dan klik null", async () => {
    const list = laporan20Nov();
    let expired = 0;
    let klik: number | null | undefined = 0;
    const fetchImpl: typeof fetch = async (input) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      if (url.pathname === "/api/v1/click_report/list") {
        return new Response(JSON.stringify({ code: 90309999, msg: "anti-bot" }), {
          status: 403,
          headers: { "content-type": "application/json" },
        });
      }
      const page = Number(url.searchParams.get("page_num"));
      const size = Number(url.searchParams.get("page_size") ?? "500");
      const slice = list.slice((page - 1) * size, page * size);
      return new Response(JSON.stringify({ code: 0, data: { list: slice, total_count: list.length } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const outcome = await pullShopeeRange("acc-ipal", COOKIE, "2026-11-20", "2026-11-20", fetchImpl, {
      saveRows: async () => {},
      saveSummary: async (_id, _day, metrics) => {
        klik = metrics.klik;
      },
      markExpired: async () => {
        expired += 1;
      },
      markEmpty: async () => {
        throw new Error("tidak boleh kosong");
      },
      markOk: async () => {},
    });
    assert.equal(expired, 0);
    assert.equal(outcome.ok, true);
    assert.equal(outcome.jumlahBaris, 178);
    assert.equal(outcome.peringatan?.code, "CLICK_REPORT_UNAVAILABLE");
    assert.equal(outcome.peringatan?.detail.endpoint, "GET /api/v1/click_report/list");
    assert.equal(outcome.peringatan?.detail.httpStatus, 403);
    assert.equal(outcome.peringatan?.detail.shopeeCode, 90309999);
    assert.equal(klik, null);
  });

  it("0 pesanan dan klik di bawah 50 bukan SHOPEE_EMPTY_SUSPECT", async () => {
    let klik: number | null = null;
    let kosong = 0;
    let ok = 0;
    const fetchImpl: typeof fetch = async (input) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      if (url.pathname === "/api/v1/click_report/list") {
        return new Response(JSON.stringify({ code: 0, data: { total_count: 11, list: [] } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ code: 0, data: { list: [], total_count: 0 } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const outcome = await pullShopeeRange("acc-fixdrive", COOKIE, "2026-11-20", "2026-11-20", fetchImpl, {
      saveRows: async () => {
        throw new Error("baris lama tidak dihapus");
      },
      saveSummary: async (_id, day, metrics) => {
        assert.equal(day, "2026-11-20");
        klik = metrics.klik;
        assert.equal(metrics.pesanan, 0);
      },
      markExpired: async () => {
        throw new Error("bukan kedaluwarsa");
      },
      markEmpty: async () => {
        kosong += 1;
      },
      markOk: async () => {
        ok += 1;
      },
    });
    assert.equal(kosong, 0);
    assert.equal(ok, 1);
    assert.equal(outcome.ok, true);
    assert.equal(outcome.errorCode, null);
    assert.equal(outcome.peringatan, null);
    assert.equal(klik, 11);
  });

  it("0 pesanan dengan klik minimal 50 menjadi SHOPEE_EMPTY_SUSPECT", async () => {
    let kosong = 0;
    const fetchImpl: typeof fetch = async (input) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      if (url.pathname === "/api/v1/click_report/list") {
        return new Response(JSON.stringify({ code: 0, data: { total_count: 50, list: [] } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ code: 0, data: { list: [], total_count: 0 } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const outcome = await pullShopeeRange("acc-curiga", COOKIE, "2026-11-20", "2026-11-20", fetchImpl, {
      saveRows: async () => {
        throw new Error("baris lama tidak dihapus");
      },
      saveSummary: async () => {},
      markExpired: async () => {
        throw new Error("bukan kedaluwarsa");
      },
      markEmpty: async () => {
        kosong += 1;
      },
      markOk: async () => {
        throw new Error("bukan selesai");
      },
    });
    assert.equal(kosong, 1);
    assert.equal(outcome.ok, false);
    assert.equal(outcome.errorCode, "SHOPEE_EMPTY_SUSPECT");
  });

  it("tarik klik saja tidak membuat SHOPEE_EMPTY_SUSPECT", async () => {
    let klik: number | null = null;
    const fetchImpl: typeof fetch = async (input) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      if (url.pathname !== "/api/v1/click_report/list") throw new Error("pesanan tidak boleh dipanggil");
      return new Response(JSON.stringify({ code: 0, data: { total_count: 50, list: [] } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const outcome = await pullShopeeRange("acc-klik", COOKIE, "2026-11-20", "2026-11-20", fetchImpl, {
      laporan: ["klik"],
      saveRows: async () => {
        throw new Error("pesanan tidak ditulis");
      },
      saveSummary: async (_id, _day, metrics) => {
        klik = metrics.klik;
        assert.equal(metrics.pesanan, 0);
      },
      markEmpty: async () => {
        throw new Error("bukan curiga");
      },
      markOk: async () => {},
    });
    assert.equal(outcome.ok, true);
    assert.equal(outcome.errorCode, null);
    assert.equal(outcome.perHari[0]?.curiga, false);
    assert.equal(klik, 50);
  });

  it("report list 403 menandai kedaluwarsa, dashboard 403 tidak", async () => {
    let expired = 0;
    let saved = 0;
    const fetchImpl: typeof fetch = async (input) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      if (url.pathname === "/api/v3/dashboard/detail") {
        return new Response(JSON.stringify({ code: 30001, msg: "no login" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url.pathname === "/api/v1/click_report/list") {
        return new Response(JSON.stringify({ code: 0, data: { total_count: 11, list: [] } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ code: 30001, msg: "no login" }), {
        status: 403,
        headers: { "content-type": "application/json" },
      });
    };
    const outcome = await pullShopeeRange("acc-ipal", COOKIE, "2026-11-20", "2026-11-20", fetchImpl, {
      saveRows: async () => {
        saved += 1;
      },
      saveSummary: async () => {},
      markExpired: async () => {
        expired += 1;
      },
      markEmpty: async () => {},
      markOk: async () => {
        throw new Error("token tidak boleh ditandai valid");
      },
    });
    assert.equal(saved, 0);
    assert.equal(expired, 1);
    assert.equal(outcome.ok, false);
    assert.equal(outcome.errorCode, "TOKEN_EXPIRED");
    assert.equal(outcome.detail?.endpoint, "GET /api/v3/report/list");
    assert.equal(outcome.detail?.httpStatus, 403);
    assert.equal(outcome.peringatan, null);
  });

  it("heartbeat setelah halaman; henti di tengah menyimpan baris yang sudah ada", async () => {
    const scale = 100_000;
    const log: string[] = [];
    let saved = 0;
    let komisi = 0;
    let ok = 0;
    let expired = 0;
    const fetchImpl: typeof fetch = async (input) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      if (url.pathname === "/api/v3/dashboard/detail") {
        log.push("dash");
        return new Response(JSON.stringify({ code: 0, data: {} }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url.pathname === "/api/v1/click_report/list") {
        return new Response(JSON.stringify({ code: 0, data: { total_count: 28_284, list: [] } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      log.push("page");
      const page = Number(url.searchParams.get("page_num"));
      const size = Number(url.searchParams.get("page_size") ?? "500");
      const list = Array.from({ length: size }, (_, i) => ({
        checkout_id: `c${page}-${i}`,
        affiliate_net_commission: 1_000 * scale,
        orders: [
          {
            order_sn: `SN${page}-${i}`,
            display_order_status: 1,
            items: [{ item_name: `B${page}-${i}`, qty: 1, item_commission: 1_000 * scale, actual_amount: 2_000 * scale }],
          },
        ],
      }));
      return new Response(JSON.stringify({ code: 0, data: { list, total_count: size * 3 } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const outcome = await pullShopeeRange("acc-rizkia", COOKIE, "2026-11-20", "2026-11-20", fetchImpl, {
      onTick: () => {
        log.push("tick");
        if (log.filter((item) => item === "page").length >= 2) throw new Error(PULL_HENTI);
      },
      saveRows: async (_id, _dari, _sampai, rows) => {
        saved += rows.length;
        komisi += rows.reduce((sum, row) => sum + row.komisiBersih, 0);
      },
      saveSummary: async () => {},
      markExpired: async () => {
        expired += 1;
      },
      markEmpty: async () => {
        throw new Error("bukan kosong");
      },
      markOk: async () => {
        ok += 1;
      },
    });
    assert.equal(expired, 0);
    assert.equal(ok, 0);
    assert.equal(outcome.ok, false);
    assert.equal(outcome.errorCode, "PULL_TIMEOUT");
    assert.equal(outcome.stopJob, false);
    assert.equal(saved, 1_000);
    assert.equal(outcome.jumlahBaris, 1_000);
    assert.equal(komisi, 1_000_000);
    const firstPage = log.indexOf("page");
    assert.equal(log[firstPage + 1], "tick");
    assert.ok(log.filter((item) => item === "page").length >= 2);
  });

  it("komisi dua halaman dijumlah mentah lalu dibulatkan sekali", async () => {
    const raw = 3_000;
    let komisi = 0;
    const fetchImpl: typeof fetch = async (input) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      if (url.pathname === "/api/v1/click_report/list") {
        return new Response(JSON.stringify({ code: 0, data: { total_count: 10, list: [] } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      const page = Number(url.searchParams.get("page_num"));
      const size = Number(url.searchParams.get("page_size"));
      assert.equal(size, 50);
      const list = Array.from({ length: size }, (_, i) => ({
        checkout_id: `c${page}-${i}`,
        affiliate_net_commission: raw,
        orders: [
          {
            order_sn: `S${page}-${i}`,
            display_order_status: 1,
            items: [{ item_name: `B${page}-${i}`, qty: 1, item_commission: raw, actual_amount: raw }],
          },
        ],
      }));
      return new Response(JSON.stringify({ code: 0, data: { list, total_count: size * 2 } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const outcome = await pullShopeeRange("acc-ipal", COOKIE, "2026-11-20", "2026-11-20", fetchImpl, {
      pageSize: 50,
      saveRows: async (_id, _dari, _sampai, rows) => {
        komisi += rows.reduce((sum, row) => sum + row.komisiBersih, 0);
      },
      saveSummary: async () => {},
      markExpired: async () => {
        throw new Error("bukan kedaluwarsa");
      },
      markEmpty: async () => {
        throw new Error("bukan kosong");
      },
      markOk: async () => {},
    });
    assert.equal(outcome.ok, true);
    assert.equal(outcome.jumlahBaris, 100);
    assert.equal(komisi, 3);
    assert.notEqual(komisi, 4);
  });

  it("halaman menambah dan hapus tanggal hanya sekali", async () => {
    const total = 120;
    const db = new Map<string, number>();
    let mode: "timpa" | "tambah" = "timpa";
    const modes: string[] = [];
    let deletes = 0;
    const fetchImpl: typeof fetch = async (input) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      if (url.pathname !== "/api/v3/report/list") throw new Error(url.pathname);
      const page = Number(url.searchParams.get("page_num"));
      const size = Number(url.searchParams.get("page_size"));
      const start = (page - 1) * size;
      const n = Math.max(0, Math.min(size, total - start));
      const list = Array.from({ length: n }, (_, i) => ({
        checkout_id: `c${start + i}`,
        affiliate_net_commission: 100_000,
        orders: [{
          order_sn: `O${start + i}`,
          display_order_status: 1,
          items: [{ item_name: `B${start + i}`, qty: 1, item_commission: 100_000, actual_amount: 100_000 }],
        }],
      }));
      return new Response(JSON.stringify({ code: 0, data: { list, total_count: total } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const tarik = (mulai: number, max: number, timpa: boolean) => pullShopeeRange("acc-ria", COOKIE, "2026-11-20", "2026-11-20", fetchImpl, {
      pageSize: 50,
      mulaiHalaman: mulai,
      maxHalaman: max,
      timpa,
      laporan: ["pesanan"],
      onCommit: async ({ mode: next }) => {
        mode = next;
        modes.push(next);
      },
      saveRows: async (_id, _dari, _sampai, rows) => {
        if (mode === "timpa") {
          db.clear();
          deletes += 1;
        }
        for (const row of rows) db.set(`${row.orderId}\0${row.namaProduk}`, 1);
      },
      saveSummary: async () => {},
      markOk: async () => {},
      markEmpty: async () => {
        throw new Error("bukan kosong");
      },
      markExpired: async () => {
        throw new Error("bukan kedaluwarsa");
      },
    });
    const pertama = await tarik(1, 1, true);
    assert.equal(pertama.lanjut, true);
    assert.equal(db.size, 50);
    assert.equal(deletes, 1);
    const kedua = await tarik(2, 1, false);
    assert.equal(kedua.lanjut, true);
    assert.equal(db.size, 100);
    assert.equal(deletes, 1);
    const ketiga = await tarik(3, 1, false);
    assert.equal(ketiga.ok, true);
    assert.equal(Boolean(ketiga.lanjut), false);
    assert.equal(db.size, 120);
    assert.equal(deletes, 1);
    assert.deepEqual(modes, ["timpa", "tambah", "tambah"]);
  });

  it("dua halaman dalam satu panggilan: timpa sekali lalu tambah", async () => {
    const db = new Map<string, number>();
    let mode: "timpa" | "tambah" = "timpa";
    const modes: string[] = [];
    let deletes = 0;
    const fetchImpl: typeof fetch = async (input) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      if (url.pathname === "/api/v1/click_report/list") {
        return new Response(JSON.stringify({ code: 0, data: { total_count: 10, list: [] } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      const page = Number(url.searchParams.get("page_num"));
      const size = Number(url.searchParams.get("page_size"));
      const list = Array.from({ length: size }, (_, i) => ({
        checkout_id: `c${page}-${i}`,
        affiliate_net_commission: 3_000,
        orders: [{
          order_sn: `S${page}-${i}`,
          display_order_status: 1,
          items: [{ item_name: `B${page}-${i}`, qty: 1, item_commission: 3_000, actual_amount: 3_000 }],
        }],
      }));
      return new Response(JSON.stringify({ code: 0, data: { list, total_count: size * 2 } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const outcome = await pullShopeeRange("acc-ipal", COOKIE, "2026-11-20", "2026-11-20", fetchImpl, {
      pageSize: 50,
      onCommit: async ({ mode: next }) => {
        mode = next;
        modes.push(next);
      },
      saveRows: async (_id, _dari, _sampai, rows) => {
        if (mode === "timpa") {
          db.clear();
          deletes += 1;
        }
        for (const row of rows) db.set(`${row.orderId}\0${row.namaProduk}`, row.komisiBersih);
      },
      saveSummary: async () => {},
      markExpired: async () => {
        throw new Error("bukan kedaluwarsa");
      },
      markEmpty: async () => {
        throw new Error("bukan kosong");
      },
      markOk: async () => {},
    });
    assert.equal(outcome.ok, true);
    assert.equal(deletes, 1);
    assert.equal(db.size, 100);
    assert.deepEqual(modes, ["timpa", "tambah"]);
    assert.equal([...db.values()].reduce((sum, n) => sum + n, 0), 3);
  });
});

describe("upsert halaman", () => {
  function baris(n: number): FlatRow {
    return {
      orderId: `o${n}`,
      checkoutId: null,
      waktu: new Date("2026-11-20T01:00:00.000Z"),
      tanggal: "2026-11-20",
      statusPesanan: "Selesai",
      orderStatusMentah: "COMPLETED",
      namaProduk: `Produk ${n}`,
      jumlah: 1,
      harga: 1000,
      total: 1000,
      komisi: 100,
      komisiBersih: 80,
      komisiBarang: 80,
      netRaw: 80,
      bawaBersih: true,
      statusKomisi: "valid",
      tagLink: [null, null, null, null, null],
    };
  }

  it("satu halaman paling banyak satu statement unnest, tanpa delete", async () => {
    const sql: string[] = [];
    await tulisKonversi(async (text) => {
      sql.push(text);
    }, "acc", [baris(1), baris(2), baris(3)]);
    assert.equal(sql.length, 1);
    assert.match(sql[0] ?? "", /from unnest/i);
    assert.match(sql[0] ?? "", /on conflict \(account_id, order_id, nama_produk\) do update/i);
    assert.equal(/delete\s+from/i.test(sql[0] ?? ""), false);
  });

  it("memecah di atas 500 baris, tetap tanpa insert per baris", async () => {
    const sql: string[] = [];
    const rows = Array.from({ length: 501 }, (_, i) => baris(i));
    await tulisKonversi(async (text) => {
      sql.push(text);
    }, "acc", rows);
    assert.equal(sql.length, 2);
    assert.equal(sql.every((text) => /from unnest/i.test(text)), true);
  });
});
