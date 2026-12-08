import { HelpCircle } from "lucide-react";
export function TieuDe({ ten, mo, children }: { ten: string; mo?: string; children?: React.ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h1 className="font-display text-2xl font-extrabold text-slate-800">{ten}</h1>
    {mo && <p className="mt-1 max-w-3xl text-sm text-slate-500">{mo}</p>}</div>{children}</div>;
}
export function The({ nhan, giaTri, phu, mau = "slate", href, goi, popup }: { nhan: string; giaTri: string; phu?: string; mau?: "slate" | "sky" | "red" | "amber" | "green"; href?: string; goi?: string; popup?: boolean }) {
  const M = { slate: "border-slate-200", sky: "border-sky-300", red: "border-red-300 bg-red-50", amber: "border-amber-300 bg-amber-50", green: "border-emerald-300 bg-emerald-50" }[mau];
  const n = <div className={`h-full rounded-xl border bg-white p-4 ${M}`}><div className="text-xs font-medium uppercase tracking-wide text-slate-500">{nhan}</div>
    <div className="mt-1 text-xl font-bold tabular-nums text-slate-800 sm:text-2xl">{giaTri}</div>{phu && <div className="mt-1 text-xs text-slate-500">{phu}</div>}
    {href && <div className="mt-2 text-xs font-medium text-sky-700">{goi || "Bấm để xem chi tiết →"}</div>}</div>;
  return href ? <a href={href} {...(popup ? { "data-popup": "1", target: "_self" } : {})} className="block transition hover:-translate-y-0.5 hover:shadow-md">{n}</a> : n;
}
export function GiaiThich({ children, nhan = "Cách đọc trang này" }: { children: React.ReactNode; nhan?: string }) {
  return <details className="mb-4 rounded-lg border border-sky-100 bg-sky-50 p-3 text-sm text-slate-700">
    <summary className="flex cursor-pointer items-center gap-1 font-medium text-sky-800"><HelpCircle size={16} />{nhan}</summary><div className="mt-2 space-y-1">{children}</div></details>;
}
// Khoang ngay (Tu - Den) theo NGAY; nut chon nhanh tinh san ngay dau, ngay cuoi
const cuoiThang = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
const dauThang = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}-01`;
// chuan hoa: YYYY, YYYY-MM hoac YYYY-MM-DD -> ngay (dau = ngay dau ky, cuoi = ngay cuoi ky)
function chuan(s: string | undefined, cuoi: boolean): string {
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (/^\d{4}-\d{2}$/.test(s)) { const [y, m] = s.split("-").map(Number); return cuoi ? cuoiThang(y, m) : dauThang(y, m); }
  if (/^\d{4}$/.test(s)) return cuoi ? `${s}-12-31` : `${s}-01-01`;
  return "";
}
export function KhoangNgay({ tu, den, them }: { tu: string; den: string; them?: React.ReactNode }) {
  const nay = new Date(); const y = nay.getFullYear(), m = nay.getMonth() + 1, q = Math.ceil(m / 3);
  const yt = Number((tu || "").slice(0, 4)); const yc = yt >= 2000 && yt <= 2098 ? yt : y; // nam cua hang thang = nam cua "Tu ngay"
  const P: [string, string, string][] = [["Tháng này", dauThang(y, m), cuoiThang(y, m)], ["Quý này", dauThang(y, q * 3 - 2), cuoiThang(y, q * 3)],
    ["Năm nay", `${y}-01-01`, `${y}-12-31`], ["Năm trước", `${y - 1}-01-01`, `${y - 1}-12-31`], ["Tất cả", "2000-01-01", "2099-12-31"]];
  return (
    <form className="mb-4 flex flex-wrap items-end gap-2 rounded-lg bg-white p-3 text-sm shadow-sm">
      <label className="flex flex-col text-xs text-slate-500">Từ ngày<input type="date" name="tu" defaultValue={tu} className="rounded border border-slate-300 px-2 py-1 text-sm text-slate-800" /></label>
      <label className="flex flex-col text-xs text-slate-500">Đến ngày<input type="date" name="den" defaultValue={den} className="rounded border border-slate-300 px-2 py-1 text-sm text-slate-800" /></label>
      {them}
      <button className="rounded bg-sky-600 px-3 py-1.5 text-white">Xem</button>
      <div className="flex w-full flex-wrap gap-1 sm:w-auto">{P.map(([l, a, b]) => <button key={l} name="nhanh" value={`${a}|${b}`} className="rounded-full border border-slate-300 px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100">{l}</button>)}</div>
      <div className="flex w-full flex-wrap items-center gap-1">
        <span className="mr-1 text-xs text-slate-500">Năm {yc}:</span>
        <button name="nhanh" value={`${yc - 1}-01-01|${yc - 1}-12-31`} title={`Năm ${yc - 1}`} className="rounded border border-slate-300 px-1.5 py-0.5 text-xs text-slate-500 hover:bg-slate-100">‹</button>
        {Array.from({ length: 12 }, (_, i) => i + 1).map((t) => { const a = dauThang(yc, t), b = cuoiThang(yc, t), on = tu === a && den === b;
          return <button key={t} name="nhanh" value={`${a}|${b}`} className={`min-w-[2.5rem] rounded border px-1.5 py-0.5 text-xs ${on ? "border-sky-600 bg-sky-600 text-white" : "border-slate-300 text-slate-700 hover:bg-slate-100"}`}>T{t}</button>; })}
        {[1, 2, 3, 4].map((k) => { const a = dauThang(yc, k * 3 - 2), b = cuoiThang(yc, k * 3), on = tu === a && den === b;
          return <button key={"q" + k} name="nhanh" value={`${a}|${b}`} className={`rounded border px-1.5 py-0.5 text-xs ${on ? "border-violet-600 bg-violet-600 text-white" : "border-violet-200 text-violet-700 hover:bg-violet-50"}`}>Q{k}</button>; })}
        <button name="nhanh" value={`${yc + 1}-01-01|${yc + 1}-12-31`} title={`Năm ${yc + 1}`} className="rounded border border-slate-300 px-1.5 py-0.5 text-xs text-slate-500 hover:bg-slate-100">›</button>
      </div>
    </form>
  );
}
// doc khoang tu searchParams, tra ve [tuNgay, denNgay] dang YYYY-MM-DD; "nhanh" uu tien; link cu ?thang= van dung
export function docKhoang(sp: Record<string, string | undefined>, macDinh: [string, string]): [string, string] {
  if (sp.nhanh) { const [a, b] = sp.nhanh.split("|"); const x = chuan(a, false), z = chuan(b, true); if (x && z) return x <= z ? [x, z] : [z, x]; }
  if (sp.thang && !sp.tu) { const x = chuan(sp.thang, false), z = chuan(sp.thang, true); if (x && z) return [x, z]; }
  const a = chuan(sp.tu, false) || chuan(macDinh[0], false), b = chuan(sp.den, true) || chuan(macDinh[1], true);
  return a <= b ? [a, b] : [b, a];
}
