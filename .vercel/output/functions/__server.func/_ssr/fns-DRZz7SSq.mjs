import { i as TSS_SERVER_FUNCTION, r as createServerFn } from "./ssr.mjs";
import { n as adminMiddleware, s as errorBody, t as AppError } from "./admin-middleware-aM2o2XAu.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/fns-DRZz7SSq.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
function asFail(err) {
	if (err instanceof AppError) return {
		ok: false,
		...errorBody(err)
	};
	return {
		ok: false,
		error: {
			code: "INTERNAL",
			message: "Terjadi kesalahan, coba lagi."
		}
	};
}
var hapusDataTanggal_createServerFn_handler = createServerRpc({
	id: "5dc3ce93d76dbe1a1243f392feec688f87ca114a338486f72ae3648f41535c0f",
	name: "hapusDataTanggal",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => hapusDataTanggal.__executeServer(opts));
var hapusDataTanggal = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(hapusDataTanggal_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { hapusTanggalStatistik } = await import("./retensi.server-Bg3AGSoS.mjs");
		return {
			ok: true,
			...await hapusTanggalStatistik(data.dari, data.sampai, data.bagian ?? "semua")
		};
	} catch (err) {
		return asFail(err);
	}
});
var cekIsiBerkas_createServerFn_handler = createServerRpc({
	id: "a8ef6cc2482febf582d1c9bddf62b22b34c0818f4c0f6f2fe5412b2d54c5e785",
	name: "cekIsiBerkas",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => cekIsiBerkas.__executeServer(opts));
var cekIsiBerkas = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(cekIsiBerkas_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { hitungCekAkun } = await import("./berkas-tarik.server-DwAIaxNP.mjs");
		return {
			ok: true,
			akun: await hitungCekAkun(data.akun ?? [], data.dari, data.sampai)
		};
	} catch (err) {
		return asFail(err);
	}
});
var cekJumlahBerkas_createServerFn_handler = createServerRpc({
	id: "55ccd54219888406c52b127bfb256ac1359761d79744c621e7693b34fa5e72d5",
	name: "cekJumlahBerkas",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => cekJumlahBerkas.__executeServer(opts));
var cekJumlahBerkas = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(cekJumlahBerkas_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { hitungBerkasAkun } = await import("./berkas-tarik.server-DwAIaxNP.mjs");
		const akun = await hitungBerkasAkun(data.akun ?? [], data.dari, data.sampai, data.jenis);
		return {
			ok: true,
			jenis: data.jenis,
			akun
		};
	} catch (err) {
		return asFail(err);
	}
});
var bersihkanRetensi_createServerFn_handler = createServerRpc({
	id: "e79f586a6cb249e41d1051d5c6a89ba9aad11bcfa492519b82166eb26f4b6785",
	name: "bersihkanRetensi",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => bersihkanRetensi.__executeServer(opts));
var bersihkanRetensi = createServerFn({ method: "POST" }).middleware([adminMiddleware]).handler(bersihkanRetensi_createServerFn_handler, async () => {
	try {
		const { bersihkanDataLama } = await import("./retensi.server-Bg3AGSoS.mjs");
		return {
			ok: true,
			...await bersihkanDataLama()
		};
	} catch (err) {
		return asFail(err);
	}
});
var barisLihat_createServerFn_handler = createServerRpc({
	id: "501a91cc5db6b34c7151a09c2687efc4a39037c395eae53f7120f29246beb0f1",
	name: "barisLihat",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => barisLihat.__executeServer(opts));
var barisLihat = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((input) => input).handler(barisLihat_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { bacaKlik, bacaPesanan } = await import("./baris.server-Cmq-p-5S.mjs");
		const saring = {
			dari: data.dari,
			sampai: data.sampai,
			akun: data.akun || void 0,
			cursor: data.cursor || void 0,
			limit: 80
		};
		const hasil = data.jenis === "klik" ? await bacaKlik(saring) : await bacaPesanan(saring);
		return {
			ok: true,
			jenis: data.jenis,
			...hasil
		};
	} catch (err) {
		return asFail(err);
	}
});
var homeGate_createServerFn_handler = createServerRpc({
	id: "a2b07e0edcb68fd61f866bff39a46b624438544203f1fdada36c4723fe2f9b98",
	name: "homeGate",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => homeGate.__executeServer(opts));
var homeGate = createServerFn({ method: "GET" }).handler(homeGate_createServerFn_handler, async () => {
	const { pageConfigReady } = await import("./admin-middleware-aM2o2XAu.mjs").then((n) => n.r).then((n) => n.o);
	if (!pageConfigReady()) return {
		phase: "unready",
		role: "",
		who: ""
	};
	try {
		const { getRequest } = await import("./ssr.mjs").then((n) => n.s).then((n) => n.t);
		const { readSession } = await import("./admin-session.server-CZPEyHT_.mjs").then((n) => n.t).then((n) => n.t);
		const request = getRequest();
		const user = request ? await readSession(request) : null;
		if (!user) return {
			phase: "login",
			role: "",
			who: ""
		};
		return {
			phase: "app",
			role: user.role,
			who: user.name && !user.name.includes("@") ? user.name : ""
		};
	} catch {
		return {
			phase: "login",
			role: "",
			who: ""
		};
	}
});
var akunList_createServerFn_handler = createServerRpc({
	id: "5bc7da1ab6ecf7a24202cc9c75c7505a8144c041475f75e4fb609294ecfe12f4",
	name: "akunList",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => akunList.__executeServer(opts));
var akunList = createServerFn({ method: "GET" }).middleware([adminMiddleware]).handler(akunList_createServerFn_handler, async ({ context }) => {
	try {
		const { listAccounts } = await import("./service.server-BWmM5cEq.mjs");
		return {
			ok: true,
			items: await listAccounts(context.userId)
		};
	} catch (err) {
		return asFail(err);
	}
});
var buatAdmin_createServerFn_handler = createServerRpc({
	id: "9da6171c077478bc839a0c7c8ed854ce01ebd60210ca8b88baaea8d8bf71bf19",
	name: "buatAdmin",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => buatAdmin.__executeServer(opts));
var buatAdmin = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(buatAdmin_createServerFn_handler, async ({ context, data }) => {
	try {
		const { createAdminByOwner } = await import("./admin-session.server-CZPEyHT_.mjs").then((n) => n.t).then((n) => n.t);
		return {
			ok: true,
			user: await createAdminByOwner(context.userId, data)
		};
	} catch (err) {
		return asFail(err);
	}
});
async function simpanKunciMcp(baru) {
	const { q } = await import("./db.server-aRWF3eRQ.mjs").then((n) => n.t);
	const { randomBytes } = await import("node:crypto");
	let kunci = ((await q(`select nilai from pengaturan where kunci = 'mcp_kunci'`))[0]?.nilai ?? "").trim();
	if (baru || kunci.length < 32) {
		const env = (process.env.MCP_API_KEY ?? "").trim();
		kunci = !baru && env.length >= 32 ? env : randomBytes(32).toString("hex");
		await q(`insert into pengaturan (kunci, nilai) values ('mcp_kunci', $1)
       on conflict (kunci) do update set nilai = excluded.nilai`, [kunci]);
	}
	return {
		kunci,
		url: "/mcp"
	};
}
var kunciMcpBaca_createServerFn_handler = createServerRpc({
	id: "f12e4e3fcf5dbae4fa3a65fecb48471b770edc396fc1dc432b8f8456e68e373b",
	name: "kunciMcpBaca",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => kunciMcpBaca.__executeServer(opts));
var kunciMcpBaca = createServerFn({ method: "GET" }).middleware([adminMiddleware]).handler(kunciMcpBaca_createServerFn_handler, async ({ context }) => {
	try {
		if (context.role !== "owner") throw new AppError(403, "FORBIDDEN", "Hanya owner yang bisa melihat kunci MCP.");
		return {
			ok: true,
			...await simpanKunciMcp(false)
		};
	} catch (err) {
		return asFail(err);
	}
});
var kunciMcpBaru_createServerFn_handler = createServerRpc({
	id: "bf739ec11c4f6869be2ed9d5e319aa9dd873505bdcba0b09adcdfb5cbea642f6",
	name: "kunciMcpBaru",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => kunciMcpBaru.__executeServer(opts));
var kunciMcpBaru = createServerFn({ method: "POST" }).middleware([adminMiddleware]).handler(kunciMcpBaru_createServerFn_handler, async ({ context }) => {
	try {
		if (context.role !== "owner") throw new AppError(403, "FORBIDDEN", "Hanya owner yang bisa mengganti kunci MCP.");
		return {
			ok: true,
			...await simpanKunciMcp(true)
		};
	} catch (err) {
		return asFail(err);
	}
});
var akunCreate_createServerFn_handler = createServerRpc({
	id: "0026c2960c4cce56058df8921bf574c71866c6ebe4b9e796060f9211efa413f9",
	name: "akunCreate",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => akunCreate.__executeServer(opts));
var akunCreate = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(akunCreate_createServerFn_handler, async ({ context, data }) => {
	try {
		const { createAccount } = await import("./service.server-BWmM5cEq.mjs");
		return {
			ok: true,
			item: await createAccount(context.userId, data.label, data.token, Boolean(data.bebas))
		};
	} catch (err) {
		return asFail(err);
	}
});
var akunUpdate_createServerFn_handler = createServerRpc({
	id: "1f64a2e26af7050d63c9a89dca04fc362c2250b9e4c9cefb2b4f030892d45166",
	name: "akunUpdate",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => akunUpdate.__executeServer(opts));
var akunUpdate = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(akunUpdate_createServerFn_handler, async ({ context, data }) => {
	try {
		const { updateAccount } = await import("./service.server-BWmM5cEq.mjs");
		return {
			ok: true,
			item: await updateAccount(context.userId, data.id, {
				label: data.label,
				token: data.token
			})
		};
	} catch (err) {
		return asFail(err);
	}
});
var akunDelete_createServerFn_handler = createServerRpc({
	id: "941e17fb44df7aa4fe2414141c76ec8b6fb026e449e9173971966919614f1d6e",
	name: "akunDelete",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => akunDelete.__executeServer(opts));
var akunDelete = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((id) => id).handler(akunDelete_createServerFn_handler, async ({ context, data }) => {
	try {
		const { deleteAccount } = await import("./service.server-BWmM5cEq.mjs");
		await deleteAccount(context.userId, data);
		return { ok: true };
	} catch (err) {
		return asFail(err);
	}
});
var akunCek_createServerFn_handler = createServerRpc({
	id: "8cce00091494e736fb67c350b6e9e2534db7a6624511171b56256a1b6cbad62f",
	name: "akunCek",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => akunCek.__executeServer(opts));
var akunCek = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((id) => id).handler(akunCek_createServerFn_handler, async ({ context, data }) => {
	try {
		const { checkToken } = await import("./service.server-BWmM5cEq.mjs");
		return {
			ok: true,
			...await checkToken(context.userId, data)
		};
	} catch (err) {
		return asFail(err);
	}
});
var tarikMulai_createServerFn_handler = createServerRpc({
	id: "7608357cbf2ee5aa8fbbec225d8bab040575ab4e8f6e951d94767ab73288af01",
	name: "tarikMulai",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => tarikMulai.__executeServer(opts));
var tarikMulai = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(tarikMulai_createServerFn_handler, async ({ context, data }) => {
	try {
		const { startPull } = await import("./service.server-BWmM5cEq.mjs");
		return {
			ok: true,
			...await startPull(context.userId, data.akun, data.dari, data.sampai, data.laporan)
		};
	} catch (err) {
		return asFail(err);
	}
});
var tarikStatus_createServerFn_handler = createServerRpc({
	id: "7fecbb904dfba1d0f75b5f505edf456b77fe3cd1875fd261359af5a84c009124",
	name: "tarikStatus",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => tarikStatus.__executeServer(opts));
var tarikStatus = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((jobId) => jobId).handler(tarikStatus_createServerFn_handler, async ({ data }) => {
	try {
		const { jobStatus } = await import("./service.server-BWmM5cEq.mjs");
		return {
			ok: true,
			...await jobStatus(data)
		};
	} catch (err) {
		return asFail(err);
	}
});
var tarikSemua_createServerFn_handler = createServerRpc({
	id: "1729dc2202ecca1ceb93b1664e88b5e1a00374a5bb18c1cdef10efb47717f3a7",
	name: "tarikSemua",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => tarikSemua.__executeServer(opts));
var tarikSemua = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(tarikSemua_createServerFn_handler, async ({ context, data }) => {
	try {
		const { tarikSemuaAkun } = await import("./service.server-BWmM5cEq.mjs");
		return {
			ok: true,
			...await tarikSemuaAkun({
				role: context.role,
				ownerId: context.userId,
				akun: data.akun,
				dari: data.dari,
				sampai: data.sampai,
				laporan: data.laporan
			})
		};
	} catch (err) {
		return asFail(err);
	}
});
var tarikSemuaStatus_createServerFn_handler = createServerRpc({
	id: "9c4f841174b48e7d297afb2ce388f3d46e56c639d4a4aea9d176ba8d0cbe55fc",
	name: "tarikSemuaStatus",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => tarikSemuaStatus.__executeServer(opts));
var tarikSemuaStatus = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((input) => input).handler(tarikSemuaStatus_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses untuk tindakan ini.");
		const { ringkasTarik, ringkasJobs } = await import("./service.server-BWmM5cEq.mjs");
		if (typeof data === "string") return {
			ok: true,
			...await ringkasTarik(data)
		};
		const ids = data.jobIds?.length ? data.jobIds : data.jobId ? [data.jobId] : [];
		if (ids.length > 1) return {
			ok: true,
			...await ringkasJobs(ids)
		};
		return {
			ok: true,
			...await ringkasTarik(ids[0] ?? "")
		};
	} catch (err) {
		return asFail(err);
	}
});
var tarikBatal_createServerFn_handler = createServerRpc({
	id: "ee439ec37d33c31706ebbc239140ea3aec154fa7d7e5c2def5dd839304f3fd41",
	name: "tarikBatal",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => tarikBatal.__executeServer(opts));
var tarikBatal = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(tarikBatal_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { batalTarik } = await import("./service.server-BWmM5cEq.mjs");
		return {
			ok: true,
			...await batalTarik(data)
		};
	} catch (err) {
		return asFail(err);
	}
});
var tampilkanShopee_createServerFn_handler = createServerRpc({
	id: "7be63a5c955e419717ce30288ad8046f84885eabfd2e1be67fb9e06a613343cd",
	name: "tampilkanShopee",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => tampilkanShopee.__executeServer(opts));
var tampilkanShopee = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(tampilkanShopee_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { tampilkanShopee: simpan } = await import("./service.server-BWmM5cEq.mjs");
		return {
			ok: true,
			...await simpan(data.akun, data.dari, data.sampai)
		};
	} catch (err) {
		return asFail(err);
	}
});
var dataRingkas_createServerFn_handler = createServerRpc({
	id: "060c52136dd3811b72a509755b8a86fcbb190cd12a3d04ffe4251ef2d8b93311",
	name: "dataRingkas",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => dataRingkas.__executeServer(opts));
var dataRingkas = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((input) => input).handler(dataRingkas_createServerFn_handler, async ({ context, data }) => {
	try {
		const { ringkasan } = await import("./service.server-BWmM5cEq.mjs");
		return {
			ok: true,
			...await ringkasan(context.userId, data.dari, data.sampai, data.akun)
		};
	} catch (err) {
		return asFail(err);
	}
});
var dataKonversi_createServerFn_handler = createServerRpc({
	id: "b6932b7b54f8d4dde56cbdaf4b7b5629aa26b21d186c19f266f9f13ee201fdcd",
	name: "dataKonversi",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => dataKonversi.__executeServer(opts));
var dataKonversi = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((input) => input).handler(dataKonversi_createServerFn_handler, async ({ context, data }) => {
	try {
		const { konversi } = await import("./service.server-BWmM5cEq.mjs");
		return {
			ok: true,
			...await konversi({
				ownerId: context.userId,
				...data
			})
		};
	} catch (err) {
		return asFail(err);
	}
});
var jadwalTarikBaca_createServerFn_handler = createServerRpc({
	id: "1b818e2fcbdc49f475637d6915bccab9558fff61562b72aa670cc59086d7f161",
	name: "jadwalTarikBaca",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => jadwalTarikBaca.__executeServer(opts));
var jadwalTarikBaca = createServerFn({ method: "GET" }).middleware([adminMiddleware]).handler(jadwalTarikBaca_createServerFn_handler, async ({ context }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { bacaJadwalTarik } = await import("./ads.server-DeTNm5PO.mjs");
		return {
			ok: true,
			item: await bacaJadwalTarik()
		};
	} catch (err) {
		return asFail(err);
	}
});
var jadwalTarikSimpan_createServerFn_handler = createServerRpc({
	id: "3aa4dc2883fa582d51b99133af599cf9062240492e0be3f3d359d7db41542716",
	name: "jadwalTarikSimpan",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => jadwalTarikSimpan.__executeServer(opts));
var jadwalTarikSimpan = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(jadwalTarikSimpan_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { simpanJadwalTarik } = await import("./ads.server-DeTNm5PO.mjs");
		return {
			ok: true,
			item: await simpanJadwalTarik(data)
		};
	} catch (err) {
		return asFail(err);
	}
});
var afiliasiTarik_createServerFn_handler = createServerRpc({
	id: "55d4cb405781ecd1ca3ab5cbc9d671e6e0c436fe57ada165f3bb36a15ff6c55f",
	name: "afiliasiTarik",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => afiliasiTarik.__executeServer(opts));
var afiliasiTarik = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(afiliasiTarik_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { startAfiliasi } = await import("./ads.server-DeTNm5PO.mjs");
		const { getRequest } = await import("./ssr.mjs").then((n) => n.s).then((n) => n.t);
		return {
			ok: true,
			...await startAfiliasi({
				id: context.userId,
				role: context.role,
				email: "",
				name: ""
			}, "ecomobi", data.koneksi, data.dari, data.sampai, getRequest())
		};
	} catch (err) {
		return asFail(err);
	}
});
var iklanUlang_createServerFn_handler = createServerRpc({
	id: "5bccfee38de8007e3549bd93f387a6ec07c3d452901b418427f28dbd1158251c",
	name: "iklanUlang",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => iklanUlang.__executeServer(opts));
var iklanUlang = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(iklanUlang_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { ulangIklan } = await import("./ads.server-DeTNm5PO.mjs");
		const { getRequest } = await import("./ssr.mjs").then((n) => n.s).then((n) => n.t);
		return {
			ok: true,
			...await ulangIklan({
				id: context.userId,
				role: context.role,
				email: "",
				name: ""
			}, data.nama, data.dari, data.sampai, getRequest())
		};
	} catch (err) {
		return asFail(err);
	}
});
var iklanKampanye_createServerFn_handler = createServerRpc({
	id: "2b107cfec25d016cb70924861b397e15ab2170b31e5d4009935cb776d713bb01",
	name: "iklanKampanye",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => iklanKampanye.__executeServer(opts));
var iklanKampanye = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(iklanKampanye_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { lengkapiKampanye } = await import("./ads.server-DeTNm5PO.mjs");
		return {
			ok: true,
			...await lengkapiKampanye({
				id: context.userId,
				role: context.role,
				email: "",
				name: ""
			}, data.nama, data.dari, data.sampai)
		};
	} catch (err) {
		return asFail(err);
	}
});
var iklanTarik_createServerFn_handler = createServerRpc({
	id: "66d2b59cd7a64b89ea45bbdbab9589a6e219424e660ad100edb226f2ba138092",
	name: "iklanTarik",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => iklanTarik.__executeServer(opts));
var iklanTarik = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(iklanTarik_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { startTarik } = await import("./ads.server-DeTNm5PO.mjs");
		const { getRequest } = await import("./ssr.mjs").then((n) => n.s).then((n) => n.t);
		return {
			ok: true,
			...await startTarik({
				id: context.userId,
				role: context.role,
				email: "",
				name: ""
			}, data.sumber || "semua", void 0, data.dari, data.sampai, getRequest())
		};
	} catch (err) {
		return asFail(err);
	}
});
var iklanBatal_createServerFn_handler = createServerRpc({
	id: "0493a2d4269cd479ca87e6196007a7dedb66a19a682e0dcaee71103a40a833bf",
	name: "iklanBatal",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => iklanBatal.__executeServer(opts));
var iklanBatal = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((jobId) => jobId).handler(iklanBatal_createServerFn_handler, async ({ context, data }) => {
	try {
		const { batalTarikIklan } = await import("./ads.server-DeTNm5PO.mjs");
		return {
			ok: true,
			...await batalTarikIklan({
				id: context.userId,
				role: context.role,
				email: "",
				name: ""
			}, data)
		};
	} catch (err) {
		return asFail(err);
	}
});
var iklanTarikStatus_createServerFn_handler = createServerRpc({
	id: "376d48f8579f8f553f4ee0ce2431ac0cd11b063b75f52e43102c3aac29d230cc",
	name: "iklanTarikStatus",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => iklanTarikStatus.__executeServer(opts));
var iklanTarikStatus = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((jobId) => jobId).handler(iklanTarikStatus_createServerFn_handler, async ({ context, data }) => {
	try {
		const { statusTarik } = await import("./ads.server-DeTNm5PO.mjs");
		return {
			ok: true,
			...await statusTarik({
				id: context.userId,
				role: context.role,
				email: "",
				name: ""
			}, data)
		};
	} catch (err) {
		return asFail(err);
	}
});
var afiliasiRingkas_createServerFn_handler = createServerRpc({
	id: "ff7d47a80134e6cefa99d5d021b3a6751444d4d462ce107f741448fceddb5219",
	name: "afiliasiRingkas",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => afiliasiRingkas.__executeServer(opts));
var afiliasiRingkas = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((input) => input).handler(afiliasiRingkas_createServerFn_handler, async ({ context, data }) => {
	try {
		const { ringkasEcomobi } = await import("./ads.server-DeTNm5PO.mjs");
		return {
			ok: true,
			...await ringkasEcomobi({
				id: context.userId,
				role: context.role,
				email: "",
				name: ""
			}, data.dari, data.sampai)
		};
	} catch (err) {
		return asFail(err);
	}
});
var iklanSaldo_createServerFn_handler = createServerRpc({
	id: "3d2dbfff47ce981965fc11e70909f72762fc79ac3adda70d4122a5333369aa5f",
	name: "iklanSaldo",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => iklanSaldo.__executeServer(opts));
var iklanSaldo = createServerFn({ method: "GET" }).middleware([adminMiddleware]).handler(iklanSaldo_createServerFn_handler, async ({ context }) => {
	try {
		const { saldoIklan } = await import("./ads.server-DeTNm5PO.mjs");
		return {
			ok: true,
			...await saldoIklan({
				id: context.userId,
				role: context.role,
				email: "",
				name: ""
			})
		};
	} catch (err) {
		return asFail(err);
	}
});
var iklanSinkron_createServerFn_handler = createServerRpc({
	id: "cd774d7066ae928180909565c3a443e3286c9a882e59a3f4e5ddf92eece476a0",
	name: "iklanSinkron",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => iklanSinkron.__executeServer(opts));
var iklanSinkron = createServerFn({ method: "POST" }).middleware([adminMiddleware]).handler(iklanSinkron_createServerFn_handler, async ({ context }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { sinkronSemuaSaldo } = await import("./ads.server-DeTNm5PO.mjs");
		return {
			ok: true,
			...await sinkronSemuaSaldo({
				id: context.userId,
				role: context.role,
				email: "",
				name: ""
			})
		};
	} catch (err) {
		return asFail(err);
	}
});
var modalSinkronBaca_createServerFn_handler = createServerRpc({
	id: "d54dc90fe925f73dff3b2b626e287dd47919808880d66efe43bffbb2e4add93b",
	name: "modalSinkronBaca",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => modalSinkronBaca.__executeServer(opts));
var modalSinkronBaca = createServerFn({ method: "GET" }).middleware([adminMiddleware]).handler(modalSinkronBaca_createServerFn_handler, async ({ context }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { bacaMenitSinkron } = await import("./ads.server-DeTNm5PO.mjs");
		return {
			ok: true,
			menit: await bacaMenitSinkron()
		};
	} catch (err) {
		return asFail(err);
	}
});
var modalSinkronSimpan_createServerFn_handler = createServerRpc({
	id: "2a5484a5bce56c1c158ccf5d94e8059b214e146a6864b937091f9a626160f070",
	name: "modalSinkronSimpan",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => modalSinkronSimpan.__executeServer(opts));
var modalSinkronSimpan = createServerFn({ method: "POST" }).middleware([adminMiddleware]).validator((input) => input).handler(modalSinkronSimpan_createServerFn_handler, async ({ context, data }) => {
	try {
		if (context.role !== "owner" && context.role !== "admin") throw new AppError(403, "FORBIDDEN", "Kamu tidak punya akses");
		const { simpanMenitSinkron } = await import("./ads.server-DeTNm5PO.mjs");
		return {
			ok: true,
			menit: await simpanMenitSinkron(Number(data.menit))
		};
	} catch (err) {
		return asFail(err);
	}
});
var iklanRingkas_createServerFn_handler = createServerRpc({
	id: "3d6dc424d570478c00e106fb3e023c3d2c384beaeda42372eff2b66cb4a74cee",
	name: "iklanRingkas",
	filename: "src/lib/affiliate/fns.ts"
}, (opts) => iklanRingkas.__executeServer(opts));
var iklanRingkas = createServerFn({ method: "GET" }).middleware([adminMiddleware]).validator((input) => input).handler(iklanRingkas_createServerFn_handler, async ({ context, data }) => {
	try {
		const { ringkasanIklan } = await import("./ads.server-DeTNm5PO.mjs");
		return {
			ok: true,
			...await ringkasanIklan({
				id: context.userId,
				role: context.role,
				email: "",
				name: ""
			}, data.dari, data.sampai, data.grupBy || "hari", data.sumber, data.koneksi)
		};
	} catch (err) {
		return asFail(err);
	}
});
//#endregion
export { afiliasiRingkas_createServerFn_handler, afiliasiTarik_createServerFn_handler, akunCek_createServerFn_handler, akunCreate_createServerFn_handler, akunDelete_createServerFn_handler, akunList_createServerFn_handler, akunUpdate_createServerFn_handler, barisLihat_createServerFn_handler, bersihkanRetensi_createServerFn_handler, buatAdmin_createServerFn_handler, cekIsiBerkas_createServerFn_handler, cekJumlahBerkas_createServerFn_handler, dataKonversi_createServerFn_handler, dataRingkas_createServerFn_handler, hapusDataTanggal_createServerFn_handler, homeGate_createServerFn_handler, iklanBatal_createServerFn_handler, iklanKampanye_createServerFn_handler, iklanRingkas_createServerFn_handler, iklanSaldo_createServerFn_handler, iklanSinkron_createServerFn_handler, iklanTarikStatus_createServerFn_handler, iklanTarik_createServerFn_handler, iklanUlang_createServerFn_handler, jadwalTarikBaca_createServerFn_handler, jadwalTarikSimpan_createServerFn_handler, kunciMcpBaca_createServerFn_handler, kunciMcpBaru_createServerFn_handler, modalSinkronBaca_createServerFn_handler, modalSinkronSimpan_createServerFn_handler, tampilkanShopee_createServerFn_handler, tarikBatal_createServerFn_handler, tarikMulai_createServerFn_handler, tarikSemuaStatus_createServerFn_handler, tarikSemua_createServerFn_handler, tarikStatus_createServerFn_handler };
