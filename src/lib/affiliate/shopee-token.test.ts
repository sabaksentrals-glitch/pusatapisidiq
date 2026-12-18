import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AppError } from "./config.server.ts";
import { judgeShopeeResponse, normalizeShopeeToken, publicDetail } from "./shopee-token.ts";

const FORMAT = "Format cookie tidak dikenali. Pakai Export Header String atau JSON Cookie Editor.";
const SESSION = "Cookie bukan dari affiliate.shopee.co.id yang sedang login.";

function fail(fn: () => unknown): AppError {
  try {
    fn();
  } catch (err) {
    assert.ok(err instanceof AppError);
    return err;
  }
  assert.fail("seharusnya melempar");
}

describe("normalizeShopeeToken", () => {
  it("menggabungkan JSON Cookie Editor dan membuang domain lain", () => {
    const raw = JSON.stringify([
      { name: "NID", value: "google-secret", domain: ".google.com" },
      { name: "SPC_EC", value: "ec-1", domain: ".shopee.co.id" },
      { name: "SPC_ST", value: "st-1", domain: "affiliate.shopee.co.id" },
      { name: "csrftoken", value: "c-1" },
      { name: "skip", value: "nope", domain: "notshopee.co.id" },
    ]);
    assert.equal(normalizeShopeeToken(raw), "SPC_EC=ec-1; SPC_ST=st-1; csrftoken=c-1");
  });

  it("menerima objek name-value dan header string", () => {
    assert.equal(normalizeShopeeToken({ SPC_EC: "ec-1", lang: "id" }), "SPC_EC=ec-1; lang=id");
    assert.equal(normalizeShopeeToken("SPC_EC=ec-1; SPC_ST=st-1"), "SPC_EC=ec-1; SPC_ST=st-1");
    assert.equal(normalizeShopeeToken("Cookie: SPC_EC=ec-1\nSPC_ST=st-1\n"), "SPC_EC=ec-1; SPC_ST=st-1");
  });

  it("menolak JSON rusak, teks acak, dan cookie tanpa SPC", () => {
    const secret = "LEAK-COOKIE-VALUE-999";
    const broken = fail(() => normalizeShopeeToken(`{bukan json ${secret}`));
    assert.equal(broken.status, 400);
    assert.equal(broken.code, "VALIDATION_ERROR");
    assert.equal(broken.fields?.token, FORMAT);
    assert.equal(JSON.stringify(broken).includes(secret), false);

    const random = fail(() => normalizeShopeeToken("teks acak tanpa cookie"));
    assert.equal(random.code, "VALIDATION_ERROR");
    assert.equal(random.message, SESSION);

    const noSpc = fail(() => normalizeShopeeToken("a=b; c=d"));
    assert.equal(noSpc.fields?.token, SESSION);
  });
});

describe("judgeShopeeResponse", () => {
  it("valid hanya jika profil akun terbaca", () => {
    assert.equal(judgeShopeeResponse(200, JSON.stringify({ code: 0, msg: "success" })).kind, "kedaluwarsa");
    assert.equal(judgeShopeeResponse(200, JSON.stringify({ code: 0, data: { user_id: 9, name: "Ipal" } })).kind, "valid");
    assert.equal(judgeShopeeResponse(200, JSON.stringify({ code: 5, data: { user_id: 9 } })).kind, "valid");
  });

  it("30001 dan 401 menjadi kedaluwarsa dengan detail aman", () => {
    const denied = judgeShopeeResponse(200, JSON.stringify({ code: 30001, msg: "no login" }));
    assert.equal(denied.kind, "kedaluwarsa");
    assert.deepEqual(denied.detail, { httpStatus: 200, shopeeCode: 30001, shopeeMsg: "no login" });
    assert.equal(judgeShopeeResponse(401, "").kind, "kedaluwarsa");
    assert.equal(judgeShopeeResponse(403, JSON.stringify({ code: 0 })).kind, "kedaluwarsa");
  });

  it("halaman non-JSON menjadi NON_JSON tanpa menyertakan body", () => {
    const page = `<html>captcha SPC_EC=${"x".repeat(40)}</html>`;
    const probe = judgeShopeeResponse(200, page);
    assert.equal(probe.kind, "kedaluwarsa");
    assert.equal(probe.detail.shopeeCode, "NON_JSON");
    assert.equal(probe.detail.shopeeMsg, "");
    assert.equal(JSON.stringify(probe).includes("SPC_EC"), false);
  });
});

describe("publicDetail", () => {
  it("membuang pesan yang berisi cookie", () => {
    const detail = publicDetail({ httpStatus: 200, shopeeCode: 1, shopeeMsg: "lihat SPC_EC=rahasia-panjang" });
    assert.equal(detail.shopeeMsg, "");
    assert.equal(JSON.stringify(detail).includes("rahasia"), false);
  });
});
