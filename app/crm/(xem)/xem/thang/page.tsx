import { getDb } from "@/lib/mongodb";
import { safe } from "@/lib/fmt";
import { khoaKH, KHACH_LE } from "@/lib/ban-hang";
import SortTable from "@/components/crm/SortTable";
import BieuDo from "@/components/crm/BieuDo";
import { The } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
const ty = (v: number) => (Math.abs(v) >= 1e9 ? (v / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + " tỷ" : (v / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + " triệu");
const lui = (t: string, n: number) => { let [y, m] = t.split("-").map(Number); m -= n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return `${y}-${String(m).padStart(2, "0")}`; };
const pt = (a: number, b: number) => (b ? `${a >= b ? "+" : ""}${Math.round((100 * (a - b)) / Math.abs(b))}%` : "–");
const H = ({ t, n }: { t: string; n?: number }) => <h2 className="mb-2 mt-6 font-display text-lg font-bold text-slate-800">{t}{n !== undefined && <span className="ml-1 text-sm font-normal text-slate-500">({n})</span>}</h2>;
// Dao sau mot thang: so sanh thang truoc, cung ky nam truoc; doanh thu theo khach; chi phi theo noi dung; hoa hong
export default async function Thang({ searchParams }: { searchParams: { t?: string } }) {
  const t = safe(searchParams.t, /^\d{4}-\d{2}$/, new Date().toISOString().slice(0, 7)); const db = await getDb();
  const ky = [t, lui(t, 1), lui(t, 12)];
  const tk = await db.collection("nkc").aggregate([{ $match: { thang: { $in: ky }, tkDU: { $not: { $regex: "^911" } } } },
    { $group: { _id: { t: "$thang", tk: { $substrCP: ["$tk", 0, 3] } }, no: { $sum: "$no" }, co: { $sum: "$co" } } }]).toArray();
  const g = (th: string, ma: string) => { const r = tk.find((x) => x._id.t === th && x._id.tk === ma); return r ? (ma === "511" ? r.co - r.no : r.no - r.co) : 0; };
  const hdT = await db.collection("hoa_don").aggregate([{ $match: { thang: { $in: ky }, loai: "BAN", biThayThe: { $ne: true } } }, { $group: { _id: "$thang", v: { $sum: "$truocThue" } } }]).toArray();
  const hv = (th: string) => Number(hdT.find((x) => x._id === th)?.v || 0);
  const chiTieu = [["511", "Doanh thu ghi sổ"], ["632", "Giá vốn"], ["641", "Chi phí bán hàng"], ["642", "Chi phí quản lý"]] as const;
  const ss = [...chiTieu.map(([ma, l]) => ({ l, a: g(t, ma), b: g(ky[1], ma), c: g(ky[2], ma) })), { l: "Doanh thu hóa đơn", a: hv(t), b: hv(ky[1]), c: hv(ky[2]) },
    { l: "Lãi gộp (doanh thu sổ − giá vốn)", a: g(t, "511") - g(t, "632"), b: g(ky[1], "511") - g(ky[1], "632"), c: g(ky[2], "511") - g(ky[2], "632") }]
    .map((r) => ({ ...r, sb: pt(r.a, r.b), sc: pt(r.a, r.c) }));
  const kh = await db.collection("hoa_don").aggregate([{ $match: { thang: t, loai: "BAN", biThayThe: { $ne: true } } },
    { $group: { _id: khoaKH, ten: { $last: "$tenMua" }, v: { $sum: "$truocThue" }, n: { $sum: 1 } } }, { $sort: { v: -1 } }]).toArray();
  const cp = await db.collection("nkc").aggregate([{ $match: { thang: t, tk: { $regex: "^(632|641|642|811)" }, no: { $gt: 0 } } },
    { $group: { _id: "$dienGiai", tk: { $first: "$tk" }, v: { $sum: "$no" }, n: { $sum: 1 }, ct: { $first: "$soCT" } } }, { $sort: { v: -1 } }, { $limit: 200 }]).toArray();
  const hh = await db.collection("nkc").find({ thang: t, nhanCam: "hoa_hong", no: { $gt: 0 } }, { projection: { _id: 0, tim: 0 } }).toArray();
  const nam = Number(t.slice(0, 4));
  const theoThang = await db.collection("hoa_don").aggregate([{ $match: { nam: { $in: [String(nam), String(nam - 1)] }, loai: "BAN", biThayThe: { $ne: true } } },
    { $group: { _id: "$thang", v: { $sum: "$truocThue" } } }]).toArray(); const tm = new Map(theoThang.map((x) => [String(x._id), Number(x.v)]));
  const bd = Array.from({ length: 12 }, (_, i) => { const m = String(i + 1).padStart(2, "0"); return { nhan: `T${i + 1}`, a: tm.get(`${nam}-${m}`) || 0, b: tm.get(`${nam - 1}-${m}`) || 0 }; });
  const tenT = (x: string) => `${x.slice(5)}/${x.slice(0, 4)}`;
  const NHOM: Record<string, string> = { "632": "Giá vốn", "641": "Bán hàng", "642": "Quản lý", "811": "Khác" };
  return (
    <section>
      <div className="mb-1 text-xs uppercase tracking-wide text-slate-500">Chi tiết tháng</div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2"><a href={`?t=${lui(t, 1)}`} className="rounded border border-slate-300 px-2 py-1 text-sm">← {tenT(lui(t, 1))}</a>
          <h1 className="font-display text-2xl font-extrabold text-slate-800">Tháng {tenT(t)}</h1><a href={`?t=${lui(t, -1)}`} className="rounded border border-slate-300 px-2 py-1 text-sm">{tenT(lui(t, -1))} →</a></div>
        <a target="_top" href="/crm/quan-tri" className="rounded-full border border-slate-300 px-3 py-1 text-xs text-slate-600 hover:bg-slate-100">Xem tổng: tổng quan mọi tháng ↗</a></div>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <The nhan="Doanh thu ghi sổ" giaTri={ty(ss[0].a)} phu={`so tháng trước ${ss[0].sb}`} mau="sky" />
        <The nhan="Doanh thu hóa đơn" giaTri={ty(ss[4].a)} phu={`chênh với sổ ${ty(ss[0].a - ss[4].a)}`} mau={Math.abs(ss[0].a - ss[4].a) > 1000 ? "red" : "green"} />
        <The nhan="Lãi gộp" giaTri={ty(ss[5].a)} phu={`so cùng kỳ năm trước ${ss[5].sc}`} />
        <The nhan="Hoa hồng" giaTri={ty(hh.reduce((s, r) => s + r.no, 0))} phu={`${hh.length} dòng sổ`} mau={hh.length ? "amber" : "slate"} />
      </div>
      <H t="So sánh với tháng trước và cùng kỳ năm trước" />
      <SortTable rows={ss} cols={[{ k: "l", t: "Chỉ tiêu" }, { k: "a", t: tenT(t), so: true }, { k: "b", t: tenT(ky[1]), so: true, an: "md" }, { k: "sb", t: "So tháng trước" }, { k: "c", t: tenT(ky[2]), so: true, an: "md" }, { k: "sc", t: "So cùng kỳ" }]} />
      <H t={`Doanh số hóa đơn từng tháng: ${nam} so với ${nam - 1}`} />
      <BieuDo ds={bd} ten1={String(nam)} ten2={String(nam - 1)} />
      <H t="Doanh thu theo khách hàng (bấm tên để xem khách)" n={kh.length} />
      <SortTable rows={kh.map((k) => ({ ten: k.ten || KHACH_LE, n: k.n, v: k.v, _k: `/crm/xem/khach-hang?k=${encodeURIComponent(String(k._id ?? ""))}&tu=${t}&den=${t}` }))}
        cols={[{ k: "ten", t: "Khách hàng", href: "_k", popup: true }, { k: "n", t: "Số HĐ", so: true }, { k: "v", t: "Doanh số", so: true }]} />
      <H t="Chi phí trong tháng, gom theo nội dung (bấm để xem chứng từ)" n={cp.length} />
      <SortTable rows={cp.map((r) => ({ dg: r._id || "(trống)", tk: NHOM[String(r.tk).slice(0, 3)] || r.tk, n: r.n, v: r.v, _ct: `/crm/xem/chung-tu?ct=${encodeURIComponent(r.ct)}` }))}
        cols={[{ k: "dg", t: "Nội dung chi", href: "_ct" }, { k: "tk", t: "Nhóm" }, { k: "n", t: "Số lần", so: true, an: "md" }, { k: "v", t: "Số tiền", so: true }]} />
      {hh.length > 0 && <><H t="Dòng sổ ghi hoa hồng" n={hh.length} />
        <SortTable rows={hh.map((r) => ({ ngay: r.ngay, dg: r.dienGiai, v: r.no, ct: r.soCT, _ct: `/crm/xem/chung-tu?ct=${encodeURIComponent(r.soCT)}`, _cls: "bg-amber-50" }))}
          cols={[{ k: "ngay", t: "Ngày" }, { k: "dg", t: "Nội dung" }, { k: "ct", t: "Số CT", href: "_ct" }, { k: "v", t: "Số tiền", so: true }]} /></>}
    </section>
  );
}
