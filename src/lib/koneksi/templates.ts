export const JENIS = ["shopee", "clickadu", "propellerads", "adsterra", "hilltopads", "galaksion", "kustom"] as const;
export type Jenis = (typeof JENIS)[number];

export const CLICKADU_ADV = "https://adv.clickadu.com/api";
export const CLICKADU_SSP = "https://ssp.clickadu.com/api";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export type TemplateDef = {
  jenis: Exclude<Jenis, "shopee" | "kustom">;
  label: string;
  aktif: boolean;
  catatan: string;
  baseUrl: string;
  host: string;
  caraKunci: "header" | "bearer" | "query" | "login";
  namaParam: string;
  pathDiizinkan: string[];
  pathCek: string | null;
  cekBasis?: "adv" | "ssp";
  loginPath?: string;
  tokenPath?: string;
  wajibJsonHeader?: boolean;
  batasPerJam: number;
  bolehTulis: false | "opsional";
  headerTambahan: Record<string, string>;
};

export const TEMPLATES: Record<string, TemplateDef> = {
  clickadu: {
    jenis: "clickadu",
    label: "Clickadu",
    aktif: true,
    catatan: "Basis adv untuk statistik, basis ssp untuk saldo.",
    baseUrl: CLICKADU_ADV,
    host: "adv.clickadu.com",
    caraKunci: "header",
    namaParam: "Authorization",
    pathDiizinkan: ["/v1.0/api/client/statistics/", "/v2/campaigns/", "/v2/client/balance/"],
    pathCek: "/v2/client/balance/",
    cekBasis: "ssp",
    batasPerJam: 200,
    bolehTulis: "opsional",
    headerTambahan: { "User-Agent": UA },
  },
  propellerads: {
    jenis: "propellerads",
    label: "PropellerAds",
    aktif: true,
    catatan: "Path dari konektor resmi. ubah_budget tidak aktif.",
    baseUrl: "https://ssp-api.propellerads.com/v5",
    host: "ssp-api.propellerads.com",
    caraKunci: "bearer",
    namaParam: "Authorization",
    pathDiizinkan: ["/adv/balance", "/adv/statistics", "/adv/campaigns"],
    pathCek: "/adv/balance",
    batasPerJam: 60,
    bolehTulis: "opsional",
    headerTambahan: {},
  },
  adsterra: {
    jenis: "adsterra",
    label: "Adsterra",
    aktif: true,
    catatan: "Hanya-baca. Saldo USD (asumsi).",
    baseUrl: "https://api3.adsterratools.com/advertiser",
    host: "api3.adsterratools.com",
    caraKunci: "header",
    namaParam: "X-API-Key",
    pathDiizinkan: ["/stats.json", "/balance.json", "/campaigns.json"],
    pathCek: "/balance.json",
    batasPerJam: 60,
    bolehTulis: "opsional",
    headerTambahan: {},
  },
  hilltopads: {
    jenis: "hilltopads",
    label: "HilltopAds",
    aktif: true,
    catatan: "Hanya-baca. Zona waktu statistik asumsi UTC.",
    baseUrl: "https://api.hilltopads.com",
    host: "api.hilltopads.com",
    caraKunci: "query",
    namaParam: "key",
    pathDiizinkan: ["/advertiser/listStats", "/advertiser/balance", "/advertiser/inventory"],
    pathCek: "/advertiser/balance",
    batasPerJam: 60,
    bolehTulis: "opsional",
    headerTambahan: {},
  },
  galaksion: {
    jenis: "galaksion",
    label: "Galaksion",
    aktif: true,
    catatan: "Login email. Statistik per tanggal WIB. Saldo USD dari /balance.",
    baseUrl: "https://ssp2-api.galaksion.com/api/v1/advertiser",
    host: "ssp2-api.galaksion.com",
    caraKunci: "login",
    namaParam: "X-Auth-Token",
    pathDiizinkan: ["/campaigns", "/statistics", "/balance"],
    pathCek: "/campaigns",
    loginPath: "/api/v1/auth",
    tokenPath: "token,authToken,data.token",
    wajibJsonHeader: true,
    batasPerJam: 60,
    bolehTulis: "opsional",
    headerTambahan: {},
  },
};

export function clickaduHost(basis: "adv" | "ssp"): { baseUrl: string; host: string; paths: string[] } {
  if (basis === "ssp") {
    return {
      baseUrl: CLICKADU_SSP,
      host: "ssp.clickadu.com",
      paths: ["/v2/campaigns/", "/v2/client/balance/"],
    };
  }
  return {
    baseUrl: CLICKADU_ADV,
    host: "adv.clickadu.com",
    paths: ["/v1.0/api/client/statistics/"],
  };
}
