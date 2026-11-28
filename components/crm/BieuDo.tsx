// Bieu do cot don gian (SVG), 2 chuoi, ve phia server
export default function BieuDo({ ds, ten1, ten2 }: { ds: { nhan: string; a: number; b: number }[]; ten1: string; ten2: string }) {
  if (!ds.length) return null;
  const max = Math.max(1, ...ds.map((d) => Math.max(d.a, d.b))); const W = Math.max(720, ds.length * 46), H = 180, cw = W / ds.length;
  const ty = (v: number) => (v >= 1e9 ? (v / 1e9).toFixed(1) + " tỷ" : (v / 1e6).toFixed(0) + " tr");
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="mb-2 flex gap-4 text-xs text-slate-600"><span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-sm bg-sky-600" />{ten1}</span>
        <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-sm bg-emerald-400" />{ten2}</span><span className="ml-auto">cao nhất {ty(max)}</span></div>
      <div className="overflow-x-auto"><svg viewBox={`0 0 ${W} ${H + 22}`} className="h-56 w-full" style={{ minWidth: ds.length * 34 }} role="img" aria-label="Biểu đồ theo tháng">
        {ds.map((d, i) => { const h1 = (H * Math.max(0, d.a)) / max, h2 = (H * Math.max(0, d.b)) / max, x = i * cw;
          return <g key={d.nhan}><rect x={x + cw * 0.12} y={H - h1} width={cw * 0.36} height={h1} rx={2} className="fill-sky-600"><title>{`${d.nhan} ${ten1}: ${ty(d.a)}`}</title></rect>
            <rect x={x + cw * 0.5} y={H - h2} width={cw * 0.36} height={h2} rx={2} className="fill-emerald-400"><title>{`${d.nhan} ${ten2}: ${ty(d.b)}`}</title></rect>
            <text x={x + cw / 2} y={H + 15} textAnchor="middle" className="fill-slate-500 text-[10px]">{/^\d{4}-\d{2}$/.test(d.nhan) ? d.nhan.slice(2) : d.nhan}</text></g>; })}
      </svg></div>
    </div>
  );
}
