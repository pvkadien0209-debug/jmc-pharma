import { getDb } from "@/lib/mongodb";
import { vnd } from "@/lib/fmt";
import { kiemTra } from "@/lib/kiem-tra";
import SortTable from "@/components/crm/SortTable";
import BieuDo from "@/components/crm/BieuDo";
import { TieuDe, The, GiaiThich, KhoangNgay, docKhoang } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
const sumTk = (re: string, side: "co-no" | "no-co") => ({
  $sum: { $cond: [{ $and: [{ $regexMatch: { input: "$tk", regex: re } }, { $not: [{ $regexMatch: { input: "$tkDU", regex: "^911" } }] }] },
    side === "co-no" ? { $subtract: ["$co", "$no"] } : { $subtract: ["$no", "$co"] }, 0] } });
const ty = (v: number) => (Math.abs(v) >= 1e9 ? (v / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + " tỷ" : (v / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " triệu");
export default async function Overview({ searchParams }: { searchParams: Record<string, string> }) {
  const db = await getDb();
  const cuoi = (await db.collection("nkc").find({}, { projection: { thang: 1 } }).sort({ thang: -1 }).limit(1).toArray())[0]?.thang as string | undefined;
  const yy = (cuoi || new Date().toISOString()).slice(0, 4);
  const [tu, den] = docKhoang(searchParams, [`${yy}-01`, cuoi || `${yy}-12`]);
  const so = await db.collection("nkc").aggregate([{ $match: { ngay: { $gte: tu, $lte: den } } }, { $group: { _id: "$thang",
    dt: sumTk("^511", "co-no"), gv: sumTk("^632", "no-co"), bh: sumTk("^641", "no-co"), ql: sumTk("^642", "no-co"),
    hh: { $sum: { $cond: [{ $eq: ["$nhanCam", "hoa_hong"] }, "$no", 0] } } } }, { $sort: { _id: 1 } }]).toArray();
  const hd = await db.collection("hoa_don").aggregate([{ $match: { ngay: { $gte: tu, $lte: den }, loai: "BAN", biThayThe: { $ne: true } } },
    { $group: { _id: "$thang", v: { $sum: "$truocThue" }, n: { $sum: 1 } } }]).toArray();
  const hdM = new Map(hd.map((x) => [String(x._id), x.v as number]));
  const thang = Array.from(new Set(so.map((r) => String(r._id)).concat(Array.from(hdM.keys())))).sort();
  const soM = new Map(so.map((r) => [String(r._id), r]));
  const rows = thang.map((t) => { const r = soM.get(t) || { dt: 0, gv: 0, bh: 0, ql: 0, hh: 0 }; const h = hdM.get(t) || 0; const ch = r.dt - h;
    return { t, dt: r.dt, h, ch, gv: r.gv, lg: r.dt - r.gv, bh: r.bh, ql: r.ql, hh: r.hh, _x: `/crm/xem/thang?t=${t}`, _cls: Math.abs(ch) > 1000 ? "bg-red-50" : "" }; });
  const S = (k: keyof (typeof rows)[number]) => rows.reduce((s, r) => s + Number(r[k] || 0), 0);
  const kq = await kiemTra(db); const cao = kq.reduce((s, k) => s + k.dong.filter((d) => d.muc === "cao").length, 0);
  const pl = kq.filter((k) => k.nhom === "PHAP LY" && k.dong.some((d) => d.muc === "cao")).length;
  const cn = (await db.collection("cong_no").aggregate([{ $group: { _id: null, no: { $sum: "$no" }, co: { $sum: "$co" } } }]).toArray())[0];
  return (
    <section>
      <TieuDe ten="Tổng quan công ty" mo={`Bấm vào tháng hoặc con số trong bảng để xem chi tiết. Số liệu từ ${tu.split("-").reverse().join("/")} đến ${den.split("-").reverse().join("/")}.`} />
      <KhoangNgay tu={tu} den={den} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <The nhan="Doanh thu ghi sổ" giaTri={ty(S("dt"))} phu="theo sổ kế toán" mau="sky" />
        <The nhan="Doanh thu hóa đơn" giaTri={ty(S("h"))} phu="tổng hóa đơn bán ra" mau="sky" />
        <The nhan="Chênh lệch" giaTri={ty(S("ch"))} phu="sổ trừ hóa đơn, nên bằng 0" mau={Math.abs(S("ch")) > 1000 ? "red" : "green"} />
        <The nhan="Lãi gộp" giaTri={ty(S("lg"))} phu="doanh thu sổ trừ giá vốn" />
        <The nhan="Hoa hồng" giaTri={ty(S("hh"))} phu="dòng sổ ghi hoa hồng" mau={S("hh") ? "amber" : "slate"} href="/crm/quan-tri/kiem-tra#P1" />
        <The nhan="Cảnh báo mức cao" giaTri={String(cao)} phu={`${pl} cảnh báo pháp lý cao`} mau={cao ? "red" : "green"} href="/crm/quan-tri/kiem-tra" />
      </div>
      {cn && <p className="mb-3 text-sm text-slate-600">Khách nợ (phát sinh trong các kỳ đã nạp): bán chịu {vnd(cn.no)}, đã thu {vnd(cn.co)}. <a href="/crm/quan-tri/cong-no" className="text-sky-700 underline">Xem từng khách</a></p>}
      <div className="mb-5"><BieuDo ds={rows.map((r) => ({ nhan: r.t, a: r.dt, b: r.h }))} ten1="Doanh thu ghi sổ" ten2="Doanh thu hóa đơn" /></div>
      <GiaiThich>
        <p><b>Doanh thu ghi sổ</b>: tiền bán hàng kế toán ghi vào sổ (tài khoản 511), chưa có thuế VAT.</p>
        <p><b>Doanh thu hóa đơn</b>: cộng các hóa đơn bán ra trong tháng, chưa có thuế VAT, không tính hóa đơn đã bị thay thế.</p>
        <p><b>Bấm vào tháng hoặc con số</b> để mở cửa sổ chi tiết tháng: so với tháng trước, cùng kỳ năm trước, doanh thu từng khách, chi phí, hoa hồng.</p>
        <p><b>Chênh lệch</b>: hai số trên phải bằng nhau. Dòng tô đỏ là tháng bị lệch, xem lý do ở trang Cảnh báo.</p>
        <p><b>Giá vốn</b>: tiền mua vào của số hàng đã bán. <b>Chi phí bán hàng</b>: chi để bán được hàng. <b>Chi phí quản lý</b>: chi văn phòng, bộ máy. <a className="text-sky-700 underline" href="/crm/thuat-ngu">Thuật ngữ khác</a></p>
      </GiaiThich>
      <SortTable rows={rows} tong={{ dt: S("dt"), h: S("h"), ch: S("ch"), gv: S("gv"), lg: S("lg"), bh: S("bh"), ql: S("ql"), hh: S("hh") }} cols={[
        { k: "t", t: "Tháng", href: "_x" }, { k: "dt", t: "DT ghi sổ", so: true, href: "_x", giai: "Doanh thu ghi sổ (TK 511)" }, { k: "h", t: "DT hóa đơn", so: true, href: "_x" },
        { k: "ch", t: "Chênh lệch", so: true }, { k: "gv", t: "Giá vốn", so: true, an: "md" }, { k: "lg", t: "Lãi gộp", so: true, an: "md" },
        { k: "bh", t: "CP bán hàng", so: true, an: "lg" }, { k: "ql", t: "CP quản lý", so: true, an: "lg" }, { k: "hh", t: "Hoa hồng", so: true, href: "_x" }]} />
      <p className="mt-2 text-xs text-slate-500 md:hidden">Trên điện thoại ẩn bớt cột; xoay ngang hoặc mở máy tính để xem đủ.</p>
    </section>
  );
}
