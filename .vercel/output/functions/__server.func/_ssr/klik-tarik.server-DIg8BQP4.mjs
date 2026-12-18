import { t as AppError } from "./admin-middleware-aM2o2XAu.mjs";
import { n as q, r as tx } from "./db.server-aRWF3eRQ.mjs";
import { n as clickExportQuery } from "./shopee-pull-D-Qu--5G.mjs";
import { simpanBerkas } from "./berkas-tarik.server-DwAIaxNP.mjs";
import { t as shopeeFetch } from "./service.server-BWmM5cEq.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/klik-tarik.server-DIg8BQP4.js
var HENTI = "PULL_HENTI";
var CSV_MAKS = 64e6;
var EKSPOR = "/api/v1/click_report/export";
var DAFTAR = "/api/v1/export/list";
var UNDUH = "/api/v1/export/download";
var COBA_EKSPOR = 3;
function eachDay(dari, sampai) {
	const out = [];
	const start = Date.parse(`${dari}T00:00:00Z`);
	const end = Date.parse(`${sampai}T00:00:00Z`);
	for (let t = start; t <= end; t += 864e5) out.push(new Date(t).toISOString().slice(0, 10));
	return out;
}
function rekam(value) {
	return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
function angkaJendela(jendela) {
	const [a, b] = jendela.split("-");
	const mulai = Number(a);
	const akhir = Number(b);
	if (!Number.isFinite(mulai) || !Number.isFinite(akhir) || akhir < mulai) return null;
	return {
		mulai,
		akhir
	};
}
function parseTugas(raw) {
	if (!raw) return null;
	const m = /^(m|s|i)(\d*):([\s\S]+)$/.exec(raw);
	if (!m) return null;
	const head = m[1] ?? "";
	const gagal = Number(m[2] ?? "") || 0;
	const body = m[3] ?? "";
	const kosong = {
		gagal,
		maxId: 0,
		id: "",
		sisa: ""
	};
	if (head === "m") {
		const parts = body.split(",");
		const jendela = angkaJendela(parts[0] ?? "");
		if (!jendela) return null;
		return {
			jenis: "mulai",
			...kosong,
			...jendela,
			sisa: parts.slice(1).join(",")
		};
	}
	const pisah = body.indexOf(":");
	if (pisah < 0) return null;
	const kunci = body.slice(0, pisah);
	const ekor = body.slice(pisah + 1);
	const pisah2 = ekor.indexOf(":");
	const jendela = angkaJendela(pisah2 < 0 ? ekor : ekor.slice(0, pisah2));
	if (!jendela) return null;
	const sisa = pisah2 < 0 ? "" : ekor.slice(pisah2 + 1);
	if (head === "s") return {
		jenis: "sesudah",
		...kosong,
		maxId: Number(kunci) || 0,
		...jendela,
		sisa
	};
	if (!kunci) return null;
	return {
		jenis: "id",
		...kosong,
		id: kunci,
		...jendela,
		sisa
	};
}
function tulisTugas(t) {
	if (!t) return null;
	const jendela = `${t.mulai}-${t.akhir}`;
	if (t.jenis === "mulai") return `m${t.gagal}:${jendela}${t.sisa ? `,${t.sisa}` : ""}`;
	const ekor = `${jendela}${t.sisa ? `:${t.sisa}` : ""}`;
	if (t.jenis === "sesudah") return `s${t.gagal}:${t.maxId}:${ekor}`;
	return `i${t.gagal}:${t.id}:${ekor}`;
}
function bagiDua(t) {
	if (t.akhir - t.mulai < 3600) return null;
	const mid = t.mulai + Math.floor((t.akhir - t.mulai) / 2);
	const antri = [`${mid + 1}-${t.akhir}`, ...t.sisa.split(",").filter(Boolean)].join(",");
	return tulisTugas({
		jenis: "mulai",
		gagal: 0,
		maxId: 0,
		id: "",
		mulai: t.mulai,
		akhir: mid,
		sisa: antri
	});
}
function itemEkspor(body) {
	const data = rekam(rekam(body)?.data) ?? rekam(body);
	const list = Array.isArray(data?.list) ? data.list : [];
	const out = [];
	for (const entry of list) {
		const rec = rekam(entry);
		if (!rec) continue;
		const id = Number(rec.task_id ?? rec.taskId ?? rec.id);
		const statusMentah = rec.status ?? rec.task_status ?? rec.taskStatus;
		const status = typeof statusMentah === "number" ? statusMentah : Number(statusMentah);
		const teks = String(statusMentah ?? "").toLowerCase();
		const statusAngka = Number.isFinite(status) && String(statusMentah ?? "").trim() !== "" ? status : teks.includes("success") || teks.includes("finish") || teks.includes("done") || teks.includes("complete") || teks === "selesai" ? 3 : teks.includes("fail") || teks.includes("gagal") || teks.includes("error") ? 4 : teks.includes("process") || teks.includes("queue") || teks.includes("pending") || teks.includes("running") ? 2 : 0;
		if (!Number.isFinite(id)) continue;
		const tipe = String(rec.task_type ?? rec.taskType ?? rec.type ?? "").toLowerCase();
		const nama = String(rec.file_name ?? rec.fileName ?? rec.name ?? "").toLowerCase();
		out.push({
			id,
			status: statusAngka,
			klik: tipe.includes("click") || tipe.includes("klik") || nama.includes("click") || nama.includes("klik")
		});
	}
	return out.sort((a, b) => b.id - a.id);
}
function idDariEkspor(body) {
	const data = rekam(rekam(body)?.data) ?? rekam(body);
	const id = Number(data?.task_id ?? data?.taskId ?? data?.id);
	return Number.isFinite(id) && id > 0 ? id : null;
}
function kelas(result) {
	if (result.expired) return "expired";
	if (result.limited || result.detail.shopeeCode === 90309999) return "limited";
	if (result.detail.shopeeCode === 5010) return "antrian";
	if (result.detail.shopeeCode === 5008) return "sudah";
	if (result.httpStatus === 200 && result.detail.shopeeCode === 0) return "ok";
	return "fail";
}
async function panggil(input) {
	return shopeeFetch({
		cookie: input.cookie,
		hostKey: "affiliate",
		metode: "GET",
		path: input.path,
		query: input.query,
		timeoutMs: input.timeoutMs,
		header: { "Affiliate-Program-Type": "1" },
		accept: input.csv ? "*/*" : void 0,
		batasByte: input.csv ? CSV_MAKS : void 0,
		utuh: Boolean(input.csv),
		ikutRedirect: Boolean(input.csv)
	});
}
async function tarikKlikBurst(input) {
	const days = eachDay(input.dari, input.sampai);
	if (!days.length) {
		await q(`update pull_jobs set klik_selesai = true where id = $1::uuid and lease_token = $2::uuid and status = 'jalan'`, [input.jobId, input.token], 2e3);
		return {
			selesai: true,
			halaman: 0,
			errorCode: null
		};
	}
	let halaman = 0;
	const simpan = async (kursor, hari, selesai, tugas) => {
		await tx(async (query) => {
			await query(`select set_config('lock_timeout', '2s', true)`);
			await query(`select set_config('statement_timeout', '8s', true)`);
			if (!(await query(`update pull_jobs
         set kursor_klik = $2,
             klik_hari = $3::date,
             klik_selesai = $4,
             klik_tugas = $5,
             progress_at = now(),
             lease_until = now() + interval '45 seconds'
         where id = $1::uuid and lease_token = $6::uuid and status = 'jalan'
         returning id`, [
				input.jobId,
				kursor,
				hari,
				selesai,
				tugas,
				input.token
			]))[0]) throw new Error(HENTI);
		}, {
			kunciMs: 2e3,
			pernyataanMs: 8e3
		});
	};
	const gagalHttp = (result) => {
		const jenis = kelas(result);
		if (jenis === "expired") return "TOKEN_EXPIRED";
		if (jenis === "limited" || jenis === "antrian") return "SHOPEE_RATE_LIMITED";
		return "CLICK_REPORT_UNAVAILABLE";
	};
	try {
		while (Date.now() < input.deadline - 400 && Date.now() < input.jobDeadline) {
			const live = (await q(`select kursor_klik, klik_hari::text as klik_hari, klik_selesai, klik_tugas
         from pull_jobs where id = $1::uuid and status = 'jalan' and lease_token = $2::uuid`, [input.jobId, input.token], 2e3))[0];
			if (!live) return {
				selesai: false,
				halaman,
				errorCode: null
			};
			if (live.klik_selesai) return {
				selesai: true,
				halaman,
				errorCode: null
			};
			const hari = (live.klik_hari ? String(live.klik_hari).slice(0, 10) : days[0]) || days[0];
			const idx = Math.max(0, days.indexOf(hari));
			const tugas = parseTugas(live.klik_tugas);
			const sisaMs = Math.max(3e3, Math.min(2e4, input.deadline - Date.now(), input.jobDeadline - Date.now()));
			if (tugas && tugas.jenis !== "mulai") {
				const daftar = await panggil({
					cookie: input.cookie,
					path: DAFTAR,
					query: {
						page_num: 1,
						page_size: 20,
						file_name: "",
						type: ""
					},
					timeoutMs: sisaMs
				});
				if (kelas(daftar) !== "ok") return {
					selesai: false,
					halaman,
					errorCode: gagalHttp(daftar)
				};
				const items = itemEkspor(daftar.body);
				let item = null;
				if (tugas.jenis === "id") item = items.find((row) => String(row.id) === tugas.id) ?? null;
				else {
					const baru = items.filter((row) => row.id > tugas.maxId);
					item = baru.filter((row) => row.klik)[0] ?? (baru.length === 1 ? baru[0] : null);
				}
				if (!item || item.status === 1 || item.status === 2 || item.status === 0) {
					if (item && tugas.jenis === "sesudah") await simpan(0, hari, false, tulisTugas({
						...tugas,
						jenis: "id",
						id: String(item.id)
					}));
					if (Date.now() + 2500 >= input.deadline || Date.now() + 2500 >= input.jobDeadline) return {
						selesai: false,
						halaman,
						errorCode: null
					};
					await new Promise((resolve) => setTimeout(resolve, 1e3));
					continue;
				}
				if (item.status !== 3) {
					const gagal = tugas.gagal + 1;
					if (gagal >= COBA_EKSPOR) return {
						selesai: false,
						halaman,
						errorCode: "CLICK_REPORT_UNAVAILABLE"
					};
					await simpan(0, hari, false, tulisTugas({
						...tugas,
						jenis: "mulai",
						gagal
					}));
					return {
						selesai: false,
						halaman,
						errorCode: null
					};
				}
				const unduh = await panggil({
					cookie: input.cookie,
					path: UNDUH,
					query: { task_id: item.id },
					timeoutMs: Math.max(5e3, Math.min(12e4, input.jobDeadline - Date.now())),
					csv: true
				});
				if (unduh.expired) return {
					selesai: false,
					halaman,
					errorCode: "TOKEN_EXPIRED"
				};
				if (unduh.limited) return {
					selesai: false,
					halaman,
					errorCode: "SHOPEE_RATE_LIMITED"
				};
				const csv = typeof unduh.body === "string" ? unduh.body : "";
				if (unduh.terpotong) {
					const pecah = bagiDua(tugas);
					if (!pecah) return {
						selesai: false,
						halaman,
						errorCode: "CLICK_REPORT_UNAVAILABLE"
					};
					await simpan(0, hari, false, pecah);
					halaman += 1;
					continue;
				}
				if (!csv.trim() || csv.trim().startsWith("<") || csv.trim().startsWith("{") || csv.trim().startsWith("[")) return {
					selesai: false,
					halaman,
					errorCode: "CLICK_REPORT_UNAVAILABLE"
				};
				await simpanBerkas(input.accountId, hari, "klik", tugas.mulai, csv);
				halaman += 1;
				if (tugas.sisa) {
					const parts = tugas.sisa.split(",").filter(Boolean);
					const berikutnya = angkaJendela(parts[0] ?? "");
					if (!berikutnya) return {
						selesai: false,
						halaman,
						errorCode: "CLICK_REPORT_UNAVAILABLE"
					};
					await simpan(0, hari, false, tulisTugas({
						jenis: "mulai",
						gagal: 0,
						maxId: 0,
						id: "",
						...berikutnya,
						sisa: parts.slice(1).join(",")
					}));
					continue;
				}
				const nextDay = idx < days.length - 1 ? days[idx + 1] : null;
				if (!nextDay) {
					await simpan(0, hari, true, null);
					return {
						selesai: true,
						halaman,
						errorCode: null
					};
				}
				await simpan(0, nextDay, false, null);
				continue;
			}
			if (tugas?.jenis === "mulai") {
				if (tugas.gagal >= COBA_EKSPOR) return {
					selesai: false,
					halaman,
					errorCode: "CLICK_REPORT_UNAVAILABLE"
				};
				const daftar = await panggil({
					cookie: input.cookie,
					path: DAFTAR,
					query: {
						page_num: 1,
						page_size: 20,
						file_name: "",
						type: ""
					},
					timeoutMs: sisaMs
				});
				if (kelas(daftar) !== "ok") return {
					selesai: false,
					halaman,
					errorCode: gagalHttp(daftar)
				};
				const maxId = itemEkspor(daftar.body).reduce((max, row) => Math.max(max, row.id), 0);
				const ekspor = await panggil({
					cookie: input.cookie,
					path: EKSPOR,
					query: {
						click_time_s: tugas.mulai,
						click_time_e: tugas.akhir,
						page_num: 1,
						page_size: 20
					},
					timeoutMs: sisaMs,
					csv: true
				});
				const csvLangsung = typeof ekspor.body === "string" ? ekspor.body.trim() : "";
				if (csvLangsung && !csvLangsung.startsWith("{") && !csvLangsung.startsWith("<") && !csvLangsung.startsWith("[")) {
					await simpanBerkas(input.accountId, hari, "klik", tugas.mulai, csvLangsung);
					halaman += 1;
					if (tugas.sisa) {
						const parts = tugas.sisa.split(",").filter(Boolean);
						const berikutnya = angkaJendela(parts[0] ?? "");
						if (!berikutnya) return {
							selesai: false,
							halaman,
							errorCode: "CLICK_REPORT_UNAVAILABLE"
						};
						await simpan(0, hari, false, tulisTugas({
							jenis: "mulai",
							gagal: 0,
							maxId: 0,
							id: "",
							...berikutnya,
							sisa: parts.slice(1).join(",")
						}));
						continue;
					}
					const nextDay = idx < days.length - 1 ? days[idx + 1] : null;
					if (!nextDay) {
						await simpan(0, hari, true, null);
						return {
							selesai: true,
							halaman,
							errorCode: null
						};
					}
					await simpan(0, nextDay, false, null);
					continue;
				}
				const jenis = kelas(ekspor);
				if (jenis === "expired") return {
					selesai: false,
					halaman,
					errorCode: "TOKEN_EXPIRED"
				};
				if (jenis === "limited" || jenis === "antrian") return {
					selesai: false,
					halaman,
					errorCode: null
				};
				if (jenis !== "ok" && jenis !== "sudah") {
					await simpan(0, hari, false, tulisTugas({
						...tugas,
						gagal: tugas.gagal + 1
					}));
					return {
						selesai: false,
						halaman,
						errorCode: null
					};
				}
				const idBaru = idDariEkspor(ekspor.body);
				const lanjut = jenis === "sudah" ? itemEkspor(daftar.body).find((row) => row.klik && (row.status === 1 || row.status === 2)) : null;
				await simpan(0, hari, false, tulisTugas(idBaru ? {
					...tugas,
					jenis: "id",
					id: String(idBaru)
				} : lanjut ? {
					...tugas,
					jenis: "id",
					id: String(lanjut.id)
				} : {
					...tugas,
					jenis: "sesudah",
					maxId
				}));
				halaman += 1;
				return {
					selesai: false,
					halaman,
					errorCode: null
				};
			}
			const span = clickExportQuery(hari);
			await simpan(0, hari, false, tulisTugas({
				jenis: "mulai",
				gagal: 0,
				maxId: 0,
				id: "",
				mulai: span.click_time_s,
				akhir: span.click_time_e,
				sisa: ""
			}));
		}
		return {
			selesai: false,
			halaman,
			errorCode: null
		};
	} catch (err) {
		if (err instanceof Error && err.message === HENTI) return {
			selesai: false,
			halaman,
			errorCode: null
		};
		if (err instanceof AppError && err.code === "SOURCE_TIMEOUT") return {
			selesai: false,
			halaman,
			errorCode: null
		};
		return {
			selesai: false,
			halaman,
			errorCode: "SHOPEE_UNAVAILABLE"
		};
	}
}
//#endregion
export { tarikKlikBurst };
