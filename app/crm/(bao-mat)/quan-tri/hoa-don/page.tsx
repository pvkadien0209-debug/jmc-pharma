import { getCollection } from "@/lib/mongodb";
import { vnd, safe, timRe } from "@/lib/fmt";
import SortTable from "@/components/crm/SortTable";
import { TieuDe, GiaiThich, KhoangNgay, docKhoang } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
const LIM = 3000;
export default async function HoaDon({ searchParams }: { searchParams: Record<string, string> }) {
  const c = await getCollection("hoa_don");
  const cuoi = ((await c.find({}, { projection: { thang: 1 } }).sort({ thang: -1 }).limit(1).toArray())[0]?.thang as string) || new Date().toISOString().slice(0, 7);
  const [tu, den] = docKhoang(searchParams, [cuoi, cuoi]);
  const loai = safe(searchParams.loai, /^(BAN|MUA)$/, "BAN"); const q = (searchParams.q || "").trim();
  const f: Record<string, unknown> = { ngay: { $gte: tu, $lte: den }, loai }; if (q) f.tim = { $regex: timRe(q) };
  const ds = await c.find(f, { projection: { _id: 0, tim: 0 } }).sort({ ngay: 1, so: 1 }).limit(LIM).toArray();
  const rows = ds.map((r) => ({ ngay: r.ngay, sh: `${r.kyHieu}-${r.so}`, dt: loai === "BAN" ? r.tenMua : r.tenBan, mst: loai === "BAN" ? r.mstMua : r.mstBan, tt: r.truocThue, thue: r.thue, tong: (r.truocThue || 0) + (r.thue || 0),
    gc: r.biThayThe ? "đã bị thay thế (không tính)" : r.tinhChat === "1" ? `thay cho HĐ ${r.soLienQuan}` : r.tinhChat === "2" ? `điều chỉnh HĐ ${r.soLienQuan}` : "",
    _cls: r.biThayThe ? "text-slate-400 line-through" : "", _q: loai === "BAN" ? `/crm/xem/khach-hang?k=${encodeURIComponent(String(r.mstMua || String(r.tenMua || "").toLowerCase()))}&tu=${tu}&den=${den}` : `/crm/quan-tri/tra-cuu?q=${encodeURIComponent(String(r.mstBan || r.tenBan || ""))}` }));
  const tinh = ds.filter((r) => !r.biThayThe); const tot = tinh.reduce((s, r) => s + (r.truocThue || 0), 0), thue = tinh.reduce((s, r) => s + (r.thue || 0), 0);
  return (
    <section>
      <TieuDe ten="Hóa đơn" mo="Hóa đơn điện tử bán ra và mua vào, đọc từ bản gốc XML." />
      <KhoangNgay tu={tu} den={den} them={<>
        <label className="flex flex-col text-xs text-slate-500">Loại<select name="loai" defaultValue={loai} className="rounded border border-slate-300 px-2 py-1 text-sm text-slate-800"><option value="BAN">Bán ra</option><option value="MUA">Mua vào</option></select></label>
        <label className="flex flex-col text-xs text-slate-500">Tên / MST / số HĐ<input name="q" defaultValue={q} placeholder="không cần dấu" className="w-44 rounded border border-slate-300 px-2 py-1 text-sm text-slate-800" /></label></>} />
      <p className="mb-3 text-sm text-slate-700"><b>{ds.length}</b> hóa đơn{ds.length === LIM ? ` (chỉ hiện ${LIM}, chọn khoảng ngắn hơn)` : ""}. Tiền trước thuế <b>{vnd(tot)}</b>, thuế VAT <b>{vnd(thue)}</b> (không tính hóa đơn bị thay thế).</p>
      <GiaiThich><p>Dòng gạch ngang là hóa đơn đã bị hóa đơn khác thay thế, không còn giá trị, không cộng vào tổng. “Số HĐ” gồm ký hiệu mẫu và số thứ tự. Bấm tên người mua để mở cửa sổ chi tiết khách: các đơn trong khoảng đang lọc, nhân viên phụ trách, công nợ, hợp đồng, so sánh theo tháng.</p></GiaiThich>
      <SortTable rows={rows} cols={[{ k: "ngay", t: "Ngày" }, { k: "dt", t: loai === "BAN" ? "Người mua" : "Người bán", href: "_q" }, { k: "sh", t: "Số HĐ", an: "md" }, { k: "mst", t: "MST", an: "lg" },
        { k: "tt", t: "Trước thuế", so: true }, { k: "thue", t: "Thuế VAT", so: true, an: "md" }, { k: "tong", t: "Tổng tiền", so: true, an: "lg" }, { k: "gc", t: "Ghi chú", an: "md" }]} />
    </section>
  );
}
