import { getDb } from "@/lib/mongodb";
import { vnd } from "@/lib/fmt";
import { khoaKH, KHACH_LE } from "@/lib/ban-hang";
import { tuRieng, esc, thang12, tep } from "@/lib/chi-tiet";
import SortTable from "@/components/crm/SortTable";
import BieuDo from "@/components/crm/BieuDo";
import { The, docKhoang } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
const ty = (v: number) => (Math.abs(v) >= 1e9 ? (v / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + " tỷ" : (v / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + " triệu");
const H = ({ t, n }: { t: string; n?: number }) => <h2 className="mb-2 mt-6 font-display text-lg font-bold text-slate-800">{t}{n !== undefined && <span className="ml-1 text-sm font-normal text-slate-500">({n})</span>}</h2>;
export default async function ChiTietKhach({ searchParams: sp }: { searchParams: Record<string, string> }) {
  const db = await getDb(); const k = String(sp.k ?? "").slice(0, 200);
  const [tu, den] = docKhoang(sp, ["2000-01-01", "2099-12-31"]); const tatCa = tu <= "2000-01-01" && den >= "2099-12-31";
  const laKH = { loai: "BAN", biThayThe: { $ne: true }, $expr: { $or: [{ $eq: [khoaKH, k] }, { $eq: [{ $toLower: { $ifNull: ["$tenMua", ""] } }, k] }] } };
  const hdAll = await db.collection("hoa_don").find(laKH, { projection: { _id: 0, tim: 0 } }).sort({ ngay: -1 }).toArray();
  if (!hdAll.length) return <p className="text-slate-600">Không tìm thấy hóa đơn nào của khách này.</p>;
  const ten = String(hdAll.find((h) => h.tenMua)?.tenMua || KHACH_LE), mst = String(hdAll.find((h) => h.mstMua)?.mstMua || "");
  const hd = hdAll.filter((h) => h.ngay >= tu && h.ngay <= den);
  const [gan, ns] = await Promise.all([db.collection("khach_hang_gan").findOne({ _id: k as never }), db.collection("nhan_vien_sale").find({}).toArray()]);
  const nv = gan?.nv ? ns.find((n) => String(n._id) === gan.nv) : null;
  const w = tuRieng(ten); const reTen = w.length ? w.slice(0, 3).map((x) => `(?=.*${esc(x)})`).join("") : null;
  const nf = { ngay: { $gte: tu, $lte: den } };
  const [cn, hs, so, ch] = await Promise.all([
    db.collection("cong_no").find({ ...nf, tim: { $regex: reTen || "^$" } }, { projection: { _id: 0, tim: 0 } }).sort({ ngay: -1 }).limit(300).toArray(),
    db.collection("ho_so").find({ nhom: { $regex: "^0[1-4]" }, tim: { $regex: reTen || "^$" } }, { projection: { _id: 0, duongDan: 1, ten: 1, kb: 1 } }).limit(100).toArray(),
    db.collection("nkc").find({ ...nf, tim: { $regex: reTen || "^$" } }, { projection: { _id: 0, tim: 0 } }).sort({ ngay: -1 }).limit(200).toArray(),
    db.collection("co_hoi").find({ khachHang: { $regex: w.length ? esc(w[0]) : "^$", $options: "i" } }).toArray()]);
  const pdf = new Set((await db.collection("ho_so").find({ duongDan: { $in: hd.flatMap((h) => [String(h.tep || ""), String(h.tep || "").replace(/\.xml$/i, ".pdf")]) } }, { projection: { duongDan: 1 } }).toArray()).map((x) => String(x.duongDan)));
  // so sanh thang: nam cua lan mua gan nhat vs nam truoc
  const nam = Number(String(hd[0]?.ngay || hdAll[0].ngay).slice(0, 4)); const theoThang = new Map<string, number>();
  for (const h of hdAll) theoThang.set(h.thang, (theoThang.get(h.thang) || 0) + (h.truocThue || 0));
  const bd = thang12(nam).map((t, i) => ({ nhan: `T${i + 1}`, a: theoThang.get(t) || 0, b: theoThang.get(`${nam - 1}-${t.slice(5)}`) || 0 }));
  const tong = hd.reduce((s, h) => s + (h.truocThue || 0), 0); const conNo = cn.reduce((s, r) => s + (r.no || 0) - (r.co || 0), 0);
  const q = `tu=${tu}&den=${den}`;
  return (
    <section>
      <div className="mb-1 text-xs uppercase tracking-wide text-slate-500">Khách hàng</div>
      <div className="flex flex-wrap items-start justify-between gap-2"><h1 className="font-display text-xl font-extrabold text-slate-800 sm:text-2xl">{ten}</h1>
        <a target="_top" href="/crm/ban-hang/khach-hang" className="rounded-full border border-slate-300 px-3 py-1 text-xs text-slate-600 hover:bg-slate-100">Xem tổng: danh sách mọi khách hàng ↗</a></div>
      <p className="mt-1 text-sm text-slate-600">MST {mst || "không có"} · Nhân viên phụ trách: {nv ? <a className="text-sky-700 underline" href={`/crm/xem/nhan-vien?nv=${nv._id}&${q}`}>{String(nv.ten)}</a> : <span className="text-amber-700">chưa gán (gán ở trang Bán hàng › Khách hàng)</span>}</p>
      <form className="my-3 flex flex-wrap items-end gap-2 text-sm"><input type="hidden" name="k" value={k} />
        <label className="flex flex-col text-xs text-slate-500">Từ ngày<input type="date" name="tu" defaultValue={tatCa ? "" : tu} className="rounded border border-slate-300 px-2 py-1 text-sm" /></label>
        <label className="flex flex-col text-xs text-slate-500">Đến ngày<input type="date" name="den" defaultValue={tatCa ? "" : den} className="rounded border border-slate-300 px-2 py-1 text-sm" /></label>
        <button className="rounded bg-sky-600 px-3 py-1.5 text-white">Xem</button><a href={`?k=${encodeURIComponent(k)}`} className="rounded border border-slate-300 px-3 py-1.5">Mọi thời gian</a>
        <span className="text-xs text-slate-500">Đang xem: {tatCa ? "mọi thời gian" : `${tu.split("-").reverse().join("/")} – ${den.split("-").reverse().join("/")}`}</span></form>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <The nhan="Doanh số (trước thuế)" giaTri={ty(tong)} mau="sky" /><The nhan="Số hóa đơn" giaTri={String(hd.length)} phu={hd.length ? `bình quân ${ty(tong / hd.length)}/đơn` : ""} />
        <The nhan="Mua gần nhất" giaTri={String(hdAll[0].ngay).split("-").reverse().join("/")} phu={`${Math.round((Date.now() - Date.parse(hdAll[0].ngay)) / 864e5)} ngày trước`} />
        <The nhan="Còn nợ (theo sổ công nợ)" giaTri={ty(conNo)} mau={conNo > 0 ? "amber" : "slate"} phu="trong khoảng đang xem" />
      </div>
      <H t={`So sánh doanh số theo tháng: ${nam} và ${nam - 1}`} />
      <BieuDo ds={bd} ten1={String(nam)} ten2={String(nam - 1)} />
      <H t="Các đơn hàng (hóa đơn bán)" n={hd.length} />
      <SortTable rows={hd.map((h) => { const x = String(h.tep || ""), p = x.replace(/\.xml$/i, ".pdf");
        return { ngay: h.ngay, sh: `${h.kyHieu}-${h.so}`, tt: h.truocThue, thue: h.thue, tong: (h.truocThue || 0) + (h.thue || 0), pdf: pdf.has(p) ? "Xem PDF" : "", _pdf: pdf.has(p) ? tep(p) : "", xml: pdf.has(x) ? "XML" : "", _xml: pdf.has(x) ? tep(x) : "",
          gc: h.tinhChat === "1" ? `thay cho HĐ ${h.soLienQuan}` : h.tinhChat === "2" ? `điều chỉnh HĐ ${h.soLienQuan}` : "" }; })}
        rong="Không có hóa đơn trong khoảng này." tong={{ tt: tong, thue: hd.reduce((s, h) => s + (h.thue || 0), 0) }}
        cols={[{ k: "ngay", t: "Ngày" }, { k: "sh", t: "Số HĐ" }, { k: "tt", t: "Trước thuế", so: true }, { k: "thue", t: "VAT", so: true, an: "md" }, { k: "tong", t: "Tổng", so: true, an: "md" },
          { k: "pdf", t: "Bản PDF", href: "_pdf" }, { k: "xml", t: "Bản gốc", href: "_xml", an: "md" }, { k: "gc", t: "Ghi chú", an: "lg" }]} />
      <H t="Công nợ (bán chịu, thu tiền)" n={cn.length} />
      <SortTable rows={cn.map((r) => ({ ngay: r.ngay, ct: r.soCT, dg: r.dienGiai, no: r.no || null, co: r.co || null, han: r.hanTT || "" }))} rong="Không có dòng công nợ nào khớp tên khách."
        cols={[{ k: "ngay", t: "Ngày" }, { k: "dg", t: "Nội dung" }, { k: "ct", t: "Số CT", an: "md" }, { k: "no", t: "Bán chịu", so: true }, { k: "co", t: "Đã thu", so: true }, { k: "han", t: "Hạn trả", an: "md" }]} />
      <H t="Hợp đồng, giấy tờ liên quan" n={hs.length} />
      <SortTable rows={hs.map((r) => ({ ten: r.ten, kb: r.kb, _t: tep(String(r.duongDan)) }))} rong="Không thấy hợp đồng nào mang tên khách này."
        cols={[{ k: "ten", t: "Tên tệp (bấm để mở)", href: "_t" }, { k: "kb", t: "KB", so: true }]} />
      <H t="Dòng sổ kế toán có tên khách" n={so.length} />
      <SortTable rows={so.map((r) => ({ ngay: r.ngay, ct: r.soCT, dg: r.dienGiai, tk: `${r.tk}/${r.tkDU}`, st: r.no || r.co, _ct: `/crm/xem/chung-tu?ct=${encodeURIComponent(r.soCT)}`, _cls: r.nhanCam ? "bg-amber-50" : "" }))}
        rong="Không có dòng sổ nào ghi tên khách." cols={[{ k: "ngay", t: "Ngày" }, { k: "dg", t: "Nội dung" }, { k: "ct", t: "Số CT", href: "_ct", an: "md" }, { k: "tk", t: "TK/ĐƯ", an: "md" }, { k: "st", t: "Số tiền", so: true }]} />
      {ch.length > 0 && <><H t="Cơ hội bán hàng" n={ch.length} />
        <SortTable rows={ch.map((d) => ({ sp: d.sanPham, gt: d.giaTri, gd: d.giaiDoan, ngay: d.ngayDuKien }))} cols={[{ k: "sp", t: "Sản phẩm" }, { k: "gt", t: "Giá trị", so: true }, { k: "gd", t: "Bước" }, { k: "ngay", t: "Dự kiến ký" }]} /></>}
      <p className="mt-4 text-xs text-slate-500">Bấm “Xem PDF / XML / tên tệp” để mở tệp trên Google Drive (ai chưa có quyền trên Drive thì xin quyền ngay trên Drive). Công nợ, hợp đồng, dòng sổ khớp theo tên nên có thể sót hoặc lẫn. Tổng tiền hóa đơn {vnd(tong)} đ.</p>
    </section>
  );
}
