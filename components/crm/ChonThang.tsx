// Chon ky gon cho nguoi quan ly: tieu de ky + ‹ ›, hang T1..T12 va Q1..Q4 cua nam, "Tuy chon ngay" thu gon (Dien 08/12/2026)
type K = { kieu: "thang" | "quy" | "tuy"; tu: string; den: string; nhan: string; nam: number; t?: string; q?: number; lui: string; toi: string };
const p2 = (n: number) => String(n).padStart(2, "0");
export default function ChonThang({ k, gan, co }: { k: K; gan: string; co: string[] }) {
  const y = k.nam; const coSet = new Set(co);
  const nut = "rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-600 hover:bg-slate-100";
  const chip = (on: boolean, coDL = true) => `rounded-md border px-1.5 py-1 text-center text-xs ${on ? "border-sky-600 bg-sky-600 font-semibold text-white" : coDL ? "border-slate-300 text-slate-700 hover:bg-slate-100" : "border-dashed border-slate-200 text-slate-300"}`;
  const laGan = k.kieu === "thang" && k.t === gan;
  return (
    <div className="mb-5 rounded-xl bg-white p-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <a href={k.lui} className={nut} aria-label="Kỳ trước">‹</a>
        <h1 className="font-display text-2xl font-extrabold text-slate-800">{k.nhan}</h1>
        <a href={k.toi} className={nut} aria-label="Kỳ sau">›</a>
        {!laGan && <a href={`?t=${gan}`} className="rounded-full bg-sky-600 px-3 py-1 text-xs font-medium text-white">Về tháng mới nhất</a>}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <a href={k.kieu === "quy" ? `?q=${y - 1}-Q${k.q}` : `?t=${y - 1}-${(k.t || `${y}-01`).slice(5)}`} className="px-1 text-xs text-slate-500 hover:underline">‹ {y - 1}</a>
        {Array.from({ length: 12 }, (_, i) => `${y}-${p2(i + 1)}`).map((x, i) => <a key={x} href={`?t=${x}`} className={`min-w-[2.4rem] ${chip(k.kieu === "thang" && k.t === x, coSet.has(x))}`}>T{i + 1}</a>)}
        <span className="mx-1 h-5 w-px bg-slate-200" />
        {[1, 2, 3, 4].map((q) => <a key={q} href={`?q=${y}-Q${q}`} className={`min-w-[2.4rem] ${chip(k.kieu === "quy" && k.q === q, [0, 1, 2].some((j) => coSet.has(`${y}-${p2(q * 3 - 2 + j)}`)))}`}>Q{q}</a>)}
        <a href={k.kieu === "quy" ? `?q=${y + 1}-Q${k.q}` : `?t=${y + 1}-${(k.t || `${y}-01`).slice(5)}`} className="px-1 text-xs text-slate-500 hover:underline">{y + 1} ›</a>
        <details className="ml-auto" open={k.kieu === "tuy"}>
          <summary className="cursor-pointer select-none rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100">Tùy chọn ngày</summary>
          <form className="mt-2 flex flex-wrap items-end gap-2">
            <label className="flex flex-col text-xs text-slate-500">Từ ngày<input type="date" name="tu" defaultValue={k.tu} required className="rounded border border-slate-300 px-2 py-1 text-sm text-slate-800" /></label>
            <label className="flex flex-col text-xs text-slate-500">Đến ngày<input type="date" name="den" defaultValue={k.den} required className="rounded border border-slate-300 px-2 py-1 text-sm text-slate-800" /></label>
            <button className="rounded bg-sky-600 px-3 py-1.5 text-sm text-white">Xem</button>
          </form>
        </details>
      </div>
    </div>
  );
}
