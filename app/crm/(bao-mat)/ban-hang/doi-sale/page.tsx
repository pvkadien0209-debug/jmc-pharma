import { getDb } from "@/lib/mongodb";
import { safe } from "@/lib/fmt";
import { danhSachNV } from "@/lib/ban-hang";
import { themNV, doiTrangThaiNV, luuChiTieu } from "../actions";
import SortTable from "@/components/crm/SortTable";
import { TieuDe } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
export default async function DoiSale({ searchParams }: { searchParams: { thang?: string } }) {
  const db = await getDb();
  const thang = safe(searchParams.thang, /^\d{4}-\d{2}$/, new Date().toISOString().slice(0, 7));
  const [tatCa, ct] = await Promise.all([danhSachNV(db, true), db.collection("chi_tieu").find({ thang }).toArray()]);
  const ctM = new Map(ct.map((x) => [String(x.nv), Number(x.doanhSo)]));
  const dangLam = tatCa.filter((n) => n.active);
  const inp = "rounded border border-slate-300 px-2 py-1.5 text-sm";
  return (
    <section>
      <TieuDe ten="Đội sale và chỉ tiêu" mo="Thêm nhân viên kinh doanh, đặt chỉ tiêu doanh số từng tháng." />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-800">Nhân viên kinh doanh</h2>
          <form action={themNV} className="grid gap-2 rounded-xl bg-white p-3 shadow-sm sm:grid-cols-2">
            <input name="ten" required placeholder="Họ tên" className={inp} /><input name="ma" placeholder="Mã NV (để trống tự tạo)" className={inp} />
            <input name="khuVuc" placeholder="Khu vực / kênh" className={inp} /><button className="rounded bg-sky-600 px-3 py-1.5 text-sm text-white">Thêm / sửa</button></form>
          <SortTable rows={tatCa.map((n) => ({ ten: String(n.ten), ma: String(n._id), kv: String(n.khuVuc || ""), tt: n.active ? "1" : "0", _cls: n.active ? "" : "bg-slate-50 text-slate-400" }))} action={doiTrangThaiNV}
            rong="Chưa có nhân viên nào." cols={[{ k: "ten", t: "Họ tên" }, { k: "ma", t: "Mã", an: "md" }, { k: "kv", t: "Khu vực" }, { k: "tt", t: "Trạng thái", chon: { ten: "active", opts: [{ v: "1", l: "Đang làm" }, { v: "0", l: "Đã nghỉ" }], an: { ma: "ma" } } }]} />
        </div>
        <div className="space-y-3">
          <form className="flex flex-wrap items-end gap-2"><h2 className="mr-2 font-display text-lg font-bold text-slate-800">Chỉ tiêu doanh số tháng</h2>
            <input type="month" name="thang" defaultValue={thang} className={inp} /><button className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm">Chọn tháng</button></form>
          <form action={luuChiTieu} className="space-y-2 text-sm"><input type="hidden" name="thang" value={thang} />
            {dangLam.map((n) => <label key={String(n._id)} className="flex items-center justify-between gap-2 rounded-lg bg-white p-2 shadow-sm">
              <span>{String(n.ten)}</span><input name={`ct_${String(n._id)}`} defaultValue={ctM.get(String(n._id)) || ""} inputMode="numeric" placeholder="đồng, trước thuế" className={`w-40 text-right ${inp}`} /></label>)}
            {dangLam.length ? <button className="rounded bg-sky-600 px-3 py-1.5 text-white">Lưu chỉ tiêu {thang.split("-").reverse().join("/")}</button> : <p className="text-slate-500">Thêm nhân viên trước.</p>}
          </form>
        </div>
      </div>
    </section>
  );
}
