import { getDb } from "@/lib/mongodb";
import { danhSachNV, doanhSoKH } from "@/lib/ban-hang";
import SortTable from "@/components/crm/SortTable";
import { TieuDe, The, GiaiThich, KhoangNgay, docKhoang } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
const ty = (v: number) => (Math.abs(v) >= 1e9 ? (v / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + " tỷ" : (v / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " triệu");
const thangGiua = (a: string, b: string) => { const o: string[] = []; let [y, m] = a.split("-").map(Number); const [y2, m2] = b.split("-").map(Number);
  while ((y < y2 || (y === y2 && m <= m2)) && o.length < 240) { o.push(`${y}-${String(m).padStart(2, "0")}`); m++; if (m > 12) { m = 1; y++; } } return o; };
export default async function DoanhSo({ searchParams }: { searchParams: Record<string, string> }) {
  const db = await getDb();
  const cuoi = (await db.collection("hoa_don").find({ loai: "BAN" }, { projection: { thang: 1 } }).sort({ thang: -1 }).limit(1).toArray())[0]?.thang as string | undefined;
  const c = cuoi || new Date().toISOString().slice(0, 7);
  const [tu, den] = docKhoang(searchParams, [c, c]);
  const [nv, kh, ct] = await Promise.all([danhSachNV(db, true), doanhSoKH(db, tu, den), db.collection("chi_tieu").find({ thang: { $in: thangGiua(tu.slice(0, 7), den.slice(0, 7)) } }).toArray()]);
  const ctM = new Map<string, number>(); for (const x of ct) ctM.set(String(x.nv), (ctM.get(String(x.nv)) || 0) + Number(x.doanhSo || 0));
  const tenNV = new Map(nv.map((n) => [String(n._id), String(n.ten)]));
  const dong = [...nv.map((n) => ({ ma: String(n._id), ten: String(n.ten) })), { ma: "", ten: "Chưa gán nhân viên" }].map((n) => {
    const L = kh.filter((k) => (k.nv || "") === n.ma); const ds = L.reduce((s, k) => s + k.v, 0); const chi = ctM.get(n.ma) || 0;
    return { ten: n.ten, _n: `/crm/xem/nhan-vien?nv=${encodeURIComponent(n.ma)}&tu=${tu}&den=${den}`, chi: chi || null, ds, pt: chi ? Math.round((100 * ds) / chi) : null, kh: L.length, _cls: chi && ds < chi ? "bg-red-50" : "" }; });
  const tong = kh.reduce((s, k) => s + k.v, 0), chiTong = Array.from(ctM.values()).reduce((s, v) => s + v, 0);
  const rowsKH = kh.map((k) => ({ ten: k.ten, mst: k.mst, nv: tenNV.get(k.nv) || "(chưa gán)", n: k.n, v: k.v, cuoi: k.cuoi, _q: `/crm/xem/khach-hang?k=${encodeURIComponent(k._id)}&tu=${tu}&den=${den}`, _cls: k.nv ? "" : "bg-amber-50" }));
  return (
    <section>
      <TieuDe ten="Doanh số bán hàng" mo="Chỉ tiêu tính theo tháng: chọn lẻ ngày thì so với chỉ tiêu của cả các tháng có trong khoảng. Tính từ hóa đơn bán ra (trước thuế, không tính hóa đơn bị thay thế), chia theo nhân viên phụ trách khách hàng." />
      <KhoangNgay tu={tu} den={den} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <The nhan="Doanh số" giaTri={ty(tong)} mau="sky" /><The nhan="Chỉ tiêu" giaTri={chiTong ? ty(chiTong) : "chưa đặt"} href="/crm/ban-hang/doi-sale" goi="Bấm để đặt chỉ tiêu →" />
        <The nhan="% đạt" giaTri={chiTong ? Math.round((100 * tong) / chiTong) + "%" : "–"} mau={chiTong ? (tong >= chiTong ? "green" : "red") : "slate"} />
        <The nhan="Số khách mua" giaTri={String(kh.length)} phu={`${kh.filter((k) => !k.nv).length} khách chưa gán nhân viên`} mau={kh.some((k) => !k.nv) ? "amber" : "slate"} href="#ds-khach" goi="Bấm để xem danh sách khách bên dưới ↓" />
      </div>
      <h2 className="mb-2 font-display text-lg font-bold text-slate-800">Theo nhân viên <span className="text-sm font-normal text-slate-500">(bấm tên để xem khách, doanh số từng tháng)</span></h2>
      <SortTable rows={dong} cols={[{ k: "ten", t: "Nhân viên", href: "_n" }, { k: "chi", t: "Chỉ tiêu", so: true }, { k: "ds", t: "Doanh số", so: true }, { k: "pt", t: "% đạt", so: true }, { k: "kh", t: "Số khách", so: true, an: "md" }]} />
      <h2 id="ds-khach" className="mb-2 mt-6 scroll-mt-16 font-display text-lg font-bold text-slate-800">Theo khách hàng <span className="text-sm font-normal text-slate-500">(bấm tên khách để xem chi tiết)</span></h2>
      <GiaiThich><p>Dòng tô vàng là khách chưa gán nhân viên phụ trách, doanh số đang tính vào “Chưa gán”. Gán ở trang Khách hàng. Dòng nhân viên tô đỏ là chưa đạt chỉ tiêu.</p></GiaiThich>
      <SortTable rows={rowsKH} cols={[{ k: "ten", t: "Khách hàng", href: "_q" }, { k: "nv", t: "NV phụ trách" }, { k: "n", t: "Số HĐ", so: true, an: "md" }, { k: "v", t: "Doanh số", so: true }, { k: "cuoi", t: "Mua gần nhất", an: "md" }, { k: "mst", t: "MST", an: "lg" }]} />
    </section>
  );
}
