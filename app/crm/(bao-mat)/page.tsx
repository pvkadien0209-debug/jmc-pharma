import { Building2, Users, BookOpen } from "lucide-react";
export default function TrangChu() {
  const O = [
    { href: "/crm/quan-tri", I: Building2, ten: "Quản trị công ty", mo: "Kết quả kinh doanh, cảnh báo hồ sơ và pháp lý, tra cứu, hóa đơn, sổ sách, khách nợ." },
    { href: "/crm/ban-hang", I: Users, ten: "Bán hàng", mo: "Doanh số theo nhân viên và khách hàng, chỉ tiêu tháng, phễu cơ hội bán hàng." },
    { href: "/crm/thuat-ngu", I: BookOpen, ten: "Giải thích thuật ngữ", mo: "NKC, tài khoản 511, Nợ/Có… là gì, giải thích bằng lời thường." },
  ];
  return (
    <section>
      <h1 className="mb-4 font-display text-2xl font-extrabold text-slate-800">Chào anh, chọn phần cần xem</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{O.map(({ href, I, ten, mo }) => <a key={href} href={href} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
        <I className="mb-3 h-9 w-9 rounded-lg bg-sky-100 p-2 text-sky-700" /><h2 className="font-display text-lg font-bold text-slate-800 group-hover:text-sky-700">{ten}</h2><p className="mt-1 text-sm text-slate-600">{mo}</p></a>)}</div>
    </section>
  );
}
