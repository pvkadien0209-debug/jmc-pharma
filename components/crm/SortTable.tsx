"use client";
import { useMemo, useState } from "react";
import { ArrowDownUp, ArrowDown, ArrowUp } from "lucide-react";

export type Col = {
  k: string; t: string; so?: boolean; popup?: boolean; // popup: link mo cua so chi tiet
  sx?: string; // sx: truong dung de sap xep (neu khac k)
  href?: string; giai?: string; an?: "md" | "lg"; // an: an tren man hinh nho
  chon?: { ten: string; opts: { v: string; l: string }[]; an: Record<string, string> }; // o chon + nut Luu (goi action)
};
type Row = Record<string, unknown>;
const vi = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

export default function SortTable({ cols, rows, action, rong = "Không có dữ liệu.", tong }: {
  cols: Col[]; rows: Row[]; action?: (f: FormData) => Promise<void>; rong?: string; tong?: Record<string, number>;
}) {
  const [s, setS] = useState<{ k: string; tang: boolean } | null>(null);
  const ds = useMemo(() => {
    if (!s) return rows;
    const c = cols.find((x) => x.k === s.k);
    return [...rows].sort((a, b) => {
      const kk = c?.sx || s.k; const x = a[kk], y = b[kk];
      const r = c?.so ? Number(x || 0) - Number(y || 0) : String(x ?? "").localeCompare(String(y ?? ""), "vi", { numeric: true, sensitivity: "base" });
      return s.tang ? r : -r;
    });
  }, [rows, s, cols]);
  const bam = (k: string) => setS((o) => (o?.k === k ? { k, tang: !o.tang } : { k, tang: true }));
  const an = (c: Col) => (c.an === "md" ? "hidden md:table-cell" : c.an === "lg" ? "hidden lg:table-cell" : "");
  if (!rows.length) return <p className="rounded-lg bg-white p-4 text-sm text-slate-500">{rong}</p>;
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>{cols.map((c, i) => (
            <th key={c.k} title={c.giai} className={`whitespace-nowrap px-3 py-2 ${c.so ? "text-right" : "text-left"} ${i === 0 ? "sticky left-0 z-10 bg-slate-50" : ""} ${an(c)}`}>
              {c.chon ? c.t : <button onClick={() => bam(c.k)} className="inline-flex items-center gap-1 hover:text-slate-900">
                {c.t}{s?.k === c.k ? (s.tang ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : <ArrowDownUp size={12} className="opacity-40" />}
              </button>}
            </th>))}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {ds.map((r, i) => (
            <tr key={String(r._k ?? r.id ?? r.kh ?? r.ma ?? i)} className={`${String(r._cls || "").includes("bg-") ? "" : "bg-white"} hover:bg-sky-50 ${String(r._cls || "")}`}>
              {cols.map((c, j) => {
                const v = r[c.k]; const txt = c.so ? (v === null || v === undefined || v === "" ? "" : vi.format(Number(v))) : String(v ?? "");
                const href = c.href ? String(r[c.href] || "") : "";
                return (
                  <td key={c.k} className={`px-3 py-2 ${c.so ? "whitespace-nowrap text-right tabular-nums" : ""} ${j === 0 ? "sticky left-0 min-w-[6rem] bg-inherit font-medium" : ""} ${an(c)}`}>
                    {c.chon && action ? (
                      <form action={action} className="flex gap-1">
                        {Object.entries(c.chon.an).map(([n, key]) => <input key={n} type="hidden" name={n} value={String(r[key] ?? "")} />)}
                        <select name={c.chon.ten} defaultValue={String(v ?? "")} className="max-w-[10rem] rounded border border-slate-300 px-1 py-0.5 text-sm">
                          {c.chon.opts.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
                        </select>
                        <button className="rounded bg-sky-600 px-2 text-xs text-white">Lưu</button>
                      </form>
                    ) : href ? (c.popup || href.startsWith("/crm/xem/") ? <a href={href} data-popup="1" target="_self" className="text-sky-700 underline decoration-dotted underline-offset-2 hover:decoration-solid">{txt}</a> : <a href={href} {...((href.startsWith("http") || href.startsWith("/api/crm/tep")) ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="text-sky-700 hover:underline">{txt}</a>) : txt}
                    {j === 0 && r._phu ? <div className="text-xs font-normal text-slate-500">{String(r._phu)}</div> : null}
                  </td>);
              })}
            </tr>))}
        </tbody>
        {tong && <tfoot className="bg-slate-50 font-semibold"><tr>{cols.map((c, j) => (
          <td key={c.k} className={`px-3 py-2 ${c.so ? "text-right tabular-nums" : ""} ${j === 0 ? "sticky left-0 bg-slate-50" : ""} ${an(c)}`}>{j === 0 ? "Tổng" : c.k in tong ? vi.format(tong[c.k]) : ""}</td>))}</tr></tfoot>}
      </table>
    </div>
  );
}
