import "server-only";
import type { Db } from "mongodb";
export const GIAI_DOAN = ["Tiếp cận", "Giới thiệu sản phẩm", "Báo giá", "Đàm phán", "Ký hợp đồng", "Thua"] as const;
// khoa khach hang: MST neu co, khong thi ten khong dau
export const khoaKH = { $cond: [{ $gt: [{ $strLenCP: { $ifNull: ["$mstMua", ""] } }, 0] }, "$mstMua", { $toLower: "$tenMua" }] };
export const KHACH_LE = "Khách lẻ (hóa đơn không ghi tên)";
export async function danhSachNV(db: Db, caNghi = false) {
  return db.collection("nhan_vien_sale").find(caNghi ? {} : { active: true }).sort({ ten: 1 }).toArray();
}
// doanh so hoa don ban (bo HD bi thay the) theo khach; tu/den la thang YYYY-MM hoac ngay YYYY-MM-DD
export async function doanhSoKH(db: Db, tu: string, den: string) {
  return db.collection("hoa_don").aggregate([
    { $match: { loai: "BAN", biThayThe: { $ne: true }, ...(tu.length === 10 ? { ngay: { $gte: tu, $lte: den } } : { thang: { $gte: tu, $lte: den } }) } },
    { $group: { _id: khoaKH, ten: { $last: "$tenMua" }, mst: { $last: "$mstMua" }, v: { $sum: "$truocThue" }, n: { $sum: 1 }, cuoi: { $max: "$ngay" } } },
    { $lookup: { from: "khach_hang_gan", localField: "_id", foreignField: "_id", as: "g" } },
    { $addFields: { nv: { $ifNull: [{ $first: "$g.nv" }, ""] }, ten: { $cond: [{ $gt: [{ $strLenCP: { $ifNull: ["$ten", ""] } }, 0] }, "$ten", KHACH_LE] } } }, { $project: { g: 0 } }, { $sort: { v: -1 } },
  ]).toArray();
}
