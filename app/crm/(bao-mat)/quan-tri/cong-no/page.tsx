import { getCollection } from "@/lib/mongodb";
import SortTable from "@/components/crm/SortTable";
import { TieuDe, GiaiThich } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
// Phat sinh cong no theo khach tu so chi tiet cong no (MISA). Cac ky co the chong nhau: lay tung ky rieng.
export default async function CongNo({ searchParams }: { searchParams: { ky?: string } }) {
  const c = await getCollection("cong_no");
  const kys = (await c.aggregate([{ $group: { _id: "$ky" } }, { $sort: { _id: 1 } }]).toArray()).map((x) => String(x._id));
  const ky = typeof searchParams.ky === "string" && kys.includes(searchParams.ky) ? searchParams.ky : kys[kys.length - 1];
  const ds = ky ? await c.aggregate([{ $match: { ky } }, { $group: { _id: "$khachHang", no: { $sum: "$no" }, co: { $sum: "$co" }, cuoi: { $max: "$ngay" }, han: { $max: "$hanTT" } } },
    { $addFields: { du: { $subtract: ["$no", "$co"] } } }, { $sort: { du: -1 } }]).toArray() : [];
  const homNay = new Date().toISOString().slice(0, 10);
  const rows = ds.map((r) => ({ kh: r._id, no: r.no, co: r.co, du: r.du, cuoi: r.cuoi, han: r.han || "", _q: `/crm/xem/khach-hang?k=${encodeURIComponent(String(r._id || "").toLowerCase())}`, _cls: r.du > 0 && r.han && r.han < homNay ? "bg-red-50" : "" }));
  const S = (k: "no" | "co" | "du") => rows.reduce((s, r) => s + r[k], 0);
  return (
    <section>
      <TieuDe ten="Khách nợ (công nợ phải thu)" mo="Bán chịu và thu tiền theo từng khách, lấy từ sổ chi tiết công nợ MISA." />
      <div className="mb-3 flex flex-wrap gap-2 text-sm">{kys.map((k) => <a key={k} href={`/crm/quan-tri/cong-no?ky=${encodeURIComponent(k)}`} className={`rounded-full px-3 py-1 ${k === ky ? "bg-sky-600 text-white" : "border border-slate-300 bg-white"}`}>{k}</a>)}</div>
      <GiaiThich><p><b>Bán chịu</b>: giá trị hàng giao mà khách chưa trả. <b>Đã thu</b>: khách trả tiền hoặc được giảm trừ. <b>Còn nợ</b> = bán chịu − đã thu, chỉ trong kỳ đang chọn, chưa cộng nợ cũ từ trước kỳ.</p><p>Dòng tô đỏ là khách còn nợ và đã quá hạn thanh toán. Bấm tên khách để xem chi tiết đơn hàng, công nợ, hợp đồng.</p></GiaiThich>
      <SortTable rows={rows} tong={{ no: S("no"), co: S("co"), du: S("du") }} cols={[{ k: "kh", t: "Khách hàng", href: "_q" }, { k: "no", t: "Bán chịu", so: true, an: "md" }, { k: "co", t: "Đã thu", so: true, an: "md" },
        { k: "du", t: "Còn nợ", so: true }, { k: "han", t: "Hạn trả", an: "lg" }, { k: "cuoi", t: "Giao dịch cuối", an: "md" }]} />
    </section>
  );
}
