//#region node_modules/.nitro/vite/services/ssr/assets/bersih-DnWA2aPd.js
var RAHASIA = /cookie|token|password|passwd|authorization|secret|kunci|sandi|x-auth|csrf|session|api[_-]?key/i;
/** Buang kredensial dari objek mentah sebelum disimpan atau diekspor. */
function bersihRaw(value, depth = 0) {
	if (depth > 8) return null;
	if (Array.isArray(value)) return value.slice(0, 200).map((item) => bersihRaw(item, depth + 1));
	if (!value || typeof value !== "object") {
		if (typeof value === "string" && value.length > 4e3) return value.slice(0, 4e3);
		return value;
	}
	const out = {};
	for (const [key, child] of Object.entries(value)) {
		if (RAHASIA.test(key)) continue;
		out[key] = bersihRaw(child, depth + 1);
	}
	return out;
}
/** Cegah formula injection. Angka murni (termasuk minus) tetap angka. */
function amanSel(value) {
	if (!value) return value;
	if (/^[=+@\t\r]/.test(value)) return `'${value}`;
	if (value.startsWith("-") && !/^-?\d+(\.\d+)?$/.test(value)) return `'${value}`;
	return value;
}
function csvSel(value, angka = false) {
	if (angka && typeof value === "number" && Number.isFinite(value)) return String(value);
	const text = amanSel(value == null ? "" : String(value));
	if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, "\"\"")}"`;
	return text;
}
//#endregion
export { bersihRaw as n, csvSel as r, amanSel as t };
