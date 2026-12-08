import { getDb } from "@/lib/mongodb";
import { timRe } from "@/lib/fmt";
import { tep } from "@/lib/chi-tiet";
import SortTable from "@/components/crm/SortTable";
import OTim from "@/components/crm/OTim";
import { TieuDe, GiaiThich } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
const LIM = 300;
const ngayOk = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "");
export default async function TraCuu({ searchParams: sp }: { searchParams: Record<string, string> }) {
  const q = (sp.q || "").trim(); const tu = ngayOk(sp.tu), den = ngayOk(sp.den);
  const ok = q.replace(/\s/g, "").length >= 2;
  const db = await getDb();
  const top = (c: string, field: string, m: object) => db.collection(c).aggregate([{ $match: m }, { $group: { _id: `$${field}`, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 40 }]).toArray().then((a) => a.map((x) => String(x._id || "")).filter(Boolean));
  const [kh, ncc, nv, hd] = await Promise.all([top("hoa_don", "tenMua", { loai: "BAN" }), top("hoa_don", "tenBan", { loai: "MUA" }),
    db.collection("nhan_vien_sale").find({}, { projection: { ten: 1 } }).toArray().then((a) => a.map((x) => String(x.ten))),
    db.collection("ho_so").find({ nhom: { $regex: "^02" } }, { projection: { ten: 1 } }).limit(80).toArray().then((a) => a.map((x) => String(x.ten).replace(/\.[a-z0-9]+$/i, "")))]);
  const goiY = [{ ten: "Khách hàng", ds: kh }, { ten: "Nhà cung cấp", ds: ncc }, { ten: "Nhân viên kinh doanh", ds: nv }, { ten: "Hợp đồng", ds: hd },
    { ten: "Từ khóa thường dùng", ds: ["hoa hồng", "tạm ứng", "lương", "vay", "chiết khấu", "NS-HDLD", "HD-BAN"] }];
  const f = ok ? { tim: { $regex: timRe(q) } } : null;
  const nf = tu || den ? { ngay: { ...(tu ? { $gte: tu } : {}), ...(den ? { $lte: den } : {}) } } : {};
  const [hs, hdn, nkc, cn] = f ? await Promise.all([
    db.collection("ho_so").find(f, { projection: { _id: 0, tim: 0 } }).sort({ duongDan: 1 }).limit(LIM).toArray(),
    db.collection("hoa_don").find({ ...f, ...nf }, { projection: { _id: 0, tim: 0 } }).sort({ ngay: -1 }).limit(LIM).toArray(),
    db.collection("nkc").find({ ...f, ...nf }, { projection: { _id: 0, tim: 0 } }).sort({ ngay: -1 }).limit(LIM).toArray(),
    db.collection("cong_no").find({ ...f, ...nf }, { projection: { _id: 0, tim: 0 } }).sort({ ngay: -1 }).limit(LIM).toArray(),
  ]) : [[], [], [], []];
  const coTep = new Set((await db.collection("ho_so").find({ duongDan: { $in: hdn.map((r) => String(r.tep || "")).filter(Boolean) } }, { projection: { duongDan: 1 } }).toArray()).map((x) => String(x.duongDan)));
  const H = ({ t, n }: { t: string; n: number }) => <h2 className="mb-2 mt-6 font-display text-lg font-bold text-slate-800">{t} <span className="text-sm font-normal text-slate-500">({n}{n === LIM ? "+, chỉ hiện " + LIM + ", gõ cụ thể hơn" : ""})</span></h2>;
  const inp = "rounded border border-slate-300 px-2 py-1 text-sm text-slate-800";
  return (
    <section>
      <TieuDe ten="Tra cứu toàn bộ hồ sơ" mo="Gõ một tên hoặc một số để thấy mọi giấy tờ, hóa đơn, dòng sổ, công nợ liên quan." />
      <form className="mb-2 space-y-2 rounded-xl bg-white p-3 shadow-sm">
        <OTim q={q} goiY={goiY} />
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col text-xs text-slate-500">Từ ngày<input type="date" name="tu" defaultValue={tu} className={inp} /></label>
          <label className="flex flex-col text-xs text-slate-500">Đến ngày<input type="date" name="den" defaultValue={den} className={inp} /></label>
          <span className="pb-1 text-xs text-slate-500">để trống là mọi thời gian (áp dụng cho hóa đơn, sổ, công nợ)</span>
        </div>
      </form>
      <GiaiThich nhan="Mẹo tìm"><p>Gõ có dấu hay không dấu đều được. Gõ nhiều từ thì kết quả phải có đủ các từ, ví dụ “vinmec 2025”. Có thể gõ mã số thuế, số hóa đơn, số hợp đồng.</p>
        <p>Web chỉ lưu số và chữ, không lưu tệp. Bấm tên tệp để mở trên Google Drive; ai chưa có quyền trên Drive thì bấm "Yêu cầu quyền truy cập" để người quản trị duyệt. Giấy tờ tìm theo tên tệp; tệp đã đặt tên chuẩn thì dễ tìm hơn. Sổ MISA không có mã khách nên phần sổ khớp theo chữ, có thể sót hoặc lẫn.</p></GiaiThich>
      {ok && <>
        <H t="Giấy tờ trong hồ sơ" n={hs.length} />
        <SortTable rows={hs.map((r) => ({ ten: r.ten, dd: "CHUAN-HOA\\" + r.duongDan, kb: r.kb, _t: tep(String(r.duongDan)) }))} rong="Không có tệp nào khớp." cols={[{ k: "ten", t: "Tên tệp (bấm mở trên Drive)", href: "_t" }, { k: "dd", t: "Vị trí trong hồ sơ", an: "md" }, { k: "kb", t: "KB", so: true, an: "md" }]} />
        <H t="Hóa đơn" n={hdn.length} />
        <SortTable rows={hdn.map((r) => ({ ngay: r.ngay, loai: r.loai === "BAN" ? "Bán ra" : "Mua vào", sh: `${r.kyHieu}-${r.so}`, dt: r.loai === "BAN" ? r.tenMua : r.tenBan, tt: r.truocThue, _k: r.loai === "BAN" ? `/crm/xem/khach-hang?k=${encodeURIComponent(String(r.mstMua || String(r.tenMua || "").toLowerCase()))}` : "", x: coTep.has(String(r.tep)) ? "Mở" : "", _x: coTep.has(String(r.tep)) ? tep(String(r.tep)) : "", _cls: r.biThayThe ? "text-slate-400 line-through" : "" }))}
          rong="Không có hóa đơn nào khớp." cols={[{ k: "ngay", t: "Ngày" }, { k: "dt", t: "Đối tác", href: "_k" }, { k: "loai", t: "Loại", an: "md" }, { k: "sh", t: "Số HĐ", an: "md" }, { k: "tt", t: "Trước thuế", so: true }, { k: "x", t: "Tệp", href: "_x" }]} />
        <H t="Sổ kế toán" n={nkc.length} />
        <SortTable rows={nkc.map((r) => ({ ngay: r.ngay, ct: r.soCT, dg: r.dienGiai, tk: `${r.tk}/${r.tkDU}`, st: r.no || r.co, _ct: `/crm/xem/chung-tu?ct=${encodeURIComponent(r.soCT)}`, _cls: r.nhanCam ? "bg-amber-50" : "" }))}
          rong="Không có dòng sổ nào khớp." cols={[{ k: "ngay", t: "Ngày" }, { k: "dg", t: "Nội dung" }, { k: "ct", t: "Số CT", href: "_ct", an: "md" }, { k: "tk", t: "TK/ĐƯ", an: "md" }, { k: "st", t: "Số tiền", so: true }]} />
        <H t="Công nợ khách hàng" n={cn.length} />
        <SortTable rows={cn.map((r) => ({ ngay: r.ngay, kh: r.khachHang, ct: r.soCT, dg: r.dienGiai, no: r.no || null, co: r.co || null }))} rong="Không có công nợ nào khớp."
          cols={[{ k: "ngay", t: "Ngày" }, { k: "kh", t: "Khách hàng" }, { k: "dg", t: "Nội dung", an: "md" }, { k: "ct", t: "Số CT", an: "lg" }, { k: "no", t: "Bán chịu", so: true }, { k: "co", t: "Đã thu", so: true }]} />
      </>}
    </section>
  );
}
