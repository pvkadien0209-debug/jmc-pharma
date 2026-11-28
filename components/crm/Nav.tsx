"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X, LogOut } from "lucide-react";

const NHOM = [
  { ten: "Quản trị công ty", ds: [["/crm/quan-tri", "Tổng quan"], ["/crm/quan-tri/kiem-tra", "Cảnh báo"], ["/crm/quan-tri/tra-cuu", "Tra cứu"], ["/crm/quan-tri/hoa-don", "Hóa đơn"],
    ["/crm/quan-tri/so", "Sổ kế toán"], ["/crm/quan-tri/cong-no", "Khách nợ"], ["/crm/quan-tri/nhat-ky", "Nhật ký truy cập"]] },
  { ten: "Bán hàng", ds: [["/crm/ban-hang", "Doanh số"], ["/crm/ban-hang/khach-hang", "Khách hàng"], ["/crm/ban-hang/co-hoi", "Cơ hội"], ["/crm/ban-hang/doi-sale", "Đội sale, chỉ tiêu"]] },
  { ten: "Trợ giúp", ds: [["/crm/thuat-ngu", "Giải thích thuật ngữ"]] },
];
export default function Nav({ user }: { user: string }) {
  const p = usePathname(); const [mo, setMo] = useState(false);
  const dang = (h: string) => (h === "/crm/quan-tri" || h === "/crm/ban-hang" ? p === h : p.startsWith(h));
  const Link = ({ h, l }: { h: string; l: string }) => <a href={h} className={`block rounded-md px-3 py-2 text-sm ${dang(h) ? "bg-sky-600 text-white" : "text-slate-700 hover:bg-slate-100"}`}>{l}</a>;
  const LogoutForm = () => <form action="/api/crm/logout" method="post"><button className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"><LogOut size={16} />Đăng xuất ({user})</button></form>;
  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-white/95 px-4 py-2 backdrop-blur lg:hidden">
        <a href="/crm" className="font-display text-lg font-extrabold text-sky-700">JMC CRM</a>
        <button onClick={() => setMo(!mo)} aria-label="Menu" className="rounded p-2 hover:bg-slate-100">{mo ? <X /> : <Menu />}</button>
      </header>
      <aside className={`${mo ? "block" : "hidden"} fixed inset-x-0 top-12 z-20 max-h-[calc(100vh-3rem)] overflow-y-auto border-b bg-white p-3 shadow-lg lg:sticky lg:top-0 lg:block lg:h-screen lg:max-h-none lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r lg:shadow-none`}>
        <a href="/crm" className="mb-4 hidden px-3 font-display text-xl font-extrabold text-sky-700 lg:block">JMC CRM</a>
        {NHOM.map((n) => <div key={n.ten} className="mb-4"><div className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{n.ten}</div>
          {n.ds.map(([h, l]) => <Link key={h} h={h} l={l} />)}</div>)}
        <LogoutForm />
      </aside>
    </>
  );
}
