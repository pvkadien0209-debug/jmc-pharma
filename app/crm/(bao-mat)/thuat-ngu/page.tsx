import { THUAT_NGU } from "@/lib/thuat-ngu";
import { TieuDe } from "@/components/crm/ui";
export default function ThuatNgu() {
  return (
    <section>
      <TieuDe ten="Giải thích thuật ngữ" mo="Các chữ viết tắt và mã số kế toán xuất hiện trên web, giải thích bằng lời thường." />
      <dl className="grid gap-3 md:grid-cols-2">{THUAT_NGU.map((t) => (
        <div key={t.ma} id={t.ma} className="rounded-xl border border-slate-200 bg-white p-4">
          <dt className="flex flex-wrap items-baseline gap-2"><span className="rounded bg-sky-100 px-2 py-0.5 font-mono text-sm font-bold text-sky-800">{t.ma}</span><span className="font-semibold text-slate-800">{t.ten}</span></dt>
          <dd className="mt-2 text-sm text-slate-600">{t.nghia}{t.vd && <span className="mt-1 block text-xs text-slate-500">Ví dụ: {t.vd}</span>}</dd>
        </div>))}</dl>
    </section>
  );
}
