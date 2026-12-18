import { i as aesKey } from "./admin-middleware-aM2o2XAu.mjs";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
//#region node_modules/.nitro/vite/services/ssr/assets/crypto.server-BnzRCeAP.js
function encryptToken(token) {
	const key = aesKey();
	const iv = randomBytes(12);
	const cipher = createCipheriv("aes-256-gcm", key, iv);
	const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
	const tag = cipher.getAuthTag();
	return Buffer.concat([
		iv,
		tag,
		encrypted
	]).toString("base64");
}
function decryptToken(enc) {
	const key = aesKey();
	const buf = Buffer.from(enc, "base64");
	const iv = buf.subarray(0, 12);
	const tag = buf.subarray(12, 28);
	const data = buf.subarray(28);
	const decipher = createDecipheriv("aes-256-gcm", key, iv);
	decipher.setAuthTag(tag);
	return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
function tokenHint(token) {
	return token.slice(-4);
}
//#endregion
export { decryptToken, encryptToken, tokenHint };
