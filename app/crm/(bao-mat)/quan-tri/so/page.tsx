import { getCollection } from "@/lib/mongodb";
import { vnd, safe, timRe } from "@/lib/fmt";
import SortTable from "@/components/crm/SortTable";
import { TieuDe, GiaiThich, KhoangNgay, docKhoang } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
const LIM = 3000;
const TK = [["", "Tất cả tài khoản"], ["511", "511 Doanh thu"], ["632", "632 Giá vốn"], ["641", "641 Chi phí bán hàng"], ["642", "642 Chi phí quản lý"], ["111", "111 Tiền mặt"], ["112", "112 Ngân hàng"],
  ["131", "131 Khách còn nợ"], ["331", "331 Nợ nhà cung cấp"], ["334", "334 Lương"], ["3388", "3388 Phải trả khác, vay"], ["341", "341 Vay"], ["156", "156 Hàng tồn kho"]];
export default async function So({ searchParams: sp }: { searchParams: Record<string, string> }) {
  const col = await getCollection("nkc");
  const cuoi = ((await col.find({}, { projection: { thang: 1 } }).sort({ thang: -1 }).limit(1).toArray())[0]?.thang as string) || new Date().toISOString().slice(0, 7);
  const tk = safe(sp.tk, /^\d{1,6}$/), nhan = safe(sp.nhan, /^(hoa_hong|luong)$/), ct = (sp.ct || "").slice(0, 40), q = (sp.q || "").trim();
  // link cu ?thang=2025 hoac 2025-03 van dung duoc
  const th = safe(sp.thang, /^\d{4}(-\d{2})?$/); const mac: [string, string] = th ? (th.length === 4 ? [`${th}-01`, `${th}-12`] : [th, th]) : [cuoi, cuoi];
  const [tu, den] = ct ? ["2000-01-01", "2099-12-31"] : docKhoang(sp, mac);
  const f: Record<string, unknown> = { ngay: { $gte: tu, $lte: den } };
  if (tk) f.tk = { $regex: "^" + tk }; if (nhan) f.nhanCam = nhan; if (ct) f.soCT = ct; if (q) f.tim = { $regex: timRe(q) };
  const ds = await col.find(f, { projection: { _id: 0, tim: 0 } }).sort({ ngay: 1, soCT: 1 }).limit(LIM).toArray();
  const no = ds.reduce((s, r) => s + r.no, 0), co = ds.reduce((s, r) => s + r.co, 0);
  const rows = ds.map((r) => ({ ngay: r.ngay, ct: r.soCT, dg: r.dienGiai + (r.nhanCam ? (r.nhanCam === "hoa_hong" ? "  [hoa hồng]" : "  [lương]") : ""), tk: r.tk, du: r.tkDU, no: r.no || null, co: r.co || null,
    _ct: `/crm/xem/chung-tu?ct=${encodeURIComponent(r.soCT)}`, _cls: r.nhanCam ? "bg-amber-50" : "" }));
  const sel = "rounded border border-slate-300 px-2 py-1 text-sm text-slate-800";
  return (
    <section>
      <TieuDe ten={ct ? `Chứng từ ${ct}` : "Sổ kế toán (Nhật ký chung)"} mo="Mọi khoản tiền ra vào công ty ghi theo ngày, xuất từ MISA." />
      {ct ? <a href="/crm/quan-tri/so" className="mb-3 inline-block text-sm text-sky-700 underline">← Quay lại sổ</a> :
      <KhoangNgay tu={tu} den={den} them={<>
        <label className="flex flex-col text-xs text-slate-500">Tài khoản<select name="tk" defaultValue={tk} className={sel}>{TK.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="flex flex-col text-xs text-slate-500">Loại<select name="nhan" defaultValue={nhan} className={sel}><option value="">Tất cả</option><option value="hoa_hong">Hoa hồng</option><option value="luong">Lương</option></select></label>
        <label className="flex flex-col text-xs text-slate-500">Tìm nội dung<input name="q" defaultValue={q} placeholder="vd: vinmec, tạm ứng" className={`w-40 ${sel}`} /></label></>} />}
      <p className="mb-3 text-sm text-slate-700"><b>{ds.length}</b> dòng{ds.length === LIM ? ` (chỉ hiện ${LIM}, lọc hẹp hơn)` : ""}. Tổng Nợ <b>{vnd(no)}</b>, tổng Có <b>{vnd(co)}</b>.</p>
      <GiaiThich><p>Mỗi nghiệp vụ ghi ít nhất 2 dòng: một bên <b>Nợ</b>, một bên <b>Có</b> (không mang nghĩa nợ nần). Với tiền: Nợ là tiền vào, Có là tiền ra. Với doanh thu 511: Có là doanh thu tăng.</p>
        <p><b>TK</b> là mã tài khoản (ngăn sổ), <b>TK ĐƯ</b> là tài khoản ở phía bên kia. Bấm số chứng từ để mở cửa sổ xem đủ các dòng, hóa đơn và giấy tờ kèm theo. Dòng tô vàng là hoa hồng hoặc lương. <a className="text-sky-700 underline" href="/crm/thuat-ngu">Xem thuật ngữ</a></p></GiaiThich>
      <SortTable rows={rows} cols={[{ k: "ngay", t: "Ngày" }, { k: "ct", t: "Số CT", href: "_ct", an: "md" }, { k: "dg", t: "Nội dung" }, { k: "tk", t: "TK", giai: "Tài khoản" }, { k: "du", t: "TK ĐƯ", giai: "Tài khoản đối ứng", an: "md" },
        { k: "no", t: "Nợ", so: true }, { k: "co", t: "Có", so: true }]} />
    </section>
  );
}
