import type { Db } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { kiemTra } from "@/lib/kiem-tra";
import { TieuDe, GiaiThich } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
// Quy trinh ban hang + du lieu quan ly can nhap + diem ho (Dien 08/12/2026): suy tu du lieu da nap, de nguoi quan ly thay buoc nao chua co bang chung.
type TT = "du" | "thieu" | "ruiro";
const coTep = async (db: Db, re: string) => db.collection("ho_so").countDocuments({ tim: { $regex: re } });
const phanTram = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
export default async function QuyTrinh() {
  const db = await getDb(); const C = (n: string) => db.collection(n);
  const homNay = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 7);
  const [nNV, nCT, nCoHoi, nHD, khach, gan, tBaoGia, tHopDong, tGiaoNhan, tKho, tBangGia, tHoaHongVB, tQuyTrinh, tGiayPhep, thu, hhNKC, kq] = await Promise.all([
    C("nhan_vien_sale").countDocuments({ active: true }), C("chi_tieu").countDocuments({ thang: homNay }), C("co_hoi").countDocuments({}), C("hoa_don").countDocuments({ loai: "BAN" }),
    C("hoa_don").aggregate([{ $match: { loai: "BAN" } }, { $group: { _id: { $ifNull: ["$mstMua", "$tenMua"] } } }, { $count: "n" }]).toArray().then((r) => Number(r[0]?.n || 0)),
    C("khach_hang_gan").countDocuments({ nv: { $nin: ["", null] } }),
    coTep(db, "bao gia|bbg|chao thau"), coTep(db, "hop dong|hd mua ban|hdmb|phu luc"), coTep(db, "giao nhan|bien ban giao|bbgn|phieu giao"), coTep(db, "kho_|phieu xuat|ton kho|nhap xuat ton"),
    coTep(db, "bang gia|chinh sach gia|chiet khau"), coTep(db, "chinh sach hoa hong|quy che hoa hong|tai tro"), coTep(db, "quy trinh ban hang|quy trinh kinh doanh"), coTep(db, "giay phep|uy quyen|uqbh|uqpp"),
    C("chung_tu_misa").aggregate([{ $match: { chieu: "thu", nguon: { $in: ["quy_tm", "tien_gui"] } } }, { $group: { _id: "$nguon", v: { $sum: "$soTien" } } }]).toArray(),
    C("nkc").countDocuments({ nhanCam: "hoa_hong" }), kiemTra(db),
  ]);
  const tm = Number(thu.find((x) => x._id === "quy_tm")?.v || 0), nh = Number(thu.find((x) => x._id === "tien_gui")?.v || 0); const ptTM = phanTram(tm, tm + nh);
  const lech = kq.find((k) => k.ma === "B1")?.dong.length || 0, khongHD = kq.find((k) => k.ma === "A7")?.dong.length || 0;
  const BUOC: { ten: string; tt: TT; co: string; ho?: string }[] = [
    { ten: "1. Tìm khách, báo giá", tt: nCoHoi || tBaoGia ? "du" : "thieu", co: `${nCoHoi} cơ hội trên web, ${tBaoGia} tệp báo giá`, ho: nCoHoi ? undefined : "Chưa ghi cơ hội bán hàng: không biết khách nào đang theo, ai phụ trách." },
    { ten: "2. Hợp đồng / trúng thầu", tt: khongHD ? "thieu" : tHopDong ? "du" : "thieu", co: `${tHopDong} tệp hợp đồng`, ho: khongHD ? `${khongHD} khách lớn chưa thấy hợp đồng trên Drive.` : undefined },
    { ten: "3. Đơn đặt hàng", tt: "thieu", co: "chưa có dữ liệu", ho: "Không có đơn đặt hàng / phiếu yêu cầu: không đối chiếu được giao đúng số lượng, đúng giá." },
    { ten: "4. Xuất kho (lô, hạn dùng)", tt: tKho ? "ruiro" : "thieu", co: `${tKho} tệp kho`, ho: "Kho chưa theo số lô, hạn dùng: thiết bị y tế, thực phẩm chức năng cần truy được lô khi có sự cố." },
    { ten: "5. Xuất hóa đơn", tt: nHD ? "du" : "thieu", co: `${nHD} hóa đơn bán ra`, ho: lech ? `${lech} tháng doanh thu sổ lệch hóa đơn.` : undefined },
    { ten: "6. Giao hàng, biên bản", tt: tGiaoNhan ? "du" : "thieu", co: `${tGiaoNhan} tệp giao nhận`, ho: tGiaoNhan ? undefined : "Không thấy biên bản giao nhận: khó đòi nợ khi khách nói chưa nhận hàng." },
    { ten: "7. Thu tiền, công nợ", tt: ptTM > 50 ? "ruiro" : tm + nh ? "du" : "thieu", co: tm + nh ? `${ptTM}% tiền thu bằng tiền mặt` : "chưa có sổ thu", ho: ptTM > 50 ? "Thu tiền mặt là chính: dễ thất thoát, khó đối chiếu; nên yêu cầu khách chuyển khoản." : undefined },
    { ten: "8. Hoa hồng, tài trợ", tt: hhNKC ? "ruiro" : "du", co: `${hhNKC} dòng sổ ghi hoa hồng`, ho: hhNKC ? "Có chi hoa hồng/tài trợ cho bệnh viện, bác sĩ: rủi ro pháp lý cao; cần chính sách bằng văn bản, chứng từ hợp lệ." : undefined },
    { ten: "9. Đối soát, báo cáo", tt: lech ? "ruiro" : "du", co: lech ? `${lech} tháng lệch sổ/hóa đơn` : "sổ khớp hóa đơn" },
  ];
  const NHAP: { ten: string; ok: boolean; hien: string; cach: string; href?: string }[] = [
    { ten: "Danh sách nhân viên bán hàng", ok: nNV > 0, hien: `${nNV} nhân viên`, cach: "Nhập tay trên web", href: "/crm/ban-hang/doi-sale" },
    { ten: "Chỉ tiêu doanh số tháng này", ok: nCT > 0, hien: nCT ? `${nCT} nhân viên có chỉ tiêu` : "chưa đặt", cach: "Nhập tay trên web, đầu mỗi tháng", href: "/crm/ban-hang/doi-sale" },
    { ten: "Gán khách cho nhân viên phụ trách", ok: khach > 0 && gan >= khach * 0.9, hien: `${gan}/${khach} khách (${phanTram(gan, khach)}%)`, cach: "Nhập tay trên web", href: "/crm/ban-hang/khach-hang" },
    { ten: "Cơ hội bán hàng đang theo", ok: nCoHoi > 0, hien: `${nCoHoi} cơ hội`, cach: "Nhân viên sale nhập trên web", href: "/crm/ban-hang/co-hoi" },
    { ten: "Hợp đồng, kết quả thầu với khách", ok: !khongHD && tHopDong > 0, hien: `${tHopDong} tệp${khongHD ? `, thiếu ${khongHD} khách lớn` : ""}`, cach: "Tệp lên Drive (TAILIEUBANDAU)" },
    { ten: "Bảng giá, chính sách chiết khấu", ok: tBangGia > 0, hien: tBangGia ? `${tBangGia} tệp` : "chưa có", cach: "Tệp lên Drive" },
    { ten: "Chính sách hoa hồng / tài trợ đã duyệt", ok: tHoaHongVB > 0, hien: tHoaHongVB ? `${tHoaHongVB} tệp` : "chưa có", cach: "Tệp lên Drive" },
    { ten: "Quy trình bán hàng bằng văn bản", ok: tQuyTrinh > 0, hien: tQuyTrinh ? `${tQuyTrinh} tệp` : "chưa có", cach: "Tệp lên Drive (Word hoặc ảnh sơ đồ)" },
    { ten: "Nhập xuất tồn kho có số lô, hạn dùng", ok: tKho > 0, hien: tKho ? `${tKho} tệp` : "chưa có", cach: "Xuất từ MISA hằng tháng, tệp lên Drive" },
    { ten: "Giấy phép, ủy quyền phân phối sản phẩm", ok: tGiayPhep > 0, hien: tGiayPhep ? `${tGiayPhep} tệp` : "chưa có", cach: "Tệp lên Drive" },
  ];
  const MAU: Record<TT, string> = { du: "border-emerald-300 bg-emerald-50", thieu: "border-amber-300 bg-amber-50", ruiro: "border-red-300 bg-red-50" };
  const NHAN: Record<TT, string> = { du: "Có dữ liệu", thieu: "Thiếu", ruiro: "Rủi ro" };
  const ho = BUOC.filter((b) => b.ho);
  return (
    <section>
      <TieuDe ten="Quy trình bán hàng và dữ liệu cần bổ sung" mo="Sơ đồ các bước bán hàng, mỗi bước tô màu theo dữ liệu hiện có. Bên dưới là điểm hở và danh sách dữ liệu quản lý cần kế toán hoặc sale nhập." />
      <div className="mb-3 flex flex-wrap gap-3 text-xs">{(["du", "thieu", "ruiro"] as TT[]).map((x) => <span key={x} className={`rounded border px-2 py-0.5 ${MAU[x]}`}>{NHAN[x]}</span>)}</div>
      <ol className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{BUOC.map((b, i) => <li key={b.ten} className={`relative rounded-xl border p-3 ${MAU[b.tt]}`}>
        <div className="flex items-center justify-between gap-2"><b className="text-sm text-slate-800">{b.ten}</b><span className="text-xs text-slate-500">{NHAN[b.tt]}</span></div>
        <div className="mt-1 text-xs text-slate-600">{b.co}</div>{i < BUOC.length - 1 && <span className="absolute -bottom-2 right-3 text-slate-400 sm:hidden">↓</span>}</li>)}</ol>
      <h2 className="mb-2 font-display text-lg font-bold text-slate-800">Điểm hở và đề xuất <span className="text-sm font-normal text-slate-500">({ho.length})</span></h2>
      <ul className="mb-6 space-y-1.5">{ho.map((b) => <li key={b.ten} className={`rounded-lg border px-3 py-2 text-sm ${b.tt === "ruiro" ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}><b>{b.ten.replace(/^\d+\. /, "")}:</b> {b.ho}</li>)}</ul>
      <h2 className="mb-2 font-display text-lg font-bold text-slate-800">Dữ liệu quản lý cần nhập</h2>
      <div className="mb-4 overflow-x-auto rounded-xl border border-slate-200 bg-white"><table className="w-full min-w-[560px] text-sm"><thead className="bg-slate-50 text-left text-xs text-slate-500"><tr><th className="p-2">Dữ liệu</th><th className="p-2">Hiện có</th><th className="p-2">Cách đưa vào</th></tr></thead>
        <tbody>{NHAP.map((n) => <tr key={n.ten} className="border-t border-slate-100"><td className="p-2"><span className={n.ok ? "text-emerald-600" : "text-red-600"}>{n.ok ? "✓" : "✗"}</span> {n.href ? <a href={n.href} className="text-sky-700 underline">{n.ten}</a> : n.ten}</td>
          <td className={`p-2 text-xs ${n.ok ? "text-slate-600" : "font-medium text-red-700"}`}>{n.hien}</td><td className="p-2 text-xs text-slate-500">{n.cach}</td></tr>)}</tbody></table></div>
      <GiaiThich><p>Trạng thái suy từ dữ liệu đã nạp và tên tệp trên Drive, nên là gợi ý để kiểm tra, chưa phải kết luận. Tệp đặt tên rõ (ví dụ “Hop dong … ten khach”, “Bang gia 2026”) thì web nhận ra đúng hơn.</p>
        <p>Hồ sơ kế toán định kỳ (hóa đơn, sổ, sao kê…) xem ở trang <a className="text-sky-700 underline" href="/crm/quan-tri/ho-so-thieu">Hồ sơ kế toán cần nộp</a>.</p></GiaiThich>
    </section>
  );
}
