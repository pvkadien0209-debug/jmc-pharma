import "server-only";
import type { Db } from "mongodb";
import type { KetQua, Dong } from "@/lib/kiem-tra";

const fmt = (n: number) => Math.round(n).toLocaleString("vi-VN");
// Hop dong co thoi han can theo doi (tu ban ra soat hop dong ban ra 27/11/2026); sua danh sach nay khi co hop dong moi
const HAN_HD: { ten: string; het: string; ghiChu: string }[] = [
  { ten: "HĐ bán hàng Bệnh viện Hoàn Mỹ Sài Gòn", het: "2026-12-31", ghiChu: "hết hạn, cần ký gia hạn hoặc HĐ mới trước khi giao tiếp" },
  { ten: "HĐ bán hàng Bệnh viện Vinmec", het: "2027-12-31", ghiChu: "" },
  { ten: "HĐ nhà phân phối An Thịnh", het: "2027-04-09", ghiChu: "" },
  { ten: "HĐ ShingMark", het: "2029-12-31", ghiChu: "" },
  { ten: "HĐ Bệnh viện Tâm Anh số 85/2026", het: "", ghiChu: "tự động gia hạn; kiểm tra điều kiện chấm dứt và thông báo" },
];

// Canh bao phap ly: moi muc co can cu va cach giam rui ro. Dung ket qua kiem tra ho so (kq) de khong tinh lai.
export async function phapLy(db: Db, kq: KetQua[]): Promise<KetQua[]> {
  const C = (n: string) => db.collection(n); const lay = (ma: string) => kq.find((k) => k.ma === ma)?.dong || [];
  const out: KetQua[] = [];

  const hh = lay("R2");
  out.push({ ma: "P1", nhom: "PHAP LY", ten: "Chi hoa hồng cho bác sĩ, khoa dược của bệnh viện", dong: hh.map((d) => ({ ...d, muc: "cao" })),
    giaiThich: "Tiền trả cho người làm việc tại bệnh viện để bệnh viện mua hàng có thể bị coi là đưa hối lộ; bệnh viện cũng có quyền chấm dứt hợp đồng và đòi phạt.",
    canCu: "Bộ luật Hình sự Điều 364 (đưa hối lộ, cả khu vực ngoài nhà nước theo Điều 364 khoản 6); điều khoản chống hối lộ trong HĐ với Vinmec (Điều 10), Hoàn Mỹ Sài Gòn (khoản 9.1), Tâm Anh (khoản 10.8).",
    cachGiam: "Dừng ngay việc chi tiền mặt cho cá nhân bệnh viện; chuyển sang chiết khấu thương mại ghi trên hóa đơn cho chính bệnh viện hoặc hợp đồng dịch vụ có thật, có hóa đơn, trả qua ngân hàng (xem bản rà soát hợp đồng bán ra)." });

  const b3 = lay("B3");
  out.push({ ma: "P2", nhom: "PHAP LY", ten: "Dấu hiệu hai bộ sổ kế toán", dong: b3.map((d) => ({ ...d, muc: "cao" })),
    giaiThich: "Báo cáo tài chính đã nộp không khớp sổ kế toán. Giữ hai bộ số khác nhau là hành vi bị cấm, có thể bị phạt nặng, truy thu thuế và xử lý hình sự nếu số thuế trốn lớn.",
    canCu: "Luật Kế toán 2015 Điều 13 (cấm lập hai hệ thống sổ, khai man số liệu); Luật Quản lý thuế 2019 Điều 47 (khai bổ sung); Nghị định 125/2020 Điều 16–17 (phạt khai sai, trốn thuế); Bộ luật Hình sự Điều 200.",
    cachGiam: "Không lập thêm giải trình che chênh lệch. Chốt một bộ sổ đúng thực tế, khai bổ sung các kỳ sai trước khi cơ quan thuế kiểm tra (được giảm nhẹ), lưu hồ sơ đối chiếu." });

  const b1 = lay("B1").filter((d) => /= -?\d/.test(d.chiTiet || "") && !/= -/.test(d.chiTiet || ""));
  const b6 = lay("B6");
  out.push({ ma: "P3", nhom: "PHAP LY", ten: "Có bán hàng nhưng không xuất hóa đơn", dong: [...b1.map((d) => ({ ...d, noiDung: `Tháng ${d.noiDung}: sổ cao hơn hóa đơn` })), ...b6.map((d) => ({ ...d, noiDung: `Khách ${d.noiDung}: có nợ, không có hóa đơn` }))],
    giaiThich: "Bán hàng thì phải lập hóa đơn ngay khi giao hàng. Không lập hóa đơn bị phạt và bị ấn định thuế.",
    canCu: "Nghị định 123/2020 Điều 9 (thời điểm lập hóa đơn); Nghị định 125/2020 Điều 24 (phạt không lập hóa đơn) và Điều 17 (trốn thuế).",
    cachGiam: "Đối chiếu từng tháng lệch, lập hóa đơn cho các lần giao hàng còn thiếu, khai bổ sung; từ nay lập hóa đơn cùng ngày giao hàng." });

  const r1 = lay("R1");
  out.push({ ma: "P4", nhom: "PHAP LY", ten: "Thanh toán tiền mặt khoản lớn", dong: r1,
    giaiThich: "Hóa đơn mua vào từ 5 triệu đồng trả tiền mặt không được trừ thuế VAT; một số hợp đồng còn bắt buộc trả qua ngân hàng.",
    canCu: "Luật Thuế GTGT 2024 (số 48/2024/QH15) về điều kiện khấu trừ phải có chứng từ thanh toán không dùng tiền mặt; HĐ Tâm Anh khoản 5.5c và HĐ nhà phân phối khoản 3.2 (thanh toán chuyển khoản).",
    cachGiam: "Chuyển mọi khoản từ 5 triệu sang chuyển khoản; quy chế chi tiêu nội bộ ghi rõ hạn mức tiền mặt." });

  const vay = await C("nkc").aggregate([{ $match: { tk: { $regex: "^(341|3388)" }, co: { $gt: 0 }, tim: { $regex: "vay|muon" } } },
    { $group: { _id: "$nam", n: { $sum: 1 }, v: { $sum: "$co" } } }, { $sort: { _id: 1 } }]).toArray();
  out.push({ ma: "P5", nhom: "PHAP LY", ten: "Vay tiền của giám đốc, cổ đông hoặc người liên quan", dong: vay.map((x) => ({ noiDung: String(x._id), chiTiet: `${x.n} lần nhận tiền vay, ${fmt(x.v)}`, link: `/crm/quan-tri/so?tk=3388&thang=${x._id}`, muc: "tb" as const })),
    giaiThich: "Giao dịch giữa công ty với giám đốc, cổ đông lớn là giao dịch với người có liên quan, cần được Đại hội đồng cổ đông hoặc Hội đồng quản trị chấp thuận và có hợp đồng vay.",
    canCu: "Luật Doanh nghiệp 2020 Điều 167 (giao dịch với người có liên quan); Bộ luật Dân sự 2015 Điều 463–468 (hợp đồng vay); Nghị định 132/2020 (giao dịch liên kết khi quyết toán thuế).",
    cachGiam: "Lập hợp đồng vay bằng văn bản, nghị quyết chấp thuận, trả và nhận qua ngân hàng, kê khai giao dịch liên kết nếu thuộc diện." });

  const dl = await C("ho_so").countDocuments({ tim: { $regex: "dieu le" } });
  const cd = await C("ho_so").countDocuments({ tim: { $regex: "co dong|dhdcd|hdqt|nghi quyet|bien ban hop" } });
  const p6: Dong[] = [];
  if (!dl) p6.push({ noiDung: "Chưa có Điều lệ công ty", chiTiet: "không thấy tệp nào có chữ “điều lệ”", muc: "cao" });
  if (!cd) p6.push({ noiDung: "Chưa có sổ cổ đông, nghị quyết, biên bản họp", chiTiet: "không thấy tệp tương ứng", muc: "cao" });
  out.push({ ma: "P6", nhom: "PHAP LY", ten: "Thiếu hồ sơ pháp lý doanh nghiệp", dong: p6,
    giaiThich: "Công ty phải lưu Điều lệ, sổ đăng ký cổ đông, nghị quyết và biên bản họp tại trụ sở. Thiếu thì khó chứng minh thẩm quyền ký hợp đồng, vay vốn, chia lợi nhuận.",
    canCu: "Luật Doanh nghiệp 2020 Điều 11 (chế độ lưu giữ tài liệu) và Điều 122 (sổ đăng ký cổ đông); Nghị định 122/2021 Điều 52 (phạt).",
    cachGiam: "Đưa bản Điều lệ hiện hành, sổ cổ đông, các nghị quyết, biên bản họp vào thư mục pháp lý trên Drive rồi nạp lại dữ liệu." });

  const nay = Date.now();
  const p7 = HAN_HD.map((h) => { const con = h.het ? Math.round((Date.parse(h.het) - nay) / 864e5) : null;
    return { noiDung: h.ten, chiTiet: (h.het ? `hết hạn ${h.het.split("-").reverse().join("/")}${con! < 0 ? `, đã quá ${-con!} ngày` : `, còn ${con} ngày`}` : "") + (h.ghiChu ? (h.het ? "; " : "") + h.ghiChu : ""),
      muc: (con === null ? "thap" : con < 60 ? "cao" : con < 180 ? "tb" : "thap") as Dong["muc"], _con: con ?? 99999 }; })
    .sort((a, b) => a._con - b._con).map(({ _con, ...d }) => { void _con; return d; });
  out.push({ ma: "P7", nhom: "PHAP LY", ten: "Hợp đồng sắp hết hạn", dong: p7,
    giaiThich: "Giao hàng sau khi hợp đồng hết hạn thì không có căn cứ để đòi tiền, phạt hay bảo hành.",
    canCu: "Bộ luật Dân sự 2015 Điều 422 (chấm dứt hợp đồng khi hết hạn); điều khoản thời hạn của từng hợp đồng.",
    cachGiam: "Đặt lịch nhắc trước 60 ngày, ký phụ lục gia hạn hoặc hợp đồng mới trước ngày hết hạn." });

  const ns = await C("ho_so").countDocuments({ nhom: { $regex: "^03" } });
  out.push({ ma: "P8", nhom: "PHAP LY", ten: "Dữ liệu cá nhân của nhân viên", dong: ns ? [{ noiDung: `${ns} tệp hồ sơ nhân sự`, chiTiet: "hợp đồng lao động, BHXH, thuế TNCN có số CCCD, lương", link: "/crm/quan-tri/tra-cuu?q=NS-", muc: "tb" }] : [],
    giaiThich: "Hồ sơ nhân sự có số căn cước, lương, bảo hiểm là dữ liệu cá nhân, chỉ người có nhiệm vụ mới được xem. Lộ ra ngoài có thể bị phạt đến 5% doanh thu.",
    canCu: "Luật Bảo vệ dữ liệu cá nhân 2025 (hiệu lực 01/01/2026) và Nghị định 13/2023 về bảo vệ dữ liệu cá nhân.",
    cachGiam: "Giới hạn quyền xem thư mục nhân sự trên Drive; nhân viên ký đồng ý xử lý dữ liệu; không gửi hồ sơ qua chat; web này chỉ hiện tên tệp, không hiện nội dung." });
  return out;
}
