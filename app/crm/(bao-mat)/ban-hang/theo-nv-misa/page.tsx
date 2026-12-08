import { getDb } from "@/lib/mongodb";
import SortTable from "@/components/crm/SortTable";
import { TieuDe, The, GiaiThich } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
// Bao cao MISA "ban hang theo nhan vien" + "cong no phai thu theo nhan vien" (anh nap tu may bang scripts/nap-du-lieu.mjs)
const ty = (v: number) => (Math.abs(v) >= 1e9 ? (v / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + " tỷ" : (v / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " triệu");
const nhanKy = (k: { _id: string; tu?: string; den?: string }) => (k.tu ? `${k._id} (${k.tu.split("-").reverse().join("/")} – ${String(k.den).split("-").reverse().join("/")})` : k._id);
export default async function TheoNVMisa({ searchParams: sp }: { searchParams: Record<string, string> }) {
  const db = await getDb();
  const kys = (await db.collection("ban_hang_nv").aggregate([{ $group: { _id: "$ky", tu: { $first: "$tu" }, den: { $first: "$den" } } }, { $sort: { den: -1, _id: -1 } }]).toArray()) as unknown as { _id: string; tu?: string; den?: string }[];
  const ky = kys.some((k) => k._id === sp.ky) ? String(sp.ky) : kys[0]?._id || "";
  const nvChon = String(sp.nv || "").slice(0, 120);
  const [bh, cn] = ky ? await Promise.all([
    db.collection("ban_hang_nv").aggregate([{ $match: { ky } }, { $group: { _id: "$nhanVien", ds: { $sum: "$doanhSo" }, ck: { $sum: "$chietKhau" }, tl: { $sum: "$giaTriTraLai" }, dtt: { $sum: "$doanhThuThuan" }, von: { $sum: "$tienVon" }, lg: { $sum: "$laiGop" }, kh: { $addToSet: "$khachHang" } } }, { $sort: { dtt: -1 } }]).toArray(),
    db.collection("cong_no_nv").aggregate([{ $match: { ky } }, { $group: { _id: "$nhanVien", cuoi: { $sum: { $subtract: ["$cuoiNo", "$cuoiCo"] } }, thu: { $sum: "$psCo" } } }]).toArray(),
  ]) : [[], []];
  const cnM = new Map(cn.map((x) => [String(x._id), x]));
  const rows = bh.map((r) => { const c = cnM.get(String(r._id)); return { nv: r._id, _n: `?ky=${encodeURIComponent(ky)}&nv=${encodeURIComponent(String(r._id))}#chi-tiet`, ds: r.ds, ck: r.ck || null, tl: r.tl || null, dtt: r.dtt, lg: r.lg,
    pt: r.dtt ? Math.round((1000 * r.lg) / r.dtt) / 10 : null, kh: r.kh.length, no: c ? c.cuoi : null, thu: c ? c.thu : null, _cls: r._id === nvChon ? "bg-sky-50" : "" }; });
  const T = (k: string) => bh.reduce((s, r) => s + Number(r[k] || 0), 0);
  const ct = nvChon ? await db.collection("ban_hang_nv").aggregate([{ $match: { ky, nhanVien: nvChon } }, { $group: { _id: "$khachHang", ds: { $sum: "$doanhSo" }, dtt: { $sum: "$doanhThuThuan" }, lg: { $sum: "$laiGop" }, mh: { $sum: 1 } } }, { $sort: { dtt: -1 } }]).toArray() : [];
  const cnKH = nvChon ? await db.collection("cong_no_nv").find({ ky, nhanVien: nvChon }, { projection: { _id: 0, khachHang: 1, cuoiNo: 1, cuoiCo: 1 } }).toArray() : [];
  const noKH = new Map(cnKH.map((x) => [String(x.khachHang), Number(x.cuoiNo || 0) - Number(x.cuoiCo || 0)]));
  return (
    <section>
      <TieuDe ten="Doanh số, công nợ theo nhân viên (báo cáo MISA)" mo="Số lấy nguyên từ báo cáo MISA kế toán xuất theo nhân viên bán hàng, đúng kỳ báo cáo. Khác trang Doanh số (tính từ hóa đơn và việc gán khách trên web)." />
      {!kys.length ? <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Chưa có dữ liệu. Báo cáo MISA “Bán hàng theo nhân viên” chưa được nạp vào cơ sở dữ liệu.</p> : <>
        <form className="mb-4 flex flex-wrap items-end gap-2 text-sm"><label className="flex flex-col text-xs text-slate-500">Kỳ báo cáo
          <select name="ky" defaultValue={ky} className="rounded border border-slate-300 px-2 py-1 text-sm text-slate-800">{kys.map((k) => <option key={k._id} value={k._id}>{nhanKy(k)}</option>)}</select></label>
          <button className="rounded bg-sky-600 px-3 py-1.5 text-white">Xem</button></form>
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <The nhan="Doanh thu thuần" giaTri={ty(T("dtt"))} mau="sky" /><The nhan="Lãi gộp" giaTri={ty(T("lg"))} phu={T("dtt") ? `${(Math.round((1000 * T("lg")) / T("dtt")) / 10).toLocaleString("vi-VN")}% doanh thu thuần` : ""} />
          <The nhan="Chiết khấu + trả lại" giaTri={ty(T("ck") + T("tl"))} mau={T("ck") + T("tl") > 0 ? "amber" : "slate"} />
          <The nhan="Còn phải thu cuối kỳ" giaTri={ty(cn.reduce((s, x) => s + Number(x.cuoi || 0), 0))} mau="amber" phu="theo báo cáo công nợ theo nhân viên" />
        </div>
        <SortTable rows={rows} tong={{ ds: T("ds"), dtt: T("dtt"), lg: T("lg") }} rong="Kỳ này không có dòng nào."
          cols={[{ k: "nv", t: "Nhân viên (bấm xem khách)", href: "_n" }, { k: "ds", t: "Doanh số", so: true, an: "md" }, { k: "ck", t: "Chiết khấu", so: true, an: "lg" }, { k: "tl", t: "Trả lại", so: true, an: "lg" },
            { k: "dtt", t: "DT thuần", so: true }, { k: "lg", t: "Lãi gộp", so: true }, { k: "pt", t: "% lãi gộp", so: true, an: "md" }, { k: "kh", t: "Số khách", so: true, an: "md" }, { k: "no", t: "Còn phải thu", so: true }, { k: "thu", t: "Đã thu trong kỳ", so: true, an: "lg" }]} />
        <GiaiThich><p>Doanh thu thuần = doanh số trừ chiết khấu, trả lại, giảm giá. Lãi gộp = doanh thu thuần trừ giá vốn. “Còn phải thu” = dư Nợ cuối kỳ trừ dư Có của khách do nhân viên đó phụ trách.</p></GiaiThich>
        {nvChon && <>
          <h2 id="chi-tiet" className="mb-2 mt-6 scroll-mt-16 font-display text-lg font-bold text-slate-800">Khách của {nvChon} <span className="text-sm font-normal text-slate-500">({ct.length})</span></h2>
          <SortTable rows={ct.map((r) => ({ kh: r._id, ds: r.ds, dtt: r.dtt, lg: r.lg, mh: r.mh, no: noKH.has(String(r._id)) ? noKH.get(String(r._id)) : null, _q: `/crm/quan-tri/tra-cuu?q=${encodeURIComponent(String(r._id))}` }))} rong="Không có khách."
            cols={[{ k: "kh", t: "Khách hàng (bấm tra cứu)", href: "_q" }, { k: "ds", t: "Doanh số", so: true, an: "md" }, { k: "dtt", t: "DT thuần", so: true }, { k: "lg", t: "Lãi gộp", so: true }, { k: "mh", t: "Số dòng hàng", so: true, an: "md" }, { k: "no", t: "Còn phải thu", so: true }]} />
        </>}
      </>}
    </section>
  );
}
