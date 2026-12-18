import { CenterPage } from "@/components/center-page";

export function App() {
  return (
    <div className="min-h-screen">
      <div className="demo-banner px-4 py-2 text-center text-[12px] font-semibold min-[480px]:text-[13px]">
        Mode contoh — angka dan data di halaman ini hanya contoh, bukan data asli.
      </div>
      <CenterPage initial={{ phase: "app", role: "owner", who: "Contoh" }} />
    </div>
  );
}
