import { getDb } from "@/lib/mongodb";
import { doanhSoKH } from "@/lib/ban-hang";
import SortTable from "@/components/crm/SortTable";
import BieuDo from "@/components/crm/BieuDo";
import { The, docKhoang } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
const ty = (v: number) => (Math.abs(v) >= 1e9 ? (v / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + " tỷ" : (v / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + " triệu");
export default async function NhanVien({ searchParams: sp }: { searchParams: Record<string, string> }) {
  const db = await getDb(); const ma = String(sp.nv ?? "").slice(0, 20);
  const [tu, den] = docKhoang(sp, ["2000-01-01", "2099-12-31"]);
  const nv = ma ? await db.collection("nhan_vien_sale").findOne({ _id: ma as never }) : null;
  const [kh, ct, ch] = await Promise.all([doanhSoKH(db, tu, den), db.collection("chi_tieu").find({ nv: ma }).toArray(), db.collection("co_hoi").find({ nv: ma }).toArray()]);
  const cua = kh.filter((k) => (k.nv || "") === ma); const tong = cua.reduce((s, k) => s + k.v, 0);
  // doanh so theo thang cua cac khach nhan vien phu trach (12 thang gan nhat co du lieu)
  const khoa = cua.map((k) => k._id);
  const tt = await db.collection("hoa_don").aggregate([{ $match: { loai: "BAN", biThayThe: { $ne: true } } }, { $addFields: { k: { $cond: [{ $gt: [{ $strLenCP: { $ifNull: ["$mstMua", ""] } }, 0] }, "$mstMua", { $toLower: "$tenMua" }] } } },
    { $match: { k: { $in: khoa } } }, { $group: { _id: "$thang", v: { $sum: "$truocThue" } } }, { $sort: { _id: -1 } }, { $limit: 12 }]).toArray();
  const ctM = new Map(ct.map((x) => [String(x.thang), Number(x.doanhSo || 0)]));
  const bd = tt.reverse().map((x) => ({ nhan: String(x._id), a: Number(x.v), b: ctM.get(String(x._id)) || 0 }));
  const q = `tu=${tu}&den=${den}`;
  return (
    <section>
      <div className="mb-1 text-xs uppercase tracking-wide text-slate-500">Nhân viên kinh doanh</div>
      <div className="flex flex-wrap items-start justify-between gap-2"><h1 className="font-display text-2xl font-extrabold text-slate-800">{nv ? String(nv.ten) : "Khách chưa gán nhân viên"}</h1>
        <a target="_top" href="/crm/ban-hang/doi-sale" className="rounded-full border border-slate-300 px-3 py-1 text-xs text-slate-600 hover:bg-slate-100">Xem tổng: đội sale, chỉ tiêu ↗</a></div>
      {nv && <p className="text-sm text-slate-600">Mã {String(nv._id)} · {String(nv.khuVuc || "")} · {nv.active ? "đang làm" : "đã nghỉ"}</p>}
      <p className="mt-1 text-xs text-slate-500">Khoảng đang xem: {tu <= "2000-01-01" ? "mọi thời gian" : `${tu.split("-").reverse().join("/")} – ${den.split("-").reverse().join("/")}`}</p>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3"><The nhan="Doanh số" giaTri={ty(tong)} mau="sky" /><The nhan="Số khách mua" giaTri={String(cua.length)} /><The nhan="Cơ hội đang theo" giaTri={String(ch.filter((d) => !["Ký hợp đồng", "Thua"].includes(d.giaiDoan)).length)} /></div>
      <h2 className="mb-2 mt-6 font-display text-lg font-bold">Doanh số từng tháng so với chỉ tiêu</h2>
      <BieuDo ds={bd} ten1="Doanh số" ten2="Chỉ tiêu" />
      <h2 className="mb-2 mt-6 font-display text-lg font-bold">Khách phụ trách (bấm tên để xem khách) <span className="text-sm font-normal text-slate-500">({cua.length})</span></h2>
      <SortTable rows={cua.map((k) => ({ ten: k.ten, n: k.n, v: k.v, cuoi: k.cuoi, _k: `/crm/xem/khach-hang?k=${encodeURIComponent(k._id)}&${q}` }))} rong="Không có khách nào mua trong khoảng này."
        cols={[{ k: "ten", t: "Khách hàng", href: "_k", popup: true }, { k: "n", t: "Số HĐ", so: true, an: "md" }, { k: "v", t: "Doanh số", so: true }, { k: "cuoi", t: "Mua gần nhất", an: "md" }]} />
      {ch.length > 0 && <><h2 className="mb-2 mt-6 font-display text-lg font-bold">Cơ hội bán hàng</h2>
        <SortTable rows={ch.map((d) => ({ kh: d.khachHang, sp: d.sanPham, gt: d.giaTri, gd: d.giaiDoan }))} cols={[{ k: "kh", t: "Khách" }, { k: "sp", t: "Sản phẩm", an: "md" }, { k: "gt", t: "Giá trị", so: true }, { k: "gd", t: "Bước" }]} /></>}
    </section>
  );
}
