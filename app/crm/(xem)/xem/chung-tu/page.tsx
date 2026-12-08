import { getDb } from "@/lib/mongodb";
import { kd } from "@/lib/fmt";
import { esc, tep } from "@/lib/chi-tiet";
import SortTable from "@/components/crm/SortTable";
export const dynamic = "force-dynamic";
// Mot chung tu: du cac dong No/Co, hoa don va giay to co cung so
export default async function ChungTu({ searchParams }: { searchParams: { ct?: string } }) {
  const ct = String(searchParams.ct || "").slice(0, 40); const db = await getDb();
  const dong = await db.collection("nkc").find({ soCT: ct }, { projection: { _id: 0, tim: 0 } }).sort({ ngay: 1, no: -1 }).toArray();
  const so = (ct.match(/\d{3,}/) || [""])[0].replace(/^0+/, "");
  const [hd, hs] = await Promise.all([
    so ? db.collection("hoa_don").find({ so: { $regex: `^0*${esc(so)}$` }, ngay: { $in: Array.from(new Set(dong.map((d) => d.ngay))) } }, { projection: { _id: 0, tim: 0 } }).toArray() : [],
    db.collection("ho_so").find({ tim: { $regex: esc(kd(ct)) } }, { projection: { _id: 0, duongDan: 1, ten: 1 } }).limit(50).toArray()]);
  const coTep = new Set((await db.collection("ho_so").find({ duongDan: { $in: hd.map((h) => String(h.tep || "")) } }, { projection: { duongDan: 1 } }).toArray()).map((x) => String(x.duongDan)));
  const no = dong.reduce((s, r) => s + r.no, 0), co = dong.reduce((s, r) => s + r.co, 0);
  return (
    <section>
      <div className="mb-1 text-xs uppercase tracking-wide text-slate-500">Chứng từ</div>
      <div className="flex flex-wrap items-start justify-between gap-2"><h1 className="font-display text-2xl font-extrabold text-slate-800">{ct}</h1>
        <a target="_top" href="/crm/quan-tri/so" className="rounded-full border border-slate-300 px-3 py-1 text-xs text-slate-600 hover:bg-slate-100">Xem tổng: toàn bộ sổ kế toán ↗</a></div>
      <p className="mt-1 text-sm text-slate-600">{dong[0]?.ngay?.split("-").reverse().join("/")} · {dong.length} dòng · Tổng Nợ {no.toLocaleString("vi-VN")} / tổng Có {co.toLocaleString("vi-VN")} {Math.abs(no - co) > 1000 ? <b className="text-red-600">(không cân)</b> : <span className="text-emerald-700">(cân)</span>}</p>
      <h2 className="mb-2 mt-5 font-display text-lg font-bold">Các dòng ghi sổ</h2>
      <SortTable rows={dong.map((r) => ({ dg: r.dienGiai, tk: r.tk, du: r.tkDU, no: r.no || null, co: r.co || null, _cls: r.nhanCam ? "bg-amber-50" : "" }))} tong={{ no, co }}
        cols={[{ k: "dg", t: "Nội dung" }, { k: "tk", t: "TK", giai: "Tài khoản" }, { k: "du", t: "TK ĐƯ", giai: "Tài khoản đối ứng" }, { k: "no", t: "Nợ", so: true }, { k: "co", t: "Có", so: true }]} />
      <p className="mt-1 text-xs text-slate-500">Nợ/Có là hai cột của sổ, không phải nợ nần. TK là mã ngăn sổ, xem trang Giải thích thuật ngữ.</p>
      <h2 className="mb-2 mt-5 font-display text-lg font-bold">Hóa đơn cùng số, cùng ngày</h2>
      <SortTable rows={hd.map((h) => ({ sh: `${h.kyHieu}-${h.so}`, dt: h.loai === "BAN" ? h.tenMua : h.tenBan, tt: h.truocThue, x: coTep.has(String(h.tep)) ? "Mở bản gốc" : "", _x: coTep.has(String(h.tep)) ? tep(String(h.tep)) : "",
        _k: h.loai === "BAN" ? `/crm/xem/khach-hang?k=${encodeURIComponent(String(h.mstMua || String(h.tenMua || "").toLowerCase()))}` : "" }))} rong="Không thấy hóa đơn nào cùng số và ngày."
        cols={[{ k: "sh", t: "Số HĐ" }, { k: "dt", t: "Đối tác", href: "_k" }, { k: "tt", t: "Trước thuế", so: true }, { k: "x", t: "Tệp", href: "_x" }]} />
      <h2 className="mb-2 mt-5 font-display text-lg font-bold">Giấy tờ có số {ct} trong tên</h2>
      <SortTable rows={hs.map((r) => ({ ten: r.ten, _t: tep(String(r.duongDan)) }))} rong="Không có tệp nào." cols={[{ k: "ten", t: "Tên tệp (bấm để mở)", href: "_t" }]} />
    </section>
  );
}
