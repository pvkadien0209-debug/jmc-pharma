"use client";
import { useEffect, useRef, useState } from "react";
// Dang nhap: (a) mat khau, giu 3 ngay; (b) ma hash duyet qua mail, giu 1 ngay.
const KHOA = "jmc_ma_dang_nhap"; // localStorage: { ma, maMay, hetHan, ten }
const KHOA_MAY = "jmc_ma_may"; // ma may co dinh cho trinh duyet nay (chi nhan dien, khong tu dang nhap)
const HOI_LAI_MS = 5000; const DUNG_SAU_MS = 15 * 60_000; // hoi 5 giay/lan, toi da 15 phut moi lan mo pop-up
type Luu = { ma: string; maMay: string; hetHan: number; ten: string };
const docLuu = (): Luu | null => { try { const x = JSON.parse(localStorage.getItem(KHOA) || "null"); return x && x.ma && x.maMay && x.hetHan > Date.now() ? x : null; } catch { return null; } };
const ghiLuu = (x: Luu | null) => { try { x ? localStorage.setItem(KHOA, JSON.stringify(x)) : localStorage.removeItem(KHOA); } catch {} };
const maNgauNhien = () => { const a = new Uint8Array(32); crypto.getRandomValues(a); return btoa(String.fromCharCode(...Array.from(a))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const datLink = (ma: string | null) => { const u = new URL(window.location.href); ma ? u.searchParams.set("ma", ma) : u.searchParams.delete("ma"); window.history.replaceState(null, "", u.toString()); };
const BAO: Record<string, string> = { cho: "Đang chờ phê duyệt.", tu_choi: "Yêu cầu đã bị từ chối.", het_han: "Yêu cầu đã hết hạn. Vui lòng gửi lại.",
  sai_may: "Link không hợp lệ trên máy này.", loi: "Lỗi máy chủ, thử lại sau." };

export default function LoginPage() {
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const [popup, setPopup] = useState(false); const [tt, setTt] = useState("cho"); const [lan, setLan] = useState(0); const [ten, setTen] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const dung = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };
  useEffect(() => { // mo link ?ma= ma may khong co ma local khop: bao, khong dang nhap
    const m = new URL(window.location.href).searchParams.get("ma"); const l = docLuu();
    if (m && l && l.ma === m) { batDauCho(l); } else if (m) setMsg(BAO.sai_may);
    return dung; // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function kiem(l: Luu): Promise<string> {
    const m = new URL(window.location.href).searchParams.get("ma");
    if (m !== l.ma) return "sai_may"; // ma tren link phai = ma local
    const r = await fetch("/api/crm/yeu-cau/kiem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ma: l.ma, maMay: l.maMay }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {}; return j.kq || "loi";
  }
  function xuLy(kq: string) {
    setTt(kq); setLan((n) => n + 1);
    if (kq === "ok") { dung(); window.location.href = "/crm"; return; }
    if (kq !== "cho") { dung(); if (kq !== "loi") { ghiLuu(null); datLink(null); } }
  }
  function batDauCho(l: Luu) {
    dung(); datLink(l.ma); setTen(l.ten || ""); setPopup(true); setTt("cho"); setLan(0);
    const bd = Date.now(); kiem(l).then(xuLy);
    timer.current = setInterval(() => { if (Date.now() - bd > DUNG_SAU_MS) { dung(); setTt("tam_dung"); return; } kiem(l).then(xuLy); }, HOI_LAI_MS);
  }
  function dongPopup() { dung(); setPopup(false); } // tat pop-up: thoi hoi, may nhe

  function layMaMay() { // mot ma may cho moi trinh duyet, luu luon o local
    try { const c = localStorage.getItem(KHOA_MAY); if (c && /^[A-Za-z0-9_-]{40,100}$/.test(c)) return c; } catch {}
    const m = maNgauNhien(); try { localStorage.setItem(KHOA_MAY, m); } catch {} return m;
  }
  async function yeuCau() {
    setMsg("");
    const maMay = layMaMay();
    const l = docLuu(); // con ma con han tren may: dung lai, khong gui mail moi
    if (l && l.maMay === maMay) { datLink(l.ma); const kq = await kiem(l); if (kq === "ok" || kq === "cho") { if (kq === "ok") return xuLy(kq); return batDauCho(l); } ghiLuu(null); datLink(null); }
    setBusy(true);
    const r = await fetch("/api/crm/yeu-cau", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ maMay }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {}; setBusy(false);
    if (!j.ok) { setMsg(j.msg || "Không gửi được yêu cầu"); return; }
    if (j.vao) { ghiLuu(null); window.location.href = "/crm"; return; } // may con han: vao luon
    const moi = { ma: j.ma, maMay, hetHan: j.hetHan, ten: String(j.ten || "") }; ghiLuu(moi); batDauCho(moi);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg("");
    const f = new FormData(e.currentTarget);
    const r = await fetch("/api/crm/login", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: f.get("username"), password: f.get("password") }) });
    const j = await r.json().catch(() => ({}));
    if (j.ok) window.location.href = "/crm"; else { setMsg(j.msg || "Khong dang nhap duoc"); setBusy(false); }
  }
  const tenRef = useRef<HTMLInputElement>(null);
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
        <h1 className="font-display text-2xl font-extrabold text-sky-700">JMC CRM</h1><p className="-mt-3 text-sm text-slate-500">Chỉ dành cho người được cấp tài khoản.</p>
        <input ref={tenRef} name="username" autoComplete="username" placeholder="Tên đăng nhập" required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base" />
        <input name="password" type="password" autoComplete="current-password" placeholder="Mật khẩu" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base" />
        {msg && <p className="text-sm text-red-600">{msg}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-sky-600 py-2.5 font-medium text-white disabled:opacity-50">Đăng nhập bằng mật khẩu</button>
        <div className="flex items-center gap-2 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" />hoặc<span className="h-px flex-1 bg-slate-200" /></div>
        <button type="button" disabled={busy} onClick={() => yeuCau()} className="w-full rounded-lg border border-sky-600 py-2.5 font-medium text-sky-700 disabled:opacity-50">Yêu cầu đăng nhập qua mail</button>
      </form>
      {popup && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="font-display text-lg font-bold text-slate-800">Chờ phê duyệt</h2>
            <p className="text-sm text-slate-600">{tt === "tam_dung" ? "Đang chờ phê duyệt." : BAO[tt] || ""}</p>
            {tt === "cho" && <p className="flex justify-center"><span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" /></p>}
            <div className="flex gap-2">
              {(tt === "tam_dung" || tt === "loi") && <button type="button" onClick={() => { const l = docLuu(); if (l) batDauCho(l); }} className="flex-1 rounded-lg bg-sky-600 py-2 text-sm font-medium text-white">Kiểm tra lại</button>}
              <button type="button" onClick={dongPopup} className="flex-1 rounded-lg border border-slate-300 py-2 text-sm">Đóng</button>
            </div>
          </div>
        </div>)}
    </main>
  );
}
