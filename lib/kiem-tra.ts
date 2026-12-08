import "server-only";
import type { Db } from "mongodb";
import { kd } from "@/lib/fmt";
import { phapLy } from "@/lib/phap-ly";

// Moi phep kiem tra tra ve danh sach dong; dong co the kem link de xem chi tiet.
export type Dong = { noiDung: string; chiTiet?: string; link?: string; muc?: "cao" | "tb" | "thap" };
export type KetQua = { ma: string; nhom: "THIEU" | "MAU THUAN" | "RUI RO" | "PHAP LY"; ten: string; giaiThich: string; dong: Dong[]; canCu?: string; cachGiam?: string };

const LECH = 1000; // dong: bo qua chenh lech lam tron
const fmt = (n: number) => Math.round(n).toLocaleString("vi-VN");
const thangGiua = (a: string, b: string) => { const out: string[] = []; let [y, m] = a.split("-").map(Number); const [y2, m2] = b.split("-").map(Number);
  while (y < y2 || (y === y2 && m <= m2)) { out.push(`${y}-${String(m).padStart(2, "0")}`); m++; if (m > 12) { m = 1; y++; } } return out; };
const quy = (thang: string) => `${thang.slice(0, 4)}-Q${Math.ceil(Number(thang.slice(5, 7)) / 3)}`;
// ky to khai: kieuKy Q -> "1/2025" la quy; M -> "01/2025" la thang
export function kyToKhai(t: { kyKKhai?: string; kieuKy?: string }) {
  const m = String(t.kyKKhai || "").match(/^(\d{1,2})\/(\d{4})$/); if (!m) return null;
  const laQuy = t.kieuKy ? t.kieuKy.toUpperCase() === "Q" : !m[1].startsWith("0") && Number(m[1]) <= 4;
  return laQuy ? `${m[2]}-Q${Number(m[1])}` : `${m[2]}-${m[1].padStart(2, "0")}`;
}
export const TU_CHUNG = new Set("cong ty co phan tnhh trach nhiem huu han mot thanh vien mtv chi nhanh benh vien da khoa quoc te thuong mai dich vu duoc pham thiet bi y te va tp ho chi minh ha noi viet nam".split(" "));

export async function kiemTra(db: Db): Promise<KetQua[]> {
  const C = (n: string) => db.collection(n);
  const kq: KetQua[] = [];

  // ---- du lieu nen
  const hdBan = await C("hoa_don").aggregate([{ $match: { loai: "BAN", biThayThe: { $ne: true } } },
    { $group: { _id: "$thang", v: { $sum: "$truocThue" }, n: { $sum: 1 } } }]).toArray();
  const hdM = new Map(hdBan.map((x) => [String(x._id), x.v as number]));
  const soM = new Map((await C("nkc").aggregate([{ $match: { tk: { $regex: "^511" }, tkDU: { $not: { $regex: "^911" } } } },
    { $group: { _id: "$thang", v: { $sum: { $subtract: ["$co", "$no"] } } } }]).toArray()).map((x) => [String(x._id), x.v as number]));
  const thangNKC = new Set((await C("nkc").aggregate([{ $group: { _id: "$thang" } }]).toArray()).map((x) => String(x._id)));
  const tatCaThang = Array.from(new Set(Array.from(hdM.keys()).concat(Array.from(thangNKC)))).filter((t) => /^\d{4}-\d{2}$/.test(t)).sort();

  // A1 thang thieu so NKC
  if (tatCaThang.length) {
    const ds = thangGiua(tatCaThang[0], tatCaThang[tatCaThang.length - 1]).filter((t) => !thangNKC.has(t));
    kq.push({ ma: "A1", nhom: "THIEU", ten: "Tháng chưa có sổ kế toán", giaiThich: "Tháng này có bán hàng (có hóa đơn) hoặc nằm giữa các tháng đã có sổ, nhưng chưa thấy sổ kế toán. Cần kế toán xuất sổ tháng đó từ MISA đưa lên Drive.",
      dong: ds.map((t) => ({ noiDung: t, chiTiet: hdM.has(t) ? `có hóa đơn bán ${fmt(hdM.get(t)!)}` : "", link: `/crm/quan-tri/hoa-don?thang=${t}`, muc: hdM.has(t) ? "cao" : "tb" })) });
  }

  // A2 ky chua co to khai GTGT
  const tk = await C("to_khai").find({}, { projection: { kyKKhai: 1, kieuKy: 1, soLan: 1, chiTieu: 1 } }).toArray();
  const tkKy = new Map<string, { ct34: number; soLan: number }>();
  for (const t of tk) { const k = kyToKhai(t as never); if (!k) continue; const lan = Number(t.soLan || 0);
    if (!tkKy.has(k) || tkKy.get(k)!.soLan <= lan) tkKy.set(k, { ct34: Number(t.chiTieu?.ct34 || 0), soLan: lan }); }
  const laQuy = Array.from(tkKy.keys()).some((k) => k.includes("Q"));
  const hdKy = new Map<string, number>(); for (const [t, v] of Array.from(hdM)) { const k = laQuy ? quy(t) : t; hdKy.set(k, (hdKy.get(k) || 0) + v); }
  kq.push({ ma: "A2", nhom: "THIEU", ten: "Kỳ có hóa đơn bán nhưng chưa có tờ khai GTGT", giaiThich: `Công ty khai thuế VAT theo ${laQuy ? "quý" : "tháng"}. Kỳ này có bán hàng nhưng chưa thấy tờ khai: có thể chưa nộp, hoặc đã nộp nhưng chưa đưa tệp tờ khai lên Drive.`,
    dong: Array.from(hdKy.keys()).sort().filter((k) => !tkKy.has(k)).map((k) => ({ noiDung: k, chiTiet: `hóa đơn bán ${fmt(hdKy.get(k)!)}`, muc: "cao" })) });

  // A3 nam chua co BCTC
  const namBCTC = new Set((await C("bctc").find({}, { projection: { nam: 1 } }).toArray()).map((x) => String(x.nam)));
  const namCo = Array.from(new Set(tatCaThang.map((t) => t.slice(0, 4)))).sort();
  const namNay = String(new Date().getFullYear());
  kq.push({ ma: "A3", nhom: "THIEU", ten: "Năm chưa có báo cáo tài chính", giaiThich: "Năm đã kết thúc mà chưa thấy báo cáo tài chính trên Drive. Năm hiện tại chưa đến hạn nên không tính.",
    dong: namCo.filter((y) => y !== namNay && !namBCTC.has(y)).map((y) => ({ noiDung: y, muc: "cao" })) });

  // A4 hoa don XML khong co PDF cung ten
  const pdf = new Set((await C("ho_so").find({ duoi: "pdf" }, { projection: { duongDan: 1 } }).toArray()).map((x) => kd(String(x.duongDan)).replace(/\.pdf$/, "")));
  const hdAll = await C("hoa_don").find({}, { projection: { tep: 1, ngay: 1, loai: 1, kyHieu: 1, so: 1, tenMua: 1, tenBan: 1 } }).toArray();
  const thieuPdf = hdAll.filter((h) => h.tep && !pdf.has(kd(String(h.tep)).replace(/\.xml$/, "")));
  kq.push({ ma: "A4", nhom: "THIEU", ten: "Hóa đơn thiếu bản PDF", giaiThich: "Có bản gốc XML nhưng chưa có bản PDF để xem và in. Mức thấp: tải bản PDF từ cổng hóa đơn về là xong.",
    dong: thieuPdf.slice(0, 500).map((h) => ({ noiDung: `${h.ngay} ${h.loai === "BAN" ? "Bán" : "Mua"} ${h.kyHieu}-${h.so}`, chiTiet: String(h.loai === "BAN" ? h.tenMua : h.tenBan), muc: "thap" })) });

  // A5 tep chua phan loai
  const chua = await C("ho_so").find({ tim: { $regex: "_chua co xml|_chua xac dinh thang|chua phan loai" } }, { projection: { duongDan: 1 } }).toArray();
  kq.push({ ma: "A5", nhom: "THIEU", ten: "Tệp chưa xếp được vào đúng chỗ", giaiThich: "Tệp chưa có bản gốc XML hoặc chưa biết thuộc tháng nào. Kế toán bổ sung rồi chạy lại nút xếp hóa đơn.",
    dong: chua.slice(0, 500).map((x) => ({ noiDung: String(x.duongDan), muc: "tb" })) });

  // A6 so hoa don ban bi nhay
  const seq = await C("hoa_don").aggregate([{ $match: { loai: "BAN" } }, { $group: { _id: { kh: "$kyHieu", nam: "$nam" }, so: { $push: "$so" } } }]).toArray();
  const gap: Dong[] = [];
  for (const g of seq) { const s = Array.from(new Set((g.so as string[]).map(Number).filter(Number.isFinite))).sort((a, b) => a - b); const miss: number[] = [];
    for (let i = 1; i < s.length; i++) for (let k = s[i - 1] + 1; k < s[i] && miss.length < 50; k++) miss.push(k);
    if (miss.length) gap.push({ noiDung: `${g._id.kh} năm ${g._id.nam}: thiếu ${miss.length}${miss.length === 50 ? "+" : ""} số`, chiTiet: miss.slice(0, 20).join(", "), muc: "cao" }); }
  kq.push({ ma: "A6", nhom: "THIEU", ten: "Số hóa đơn bán ra bị nhảy số", giaiThich: "Số hóa đơn phải chạy liên tục 1, 2, 3… Số bị thiếu là hóa đơn chưa tải về, hoặc hóa đơn đã hủy thì phải có biên bản hủy.", dong: gap });

  // A7 khach hang co hoa don nhung khong thay ho so hop dong
  const hdTen = (await C("ho_so").find({ nhom: { $regex: "^02" } }, { projection: { tim: 1 } }).toArray()).map((x) => String(x.tim));
  const kh = await C("hoa_don").aggregate([{ $match: { loai: "BAN", biThayThe: { $ne: true } } }, { $group: { _id: "$tenMua", v: { $sum: "$truocThue" }, n: { $sum: 1 } } }, { $sort: { v: -1 } }, { $limit: 60 }]).toArray();
  const khongHD = kh.filter((k) => { const w = kd(String(k._id || "")).split(/[^a-z0-9]+/).filter((x) => x.length > 2 && !TU_CHUNG.has(x));
    return w.length > 0 && !hdTen.some((t) => w.some((x) => t.includes(x))); });
  kq.push({ ma: "A7", nhom: "THIEU", ten: "Khách hàng lớn chưa thấy hợp đồng", giaiThich: "Khách mua nhiều nhưng trong thư mục hợp đồng không có tệp nào mang tên khách đó. Chỉ so theo tên tệp nên là gợi ý để kiểm lại.",
    dong: khongHD.map((k) => ({ noiDung: String(k._id), chiTiet: `${k.n} hóa đơn, ${fmt(k.v)}`, link: `/crm/quan-tri/tra-cuu?q=${encodeURIComponent(String(k._id))}`, muc: "tb" })) });

  // B1 doanh thu so vs hoa don theo thang
  kq.push({ ma: "B1", nhom: "MAU THUAN", ten: "Doanh thu ghi sổ khác tổng hóa đơn bán ra", giaiThich: "Hai con số này phải bằng nhau. Sổ cao hơn: có bán hàng mà không xuất hóa đơn, hoặc ghi nhầm tháng. Sổ thấp hơn: có hóa đơn chưa ghi sổ, hoặc đã ghi giảm doanh thu (thường là hoa hồng).",
    dong: tatCaThang.filter((t) => thangNKC.has(t) && Math.abs((soM.get(t) || 0) - (hdM.get(t) || 0)) > LECH).map((t) => {
      const d = (soM.get(t) || 0) - (hdM.get(t) || 0); return { noiDung: t, chiTiet: `sổ ${fmt(soM.get(t) || 0)} – hóa đơn ${fmt(hdM.get(t) || 0)} = ${fmt(d)}`, link: `/crm/quan-tri/so?tk=511&thang=${t}`, muc: Math.abs(d) > 0.1 * Math.max(hdM.get(t) || 0, 1) ? "cao" : "tb" }; }) });

  // B2 hoa don vs to khai ct34
  kq.push({ ma: "B2", nhom: "MAU THUAN", ten: "Doanh thu đã khai thuế khác tổng hóa đơn", giaiThich: "Doanh thu khai trên tờ khai thuế VAT (chỉ tiêu 34, lấy lần khai cuối) phải bằng tổng hóa đơn bán ra trong kỳ. Lệch là có thể bị phạt khai sai.",
    dong: Array.from(tkKy.entries()).sort().filter(([k, t]) => Math.abs(t.ct34 - (hdKy.get(k) || 0)) > LECH).map(([k, t]) => ({ noiDung: k, chiTiet: `tờ khai ${fmt(t.ct34)} – hóa đơn ${fmt(hdKy.get(k) || 0)} = ${fmt(t.ct34 - (hdKy.get(k) || 0))}`, muc: "cao" })) });

  // B3 BCTC vs hoa don vs so theo nam
  const bctc = await C("bctc").find({}, { projection: { nam: 1, PL_KQHDSXKD_NamNay: 1 } }).toArray();
  kq.push({ ma: "B3", nhom: "MAU THUAN", ten: "Doanh thu trên báo cáo tài chính khác hóa đơn hoặc sổ", giaiThich: "Báo cáo tài chính phải lập từ chính sổ kế toán. Nếu khác nhiều là dấu hiệu đang có hai bộ số.",
    dong: bctc.map((b) => { const y = String(b.nam); const bc = Number(b.PL_KQHDSXKD_NamNay?.ct01 || 0);
      const h = Array.from(hdM).filter(([t]) => t.startsWith(y)).reduce((s, [, v]) => s + v, 0); const so = Array.from(soM).filter(([t]) => t.startsWith(y)).reduce((s, [, v]) => s + v, 0);
      return { y, bc, h, so }; }).filter((r) => Math.abs(r.bc - r.h) > LECH || Math.abs(r.bc - r.so) > LECH)
      .map((r) => ({ noiDung: r.y, chiTiet: `BCTC ${fmt(r.bc)}; hóa đơn ${fmt(r.h)}; sổ (sau giảm trừ) ${fmt(r.so)}`, link: `/crm/quan-tri?tu=${r.y}-01&den=${r.y}-12`, muc: "cao" })) });

  // B4 hoa don thay the/dieu chinh tro toi hoa don khong co
  const co = new Set(hdAll.map((h) => `${h.loai}|${String(h.kyHieu).slice(-6)}|${h.so}`));
  const lq = await C("hoa_don").find({ tinhChat: { $in: ["1", "2"] } }, { projection: { loai: 1, ngay: 1, kyHieu: 1, so: 1, khLienQuan: 1, soLienQuan: 1, tinhChat: 1 } }).toArray();
  kq.push({ ma: "B4", nhom: "MAU THUAN", ten: "Hóa đơn thay thế/điều chỉnh không tìm thấy hóa đơn gốc", giaiThich: "Hóa đơn sửa sai ghi là thay cho một hóa đơn cũ, nhưng không thấy hóa đơn cũ đó: thiếu tệp hoặc ghi sai số.",
    dong: lq.filter((h) => !co.has(`${h.loai}|${String(h.khLienQuan).slice(-6)}|${Number(h.soLienQuan) || h.soLienQuan}`) && !co.has(`${h.loai}|${String(h.khLienQuan).slice(-6)}|${h.soLienQuan}`))
      .map((h) => ({ noiDung: `${h.ngay} ${h.kyHieu}-${h.so}`, chiTiet: `${h.tinhChat === "1" ? "thay thế" : "điều chỉnh"} ${h.khLienQuan}-${h.soLienQuan}`, muc: "tb" })) });

  // B5 chung tu lech No/Co
  const lech = await C("nkc").aggregate([{ $group: { _id: { ky: "$ky", ct: "$soCT" }, no: { $sum: "$no" }, co: { $sum: "$co" }, ngay: { $min: "$ngay" } } },
    { $match: { $expr: { $gt: [{ $abs: { $subtract: ["$no", "$co"] } }, LECH] } } }, { $sort: { ngay: 1 } }, { $limit: 300 }]).toArray();
  kq.push({ ma: "B5", nhom: "MAU THUAN", ten: "Chứng từ ghi sổ không cân", giaiThich: "Mỗi chứng từ phải có tổng bên Nợ bằng tổng bên Có. Không cân là sổ xuất thiếu dòng, hoặc hai chứng từ khác nhau dùng trùng một số.",
    dong: lech.map((x) => ({ noiDung: `${x.ngay} ${x._id.ct}`, chiTiet: `Nợ ${fmt(x.no)} / Có ${fmt(x.co)}`, link: `/crm/quan-tri/so?ct=${encodeURIComponent(x._id.ct)}`, muc: "tb" })) });

  // B6 khach trong so cong no khong co hoa don ban
  const tenHD = new Set((await C("hoa_don").aggregate([{ $match: { loai: "BAN" } }, { $group: { _id: "$tenMua" } }]).toArray()).map((x) => kd(String(x._id || ""))));
  const khCN = await C("cong_no").aggregate([{ $group: { _id: "$khachHang", no: { $sum: "$no" } } }, { $match: { no: { $gt: 0 } } }]).toArray();
  kq.push({ ma: "B6", nhom: "MAU THUAN", ten: "Khách có nợ trong sổ nhưng không có hóa đơn nào", giaiThich: "Sổ công nợ ghi đã bán chịu cho khách này nhưng không thấy hóa đơn mang tên khách: có thể bán không xuất hóa đơn, hoặc tên khách trên MISA viết khác trên hóa đơn.",
    dong: khCN.filter((k) => !tenHD.has(kd(String(k._id || "")))).map((k) => ({ noiDung: String(k._id), chiTiet: `phát sinh Nợ ${fmt(k.no)}`, link: `/crm/quan-tri/tra-cuu?q=${encodeURIComponent(String(k._id))}`, muc: "tb" })) });

  // R1 chi tien mat tu 5 trieu
  const tm = await C("nkc").aggregate([{ $match: { tk: { $regex: "^111" }, co: { $gte: 5_000_000 } } }, { $group: { _id: "$nam", n: { $sum: 1 }, v: { $sum: "$co" } } }, { $sort: { _id: 1 } }]).toArray();
  kq.push({ ma: "R1", nhom: "RUI RO", ten: "Chi tiền mặt từ 5 triệu đồng", giaiThich: "Khoản chi tiền mặt lớn: thuế VAT của hóa đơn từ 5 triệu trả tiền mặt không được khấu trừ, chi phí dễ bị loại khi quyết toán.",
    dong: tm.map((x) => ({ noiDung: String(x._id), chiTiet: `${x.n} lần, ${fmt(x.v)}`, link: `/crm/quan-tri/so?tk=111&thang=${x._id}`, muc: "cao" })) });

  // R2 hoa hong
  const hh = await C("nkc").aggregate([{ $match: { nhanCam: "hoa_hong", no: { $gt: 0 } } }, { $group: { _id: "$nam", n: { $sum: 1 }, v: { $sum: "$no" } } }, { $sort: { _id: 1 } }]).toArray();
  kq.push({ ma: "R2", nhom: "RUI RO", ten: "Khoản ghi là hoa hồng cho khoa dược / bác sĩ", giaiThich: "Các dòng sổ có chữ hoa hồng, khoa dược, bác sĩ. Xem cảnh báo pháp lý P1 và bản rà soát hợp đồng bán ra.",
    dong: hh.map((x) => ({ noiDung: String(x._id), chiTiet: `${x.n} dòng, ${fmt(x.v)}`, link: `/crm/quan-tri/so?nhan=hoa_hong&thang=${x._id}`, muc: "cao" })) });

  kq.push(...(await phapLy(db, kq)));
  return kq;
}
