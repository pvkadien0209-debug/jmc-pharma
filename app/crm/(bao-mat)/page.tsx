import { getDb } from "@/lib/mongodb";
import { danhSachNV, doanhSoKH, KHACH_LE } from "@/lib/ban-hang";
import { thangDangXem, lui, doi, docKy, thangTrongKy, tenThang } from "@/lib/thang";
import { hoSoCanNop } from "@/lib/ho-so-can-nop";
import { kiemTra } from "@/lib/kiem-tra";
import ChonThang from "@/components/crm/ChonThang";
import BieuDo from "@/components/crm/BieuDo";
import SortTable from "@/components/crm/SortTable";
import { The } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
// TRANG DIEU HANH THANG (Dien 08/12/2026): mo vao la thang gan nhat co so lieu; so voi thang truoc + cung ky; viec can chu y truoc, bang sau.
const ty = (v: number) => (Math.abs(v) >= 1e9 ? (v / 1e9).toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + " tỷ" : (v / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " triệu");
const mui = (p: number | null, nhan: string) => (p === null ? `${nhan}: –` : `${p >= 0 ? "▲" : "▼"} ${Math.abs(p)}% ${nhan}`);
export default async function DieuHanh({ searchParams }: { searchParams: Record<string, string> }) {
  const db = await getDb();
  const { gan, ds } = await thangDangXem(db);
  const k = docKy(searchParams, gan); const T = k, P = k.truoc, C = k.cungKy; // ky nay, ky truoc, cung ky nam truoc
  const trend = Array.from({ length: 12 }, (_, i) => lui(k.den.slice(0, 7), 11 - i));
  const hdKy = (a: { tu: string; den: string }) => db.collection("hoa_don").aggregate([{ $match: { loai: "BAN", biThayThe: { $ne: true }, ngay: { $gte: a.tu, $lte: a.den } } }, { $group: { _id: null, v: { $sum: "$truocThue" } } }]).toArray().then((r) => Number(r[0]?.v || 0));
  const soKy = (a: { tu: string; den: string }) => db.collection("nkc").aggregate([{ $match: { ngay: { $gte: a.tu, $lte: a.den }, tkDU: { $not: { $regex: "^911" } }, $or: [{ tk: { $regex: "^(511|632)" } }, { tk: { $regex: "^11[12]" }, tkDU: { $regex: "^131" } }] } },
    { $group: { _id: null, n: { $sum: 1 }, dt: { $sum: { $cond: [{ $regexMatch: { input: "$tk", regex: "^511" } }, { $subtract: ["$co", "$no"] }, 0] } }, gv: { $sum: { $cond: [{ $regexMatch: { input: "$tk", regex: "^632" } }, { $subtract: ["$no", "$co"] }, 0] } },
      thu: { $sum: { $cond: [{ $regexMatch: { input: "$tk", regex: "^11[12]" } }, "$no", 0] } } } }]).toArray().then((r) => ({ co: !!r[0]?.n, dt: Number(r[0]?.dt || 0), gv: Number(r[0]?.gv || 0), thu: Number(r[0]?.thu || 0) }));
  const [hT, hP, hC, sT, sP, sC, hdTr, kh, khTruoc, nv, ct, hs, kq, misa] = await Promise.all([hdKy(T), hdKy(P), hdKy(C), soKy(T), soKy(P), soKy(C),
    db.collection("hoa_don").aggregate([{ $match: { loai: "BAN", biThayThe: { $ne: true }, thang: { $in: [...trend, ...trend.map((x) => lui(x, 12))] } } }, { $group: { _id: "$thang", v: { $sum: "$truocThue" } } }]).toArray(),
    doanhSoKH(db, T.tu, T.den), doanhSoKH(db, P.tu, P.den), danhSachNV(db, true), db.collection("chi_tieu").find({ thang: { $in: thangTrongKy(T.tu, T.den) } }).toArray(),
    hoSoCanNop(db), kiemTra(db),
    db.collection("ban_hang_nv").aggregate([{ $group: { _id: null, den: { $max: "$den" } } }]).toArray(),
  ]);
  const H = new Map(hdTr.map((x) => [String(x._id), Number(x.v)])); const h = (x: string) => H.get(x) || 0;
  const lgT = sT.dt - sT.gv, lgP = sP.dt - sP.gv; const t = T.den.slice(0, 7);
  const q = `tu=${T.tu}&den=${T.den}`; const kyTruoc = P.nhan;
  // nhan vien
  const tenNV = new Map(nv.map((n) => [String(n._id), String(n.ten)])); const ctM = new Map<string, number>(); for (const c of ct) ctM.set(String(c.nv), (ctM.get(String(c.nv)) || 0) + Number(c.doanhSo || 0));
  const theoNV = (L: typeof kh) => { const m = new Map<string, number>(); for (const k of L) m.set(k.nv || "", (m.get(k.nv || "") || 0) + k.v); return m; };
  const nvNay = theoNV(kh), nvTruoc = theoNV(khTruoc);
  const maNV = Array.from(new Set([...Array.from(nvNay.keys()), ...Array.from(ctM.keys())]));
  const rowsNV = maNV.map((m) => { const v = nvNay.get(m) || 0, c = ctM.get(m) || 0; return { ten: m ? tenNV.get(m) || m : "Chưa gán nhân viên", v, so: (() => { const p = doi(v, nvTruoc.get(m) || 0); return p === null ? "–" : `${p >= 0 ? "▲" : "▼"} ${Math.abs(p)}%`; })(),
    pt: c ? Math.round((100 * v) / c) : null, _n: `/crm/xem/nhan-vien?nv=${encodeURIComponent(m)}&${q}`, _cls: !m ? "bg-amber-50" : c && v < c ? "bg-red-50" : "" }; }).sort((a, b) => b.v - a.v);
  // khach
  const truocM = new Map(khTruoc.map((k) => [String(k._id), k.v]));
  const top = kh.slice(0, 10).map((k) => { const p = doi(k.v, truocM.get(String(k._id)) || 0); return { ten: k.ten || KHACH_LE, v: k.v, so: p === null ? "kỳ trước không mua" : `${p >= 0 ? "▲" : "▼"} ${Math.abs(p)}%`, _q: `/crm/xem/khach-hang?k=${encodeURIComponent(String(k._id))}&${q}` }; });
  const nayS = new Set(kh.map((k) => String(k._id)));
  const vang = khTruoc.filter((k) => !nayS.has(String(k._id)) && k.ten !== KHACH_LE).slice(0, 5);
  const chuaGan = kh.filter((k) => !k.nv);
  const nvThieu = rowsNV.filter((r) => r.pt !== null && r.pt < 100);
  const lech = sT.co ? sT.dt - hT : 0;
  const cao = kq.reduce((s, k) => s + k.dong.filter((d) => d.muc === "cao").length, 0);
  const misaDen = String(misa[0]?.den || ""); const misaMoi = misaDen && misaDen.slice(0, 7) > gan;
  // viec can chu y
  const VIEC: { muc: "do" | "vang"; nd: string; href: string }[] = [];
  if (hs.quaHan) VIEC.push({ muc: "do", nd: `Kế toán còn thiếu ${hs.thieu} mục hồ sơ, ${hs.quaHan} mục đã quá hạn`, href: "/crm/quan-tri/ho-so-thieu" });
  else if (hs.thieu) VIEC.push({ muc: "vang", nd: `Kế toán còn thiếu ${hs.thieu} mục hồ sơ (chưa quá hạn)`, href: "/crm/quan-tri/ho-so-thieu" });
  if (vang.length) VIEC.push({ muc: "vang", nd: `${vang.length} khách có mua ${kyTruoc} nhưng kỳ này chưa mua: ${vang.map((k) => k.ten).slice(0, 3).join(", ")}${vang.length > 3 ? "…" : ""}`, href: `/crm/ban-hang/khach-hang` });
  if (nvThieu.length) VIEC.push({ muc: "do", nd: `${nvThieu.length} nhân viên chưa đạt chỉ tiêu: ${nvThieu.map((r) => `${r.ten} ${r.pt}%`).join(", ")}`, href: `/crm/ban-hang?${q}` });
  if (!ct.length) VIEC.push({ muc: "vang", nd: `Chưa đặt chỉ tiêu doanh số cho kỳ này`, href: `/crm/ban-hang/doi-sale?thang=${t}` });
  if (chuaGan.length) VIEC.push({ muc: "vang", nd: `${chuaGan.length} khách chưa gán nhân viên phụ trách (${ty(chuaGan.reduce((s, k) => s + k.v, 0))})`, href: "/crm/ban-hang/khach-hang" });
  if (Math.abs(lech) > 1000) VIEC.push({ muc: "do", nd: `Doanh thu ghi sổ lệch hóa đơn ${ty(lech)}`, href: "/crm/quan-tri/kiem-tra" });
  if (cao) VIEC.push({ muc: "do", nd: `${cao} cảnh báo mức cao (hồ sơ, sổ sách, pháp lý)`, href: "/crm/quan-tri/kiem-tra" });
  if (misaMoi) VIEC.push({ muc: "vang", nd: `Báo cáo MISA đã có đến ${misaDen.split("-").reverse().join("/")} nhưng chưa có hóa đơn XML các tháng sau ${tenThang(gan)}`, href: "/crm/ban-hang/theo-nv-misa" });
  const coHD = hT > 0 || sT.co;
  return (
    <section>
      <ChonThang k={k} gan={gan} co={ds} />
      {!coHD && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{k.nhan} chưa có hóa đơn và sổ sách. <a className="underline" href="/crm/quan-tri/ho-so-thieu">Xem hồ sơ còn thiếu</a>.</p>}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <The nhan="Doanh thu" giaTri={ty(hT)} phu={`${mui(doi(hT, hP), "so " + kyTruoc)} · ${mui(doi(hT, hC), "cùng kỳ")}`} mau="sky" href={k.kieu === "thang" ? `/crm/xem/thang?t=${t}` : `/crm/ban-hang?${q}`} goi="Chi tiết →" popup={k.kieu === "thang"} />
        <The nhan="Lãi gộp" giaTri={sT.co ? ty(lgT) : "chưa có sổ"} phu={sT.co && sT.dt ? `${Math.round((100 * lgT) / sT.dt)}% doanh thu · ${mui(doi(lgT, lgP), "so kỳ trước")}` : "cần sổ kế toán kỳ này"} />
        <The nhan="Tiền khách trả" giaTri={sT.co ? ty(sT.thu) : "chưa có sổ"} phu={sT.co ? mui(doi(sT.thu, sP.thu), "so kỳ trước") : ""} href="/crm/quan-tri/cong-no" goi="Khách còn nợ →" />
        <The nhan="Khách mua" giaTri={String(kh.length)} phu={`${kh.filter((x) => !truocM.has(String(x._id))).length} khách kỳ trước không mua`} href={`/crm/ban-hang?${q}#ds-khach`} goi="Danh sách khách →" />
        <The nhan="Hồ sơ kế toán" giaTri={hs.thieu ? `thiếu ${hs.thieu}` : "đủ"} phu={hs.quaHan ? `${hs.quaHan} mục quá hạn` : "chưa có mục quá hạn"} mau={hs.quaHan ? "red" : hs.thieu ? "amber" : "green"} href="/crm/quan-tri/ho-so-thieu" goi="Nhắc kế toán →" />
      </div>
      <h2 className="mb-2 font-display text-lg font-bold text-slate-800">Cần anh chị chú ý</h2>
      {VIEC.length ? <ul className="mb-6 space-y-1.5">{VIEC.map((v, i) => <li key={i}><a href={v.href} className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm hover:shadow-sm ${v.muc === "do" ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
        <span>{v.muc === "do" ? "●" : "○"}</span><span className="flex-1">{v.nd}</span><span className="text-xs opacity-70">xem →</span></a></li>)}</ul>
        : <p className="mb-6 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Không có việc nào cần chú ý trong kỳ này.</p>}
      <div className="-mt-4 mb-6 flex flex-wrap gap-2 text-xs"><a href="/crm/quan-tri/ho-so-thieu" className="rounded-full border border-slate-300 bg-white px-3 py-1 text-slate-600 hover:bg-slate-100">Kế toán cần nộp hồ sơ gì →</a>
        <a href="/crm/quan-tri/quy-trinh" className="rounded-full border border-slate-300 bg-white px-3 py-1 text-slate-600 hover:bg-slate-100">Quy trình bán hàng, điểm hở, dữ liệu cần nhập →</a></div>
      <div className="mb-6 grid gap-5 xl:grid-cols-2">
        <div><h2 className="mb-2 font-display text-lg font-bold text-slate-800">Nhân viên · {k.nhan}</h2>
          <SortTable rows={rowsNV} rong="Kỳ này chưa có doanh số." cols={[{ k: "ten", t: "Nhân viên", href: "_n", popup: true }, { k: "v", t: "Doanh thu", so: true }, { k: "so", t: "So kỳ trước", an: "md" }, { k: "pt", t: "% chỉ tiêu", so: true }]} /></div>
        <div><h2 className="mb-2 font-display text-lg font-bold text-slate-800">10 khách mua nhiều nhất</h2>
          <SortTable rows={top} rong="Kỳ này chưa có khách mua." cols={[{ k: "ten", t: "Khách hàng", href: "_q", popup: true }, { k: "v", t: "Doanh thu", so: true }, { k: "so", t: "So kỳ trước" }]} /></div>
      </div>
      <h2 className="mb-2 font-display text-lg font-bold text-slate-800">12 tháng gần nhất so với cùng kỳ năm trước</h2>
      <BieuDo ds={trend.map((x) => ({ nhan: x, a: h(x), b: h(lui(x, 12)) }))} ten1="Doanh thu hóa đơn" ten2="Cùng tháng năm trước" />
    </section>
  );
}
