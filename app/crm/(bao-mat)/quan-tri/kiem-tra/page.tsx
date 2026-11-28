import { getDb } from "@/lib/mongodb";
import { kiemTra } from "@/lib/kiem-tra";
import SortTable from "@/components/crm/SortTable";
import { TieuDe, GiaiThich } from "@/components/crm/ui";
import { Scale } from "lucide-react";
export const dynamic = "force-dynamic";
const MUC = { cao: ["Cao", 3, "bg-red-100 text-red-800"], tb: ["Vừa", 2, "bg-amber-100 text-amber-800"], thap: ["Thấp", 1, "bg-slate-100 text-slate-600"] } as const;
const NHOM = [["PHAP LY", "Cảnh báo pháp lý", "Việc có thể bị phạt, bị truy thu thuế hoặc mất quyền theo hợp đồng"], ["THIEU", "Hồ sơ còn thiếu", "Giấy tờ, số liệu chưa có trên Drive"],
  ["MAU THUAN", "Số liệu không khớp nhau", "Cùng một việc nhưng hai nơi ghi khác nhau"], ["RUI RO", "Khoản chi cần chú ý", "Khoản chi dễ bị loại khi quyết toán thuế"]] as const;
// link xem chi tiet: mo cua so pop-up thay vi sang trang tong
const doiLink = (l: string) => { let m = l.match(/\/so\?ct=([^&]+)/); if (m) return `/crm/xem/chung-tu?ct=${m[1]}`;
  m = l.match(/(?:\/so\?tk=511&thang=|hoa-don\?thang=)(\d{4}-\d{2})$/); if (m) return `/crm/xem/thang?t=${m[1]}`; return l; };
export default async function KiemTra({ searchParams }: { searchParams: { muc?: string } }) {
  const kq = await kiemTra(await getDb()); const chiCao = searchParams.muc === "cao";
  const dem = (n: string, m?: string) => kq.filter((k) => k.nhom === n).reduce((s, k) => s + k.dong.filter((d) => !m || d.muc === m).length, 0);
  return (
    <section>
      <TieuDe ten="Cảnh báo hồ sơ và pháp lý" mo="Tự tính lại mỗi lần mở trang từ dữ liệu đã nạp. Muốn số mới nhất thì chạy lại nút nạp dữ liệu trước.">
        <div className="flex gap-1 text-sm"><a href="?" className={`rounded-full px-3 py-1 ${!chiCao ? "bg-sky-600 text-white" : "border border-slate-300 bg-white"}`}>Tất cả</a>
          <a href="?muc=cao" className={`rounded-full px-3 py-1 ${chiCao ? "bg-red-600 text-white" : "border border-slate-300 bg-white"}`}>Chỉ mức cao</a></div>
      </TieuDe>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{NHOM.map(([n, t]) => <a key={n} href={`#${n.replace(" ", "-")}`} className={`rounded-xl border bg-white p-3 ${dem(n, "cao") ? "border-red-300" : "border-emerald-300"}`}>
        <div className="text-xs font-medium uppercase text-slate-500">{t}</div><div className="mt-1 text-2xl font-bold text-slate-800">{dem(n)}</div><div className="text-xs text-red-700">{dem(n, "cao")} mức cao</div></a>)}</div>
      <GiaiThich><p>Mỗi cảnh báo có mức <b>Cao</b> (xử lý ngay), <b>Vừa</b> (xử lý trong tháng), <b>Thấp</b> (bổ sung khi có thời gian). Bấm vào tên để mở, bấm dòng có gạch chân để xem chi tiết số liệu.</p>
        <p>Cảnh báo pháp lý ghi kèm <b>căn cứ</b> (luật, điều khoản hợp đồng). Đây là cảnh báo sơ bộ dựa trên dữ liệu, cần pháp chế xem lại trước khi xử lý.</p></GiaiThich>
      {NHOM.map(([n, t, mo]) => (
        <div key={n} id={n.replace(" ", "-")} className="mb-6 scroll-mt-16">
          <h2 className="font-display text-lg font-bold text-slate-800">{t}</h2><p className="mb-2 text-sm text-slate-500">{mo}</p>
          <div className="space-y-2">{kq.filter((k) => k.nhom === n).map((k) => { const dong = k.dong.filter((d) => !chiCao || d.muc === "cao"); if (chiCao && !dong.length) return null;
            const cao = dong.some((d) => d.muc === "cao");
            return (
              <details key={k.ma} id={k.ma} open={cao} className={`scroll-mt-16 rounded-xl border bg-white p-3 ${dong.length ? (cao ? "border-red-200" : "border-amber-200") : "border-slate-200"}`}>
                <summary className="cursor-pointer list-none"><div className="flex items-start gap-2">
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-white">{k.ma}</span>
                  <span className="flex-1 font-medium text-slate-800">{k.ten}</span>
                  <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs ${dong.length ? (cao ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700") : "bg-emerald-100 text-emerald-700"}`}>{dong.length ? `${dong.length} mục` : "ổn"}</span></div></summary>
                <p className="mt-2 text-sm text-slate-600">{k.giaiThich}</p>
                {k.canCu && <div className="mt-2 rounded-lg bg-slate-50 p-2 text-sm"><div className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase text-slate-500"><Scale size={14} />Căn cứ</div>{k.canCu}</div>}
                {dong.length > 0 && <div className="mt-2"><SortTable rows={dong.map((d) => ({ muc: d.muc ? MUC[d.muc][0] : "", _m: d.muc ? MUC[d.muc][1] : 0, nd: d.noiDung, ct: d.chiTiet || "", _l: doiLink(d.link || "") }))}
                  cols={[{ k: "muc", t: "Mức", sx: "_m" }, { k: "nd", t: "Nội dung", href: "_l" }, { k: "ct", t: "Chi tiết" }]} /></div>}
              </details>); })}</div>
        </div>))}
    </section>
  );
}
