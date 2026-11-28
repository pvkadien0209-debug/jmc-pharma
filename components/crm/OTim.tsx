"use client";
import { useRef, useState } from "react";
import { Search } from "lucide-react";
type Nhom = { ten: string; ds: string[] };
// O tim: bam vao la hien goi y (khach hang, nha cung cap, nhan vien, hop dong); go chu thi loc goi y
export default function OTim({ q, goiY }: { q: string; goiY: Nhom[] }) {
  const [v, setV] = useState(q); const [mo, setMo] = useState(false); const o = useRef<HTMLInputElement>(null);
  const kd = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "d").toLowerCase();
  const w = kd(v).split(/\s+/).filter(Boolean);
  const loc = goiY.map((n) => ({ ten: n.ten, ds: n.ds.filter((x) => w.every((t) => kd(x).includes(t))).slice(0, v ? 8 : 6) })).filter((n) => n.ds.length);
  const chon = (x: string) => { setV(x); setMo(false); setTimeout(() => o.current?.form?.requestSubmit(), 0); };
  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1"><Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input ref={o} name="q" value={v} onChange={(e) => { setV(e.target.value); setMo(true); }} onFocus={() => setMo(true)} onBlur={() => setTimeout(() => setMo(false), 150)} autoComplete="off"
            placeholder="Tên khách hàng, nhân viên, đối tác, MST, số HĐ…" className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-base shadow-sm focus:border-sky-500 focus:outline-none" /></div>
        <button className="rounded-lg bg-sky-600 px-4 text-white">Tìm</button>
      </div>
      {mo && loc.length > 0 && (
        <div data-goi-y className="absolute inset-x-0 top-full z-20 mt-1 max-h-96 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
          {!v && <p className="px-2 pb-1 text-xs text-slate-500">Có thể tìm theo: tên khách hàng, nhà cung cấp, nhân viên, số hợp đồng, số hóa đơn, mã số thuế, nội dung trong sổ. Gợi ý:</p>}
          {loc.map((n) => <div key={n.ten} className="mb-1"><div className="px-2 text-xs font-semibold uppercase text-slate-400">{n.ten}</div>
            <div className="flex flex-wrap gap-1 p-1">{n.ds.map((x) => <button type="button" key={x} onMouseDown={(e) => e.preventDefault()} onClick={() => chon(x)} className="max-w-full truncate rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-sm hover:border-sky-400 hover:bg-sky-50">{x}</button>)}</div></div>)}
        </div>)}
    </div>
  );
}
