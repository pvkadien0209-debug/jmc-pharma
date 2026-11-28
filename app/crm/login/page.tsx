"use client";
import { useState } from "react";
export default function LoginPage() {
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg("");
    const f = new FormData(e.currentTarget);
    const r = await fetch("/api/crm/login", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: f.get("username"), password: f.get("password") }) });
    const j = await r.json().catch(() => ({}));
    if (j.ok) window.location.href = "/crm"; else { setMsg(j.msg || "Khong dang nhap duoc"); setBusy(false); }
  }
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
        <h1 className="font-display text-2xl font-extrabold text-sky-700">JMC CRM</h1><p className="-mt-3 text-sm text-slate-500">Chỉ dành cho người được cấp tài khoản.</p>
        <input name="username" autoComplete="username" placeholder="Tên đăng nhập" required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base" />
        <input name="password" type="password" autoComplete="current-password" placeholder="Mật khẩu" required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base" />
        {msg && <p className="text-sm text-red-600">{msg}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-sky-600 py-2.5 font-medium text-white disabled:opacity-50">Đăng nhập</button>
      </form>
    </main>
  );
}
