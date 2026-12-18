"use client";
import { useState, useEffect } from "react";
import { authClient } from "@/lib/auth-client";

export default function Home() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<any>({});
  const [form, setForm] = useState({ label: "", token: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    authClient.getSession().then((s) => {
      setSession(s.data);
      if (s.data?.user) loadAccounts();
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  async function loadAccounts() {
    const res = await fetch("/api/akun");
    if (res.status === 503) {
      setError("Layanan belum siap");
      return;
    }
    if (res.status === 401) {
      setSession(null);
      return;
    }
    if (res.status === 403) {
      setError("Kamu tidak punya akses");
      return;
    }
    const data = await res.json();
    if (data.error) {
      setError(data.error.message);
    } else {
      setAccounts(data.items || []);
      setError("");
    }
  }

  async function handleLogin(e: any) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const fd = new FormData(e.target);
    const email = fd.get("email") as string;
    const password = fd.get("password") as string;
    const { error: err } = await authClient.signIn.email({ email, password });
    if (err) {
      setError(err.message || "Login gagal");
    } else {
      const s = await authClient.getSession();
      setSession(s.data);
      if (s.data?.user) loadAccounts();
    }
    setBusy(false);
  }

  async function addAccount(e: any) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setFields({});
    const res = await fetch("/api/akun", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: form.label, token: form.token }),
    });
    const data = await res.json();
    if (res.ok) {
      setForm({ label: "", token: "" });
      loadAccounts();
    } else {
      setError(data.error?.message || "Gagal");
      if (data.error?.fields) setFields(data.error.fields);
    }
    setBusy(false);
  }

  async function cekToken(id: string) {
    if (busy) return;
    setBusy(true);
    const res = await fetch(`/api/akun/${id}/cek-token`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) setError(data.error?.message || "Gagal cek");
    else loadAccounts();
    setBusy(false);
  }

  async function hapus(id: string) {
    if (!confirm("Hapus akun ini?")) return;
    if (busy) return;
    setBusy(true);
    const res = await fetch(`/api/akun/${id}`, { method: "DELETE" });
    if (res.ok) loadAccounts();
    else {
      const data = await res.json();
      setError(data.error?.message || "Gagal hapus");
    }
    setBusy(false);
  }

  function badge(status: string) {
    const map: any = {
      valid: "bg-green-500 text-white",
      kedaluwarsa: "bg-red-500 text-white",
      belum_dicek: "bg-gray-400 text-white",
      error: "bg-orange-500 text-white",
      dihapus: "bg-gray-700 text-white",
    };
    const label = status === "kedaluwarsa" ? "perlu token baru" : status;
    return <span className={`px-2 py-1 rounded text-xs font-medium ${map[status] || "bg-gray-300"}`}>{label}</span>;
  }

  if (loading) return <div className="p-4 text-base">Memuat...</div>;

  if (!session?.user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <form onSubmit={handleLogin} className="w-full max-w-sm bg-white p-6 rounded shadow">
          <h1 className="text-xl font-bold mb-4">Login Admin</h1>
          {error && <p className="text-red-600 mb-2 text-sm">{error}</p>}
          <input name="email" type="email" placeholder="Email" required className="w-full mb-3 p-3 border rounded min-h-[44px] text-base" />
          <input name="password" type="password" placeholder="Password" required className="w-full mb-3 p-3 border rounded min-h-[44px] text-base" />
          <button disabled={busy} className="w-full bg-blue-600 text-white p-3 rounded min-h-[44px] text-base disabled:opacity-50">{busy ? "..." : "Masuk"}</button>
        </form>
      </div>
    );
  }

  if (error === "Layanan belum siap") {
    return <div className="p-4 text-center text-lg">Layanan belum siap</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 max-w-2xl mx-auto overflow-x-hidden">
      <h1 className="text-2xl font-bold mb-4">API Center Sidiq</h1>
      <p className="mb-4 text-sm text-gray-600">Halo, {session.user.name || session.user.email}</p>
      {error && <p className="text-red-600 mb-2 text-sm">{error}</p>}
      <div className="mb-6 bg-white p-4 rounded shadow">
        <h2 className="font-semibold mb-2">Tambah Akun</h2>
        <form onSubmit={addAccount}>
          <input value={form.label} onChange={e => setForm({...form, label: e.target.value})} placeholder="Label akun" required className="w-full mb-1 p-3 border rounded min-h-[44px] text-base" />
          {fields.label && <p className="text-red-500 text-xs mb-2">{fields.label}</p>}
          <input value={form.token} onChange={e => setForm({...form, token: e.target.value})} type="password" placeholder="Token Shopee" required className="w-full mb-1 p-3 border rounded min-h-[44px] text-base" />
          {fields.token && <p className="text-red-500 text-xs mb-2">{fields.token}</p>}
          <button disabled={busy} className="bg-green-600 text-white px-4 py-2 rounded min-h-[44px] disabled:opacity-50">{busy ? "Menyimpan..." : "Tambah"}</button>
        </form>
      </div>
      <div className="space-y-3">
        {accounts.map(a => (
          <div key={a.id} className="bg-white p-4 rounded shadow flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex-1">
              <div className="font-medium flex items-center gap-2">{a.label} {badge(a.tokenStatus)}</div>
              <div className="text-sm text-gray-500">Token ••••{a.tokenHint}</div>
              <div className="text-xs text-gray-400">
                Cek: {a.tokenCheckedAt ? new Date(a.tokenCheckedAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "-"} | 
                Pull: {a.lastPullAt ? new Date(a.lastPullAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "-"}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => cekToken(a.id)} disabled={busy} className="bg-blue-500 text-white px-3 py-2 rounded min-h-[44px] text-sm disabled:opacity-50">Cek token</button>
              <button onClick={() => hapus(a.id)} disabled={busy} className="bg-red-500 text-white px-3 py-2 rounded min-h-[44px] text-sm disabled:opacity-50">Hapus</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
