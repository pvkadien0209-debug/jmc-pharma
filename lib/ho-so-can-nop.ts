import "server-only";
import type { Db } from "mongodb";
import { kyToKhai } from "@/lib/kiem-tra";
// API strict cua Atlas khong cho "distinct": gom bang aggregate
const khac = async (db: Db, ten: string, truong: string, loc: Record<string, unknown> = {}) =>
  (await db.collection(ten).aggregate([{ $match: loc }, { $group: { _id: "$" + truong } }]).toArray()).map((x) => x._id).filter((x) => x !== null && x !== undefined);
// Ho so ke toan can nop den hien tai (Dien 08/12/2026): moi thang / quy / nam can nhung tai lieu nao, da co chua, qua han chua.
// Muc dich: doc thuc ke toan dua tai lieu len Drive. Han nop noi bo: ngay HAN_THANG cua thang sau.
export const HAN_THANG = 10;
export const LOAI_THANG = [
  { ma: "hdBan", ten: "Hóa đơn bán ra (XML)", ghi: "tải XML + PDF từ cổng hóa đơn điện tử" },
  { ma: "hdMua", ten: "Hóa đơn mua vào", ghi: "XML + PDF hóa đơn đầu vào; tháng không mua gì thì ghi chú “không phát sinh”" },
  { ma: "nkc", ten: "Sổ nhật ký chung", ghi: "xuất từ MISA, đủ cả tháng" },
  { ma: "nganHang", ten: "Sao kê ngân hàng", ghi: "sao kê / sổ tiền gửi từng tài khoản" },
  { ma: "quy", ten: "Sổ quỹ tiền mặt", ghi: "sổ quỹ hoặc sổ nhật ký thu chi tiền mặt" },
  { ma: "banHangNV", ten: "Báo cáo bán hàng theo NV", ghi: "MISA: bán hàng theo nhân viên, khách hàng, mặt hàng" },
] as const;
export type MaLoai = (typeof LOAI_THANG)[number]["ma"];
const pad = (n: number) => String(n).padStart(2, "0");
const thangGiua = (a: string, b: string) => { const o: string[] = []; let [y, m] = a.split("-").map(Number); const [y2, m2] = b.split("-").map(Number);
  while ((y < y2 || (y === y2 && m <= m2)) && o.length < 240) { o.push(`${y}-${pad(m)}`); m++; if (m > 12) { m = 1; y++; } } return o; };
// doc thang tu ten tep: 202601, "2026 01-02", "T10+11.2026", "10.2026", "Q3.2026", "_2025.xlsx"
export function thangTuTen(ten: string): string[] {
  const s = ten.normalize("NFC"); let m: RegExpMatchArray | null; const o = new Set<string>();
  const them = (y: number, a: number, b = a) => { for (let i = a; i <= b && i <= 12; i++) if (i >= 1) o.add(`${y}-${pad(i)}`); };
  for (const x of Array.from(s.matchAll(/(20\d{2})(0[1-9]|1[0-2])(?!\d)/g))) them(+x[1], +x[2]);
  if ((m = s.match(/(20\d{2})[ _.-](0[1-9]|1[0-2])(?:-(0[1-9]|1[0-2]))?(?!\d)/))) them(+m[1], +m[2], m[3] ? +m[3] : +m[2]);
  if ((m = s.match(/(?:^|[^0-9])[Tt]?(\d{1,2})(?:\+(\d{1,2}))?\.(20\d{2})/))) them(+m[3], +m[1], m[2] ? +m[2] : +m[1]);
  if ((m = s.match(/Q([1-4])\.?(20\d{2})/i))) them(+m[2], +m[1] * 3 - 2, +m[1] * 3);
  if (!o.size && (m = s.match(/_(20\d{2})\.\w+$/))) them(+m[1], 1, 12);
  return Array.from(o);
}
export type O = { co: boolean; han: string; quaHan: number }; // quaHan: so ngay qua han (>0), 0 = chua den han
export type KetQuaHS = { thang: string[]; bang: Record<string, Record<MaLoai, O>>; quy: { ky: string; co: boolean; han: string; quaHan: number }[]; nam: { ky: string; co: boolean; han: string; quaHan: number }[];
  thieu: number; quaHan: number; homNay: string };
const soNgay = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400_000);
export async function hoSoCanNop(db: Db): Promise<KetQuaHS> {
  const homNay = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10); // gio VN
  const tNay = homNay.slice(0, 7); const [yN, mN] = tNay.split("-").map(Number); const tTruoc = mN === 1 ? `${yN - 1}-12` : `${yN}-${pad(mN - 1)}`;
  const C = (n: string) => db.collection(n);
  const [ban, mua, nkc, ctm, bhnv, hs, tk, bc] = await Promise.all([
    khac(db, "hoa_don", "thang", { loai: "BAN" }), khac(db, "hoa_don", "thang", { loai: "MUA" }), khac(db, "nkc", "thang"),
    C("chung_tu_misa").aggregate([{ $group: { _id: { n: "$nguon", t: "$thang" } } }]).toArray(),
    C("ban_hang_nv").aggregate([{ $group: { _id: "$ky", tu: { $first: "$tu" }, den: { $first: "$den" } } }]).toArray(),
    C("ho_so").find({ duongDan: { $regex: "05 NGAN HANG|02 HOA DON MUA VAO|So_nhat_ky_thu_tien_mat|QU[ỸY]_TM|ban_hang_theo_nhan_vien", $options: "i" } }, { projection: { duongDan: 1, ten: 1 } }).toArray(),
    C("to_khai").find({}, { projection: { kyKKhai: 1, kieuKy: 1 } }).toArray(), khac(db, "bctc", "nam"),
  ]);
  const S: Record<MaLoai, Set<string>> = { hdBan: new Set(ban.map(String)), hdMua: new Set(mua.map(String)), nkc: new Set(nkc.map(String)), nganHang: new Set(), quy: new Set(), banHangNV: new Set() };
  for (const x of ctm) { const n = x._id.n, t = String(x._id.t); if (n === "tien_gui") S.nganHang.add(t); if (n === "quy_tm") S.quy.add(t); }
  for (const k of bhnv) if (k.tu && k.den) thangGiua(String(k.tu).slice(0, 7), String(k.den).slice(0, 7)).forEach((t) => S.banHangNV.add(t));
  for (const h of hs) { const p = String(h.duongDan), ten = String(h.ten);
    if (/02 HOA DON MUA VAO[\\/](\d{4}-\d{2})/.test(p)) S.hdMua.add(p.match(/02 HOA DON MUA VAO[\\/](\d{4}-\d{2})/)![1]);
    else if (/05 NGAN HANG/i.test(p)) thangTuTen(ten).forEach((t) => S.nganHang.add(t));
    else if (/So_nhat_ky_thu_tien_mat|QU[ỸY]_TM/i.test(ten)) thangTuTen(ten).forEach((t) => S.quy.add(t));
    else if (/ban_hang_theo_nhan_vien/i.test(ten)) thangTuTen(ten).forEach((t) => S.banHangNV.add(t)); }
  const coDL = Array.from(new Set([...Array.from(S.hdBan), ...Array.from(S.nkc)])).filter((t) => /^\d{4}-\d{2}$/.test(t)).sort();
  const dau = coDL[0] || tTruoc;
  const thang = thangGiua(dau, tTruoc).reverse(); // moi nhat len tren; thang hien tai chua ket thuc nen chua tinh
  let thieu = 0, qh = 0; const bang: KetQuaHS["bang"] = {};
  for (const t of thang) { const [y, m] = t.split("-").map(Number); const han = m === 12 ? `${y + 1}-01-${pad(HAN_THANG)}` : `${y}-${pad(m + 1)}-${pad(HAN_THANG)}`;
    const q = Math.max(0, soNgay(han, homNay)); bang[t] = {} as Record<MaLoai, O>;
    for (const l of LOAI_THANG) { const co = S[l.ma].has(t); bang[t][l.ma] = { co, han, quaHan: co ? 0 : q }; if (!co) { thieu++; if (q > 0) qh++; } } }
  // to khai GTGT theo quy: han = ngay cuoi thang dau quy sau
  const tkKy = new Set(tk.map((x) => kyToKhai(x as never)).filter(Boolean) as string[]);
  const quyDs: KetQuaHS["quy"] = []; const yDau = Number(dau.slice(0, 4));
  for (let y = yDau; y <= yN; y++) for (let k = 1; k <= 4; k++) { const cuoi = `${y}-${pad(k * 3)}`; if (cuoi < dau || cuoi > tTruoc) continue;
    const yh = k === 4 ? y + 1 : y, mh = k === 4 ? 1 : k * 3 + 1; const han = `${yh}-${pad(mh)}-${pad(new Date(yh, mh, 0).getDate())}`;
    const ky = `${y}-Q${k}`, co = tkKy.has(ky); const q = co ? 0 : Math.max(0, soNgay(han, homNay)); quyDs.push({ ky, co, han, quaHan: q }); if (!co) { thieu++; if (q > 0) qh++; } }
  const namDs: KetQuaHS["nam"] = []; const bcS = new Set(bc.map(String));
  for (let y = yDau; y < yN; y++) { const han = `${y + 1}-03-31`, co = bcS.has(String(y)); const q = co ? 0 : Math.max(0, soNgay(han, homNay)); namDs.push({ ky: String(y), co, han, quaHan: q }); if (!co) { thieu++; if (q > 0) qh++; } }
  return { thang, bang, quy: quyDs.reverse(), nam: namDs.reverse(), thieu, quaHan: qh, homNay };
}
// noi dung tin nhan nhac ke toan (anh chep gui Zalo / mail)
export function tinNhac(k: KetQuaHS) {
  const d = (s: string) => s.split("-").reverse().join("/"); const L: string[] = [];
  for (const t of k.thang) { const thieu = LOAI_THANG.filter((l) => !k.bang[t][l.ma].co); if (!thieu.length) continue;
    const o = k.bang[t][thieu[0].ma]; L.push(`- Tháng ${Number(t.slice(5))}/${t.slice(0, 4)} (hạn ${d(o.han)}${o.quaHan ? `, đã quá ${o.quaHan} ngày` : ""}): ${thieu.map((l) => l.ten).join("; ")}`); }
  for (const q of k.quy.filter((x) => !x.co)) L.push(`- Tờ khai GTGT ${q.ky.replace("-", " ")} (hạn ${d(q.han)}${q.quaHan ? `, đã quá ${q.quaHan} ngày` : ""})`);
  for (const n of k.nam.filter((x) => !x.co)) L.push(`- Báo cáo tài chính năm ${n.ky} (hạn ${d(n.han)}${n.quaHan ? `, đã quá ${n.quaHan} ngày` : ""})`);
  if (!L.length) return "";
  return `Chào em, đến ngày ${d(k.homNay)} hồ sơ kế toán JMC trên Drive còn thiếu:\n${L.join("\n")}\nEm đưa giúp vào thư mục TAILIEUBANDAU trên Drive, xong nhắn anh. Cảm ơn em.`;
}
