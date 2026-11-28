import { getDb } from "@/lib/mongodb";
import { timRe, kd } from "@/lib/fmt";
import { danhSachNV, doanhSoKH } from "@/lib/ban-hang";
import { ganNV } from "../actions";
import SortTable from "@/components/crm/SortTable";
import { TieuDe, GiaiThich } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
export default async function KhachHang({ searchParams }: { searchParams: { q?: string; loc?: string } }) {
  const db = await getDb(); const nam = new Date().getFullYear();
  const [nv, tatCa, namNay, namTruoc] = await Promise.all([danhSachNV(db), doanhSoKH(db, "0000-00", "9999-12"), doanhSoKH(db, `${nam}-01`, `${nam}-12`), doanhSoKH(db, `${nam - 1}-01`, `${nam - 1}-12`)]);
  const m1 = new Map(namNay.map((k) => [k._id, k.v])), m0 = new Map(namTruoc.map((k) => [k._id, k.v]));
  const re = searchParams.q ? new RegExp(timRe(searchParams.q)) : null; const homNay = Date.now();
  const rows = tatCa.filter((k) => (!re || re.test(kd(`${k.ten} ${k.mst}`))) && (searchParams.loc !== "chua" || !k.nv) && (searchParams.loc !== "lau" || (homNay - Date.parse(k.cuoi)) / 864e5 > 90))
    .map((k) => { const lau = Math.round((homNay - Date.parse(k.cuoi)) / 864e5);
      return { ten: k.ten, _phu: k.mst, kh: k._id, tenKH: k.ten, v0: m0.get(k._id) || 0, v1: m1.get(k._id) || 0, tong: k.v, cuoi: k.cuoi, lau, nv: k.nv || "", _q: `/crm/xem/khach-hang?k=${encodeURIComponent(k._id)}`, _cls: lau > 90 ? "bg-red-50" : "" }; });
  const chip = (v: string, l: string) => <a href={`?loc=${v}`} className={`rounded-full px-3 py-1 text-sm ${(searchParams.loc || "") === v ? "bg-sky-600 text-white" : "border border-slate-300 bg-white"}`}>{l}</a>;
  return (
    <section>
      <TieuDe ten={`Khách hàng (${rows.length})`} mo="Danh sách khách đã mua hàng (theo hóa đơn), doanh số từng năm và nhân viên phụ trách." />
      <form className="mb-3 flex flex-wrap items-center gap-2"><input name="q" defaultValue={searchParams.q || ""} placeholder="Tìm tên, MST" className="w-full max-w-xs rounded border border-slate-300 px-3 py-1.5 text-sm" />
        <button className="rounded bg-sky-600 px-3 py-1.5 text-sm text-white">Tìm</button>{chip("", "Tất cả")}{chip("chua", "Chưa gán NV")}{chip("lau", "Quá 90 ngày chưa mua")}</form>
      <GiaiThich><p>Bấm tên khách để mở cửa sổ chi tiết: đơn hàng, công nợ, hợp đồng, so sánh theo tháng. Chọn nhân viên ở cột “NV phụ trách” rồi bấm <b>Lưu</b> để gán khách cho nhân viên; doanh số của khách sẽ tính cho người đó. Dòng tô đỏ là khách quá 90 ngày chưa mua lại, nên gọi chăm sóc.</p></GiaiThich>
      <SortTable rows={rows} action={ganNV} cols={[{ k: "ten", t: "Khách hàng", href: "_q" }, { k: "v0", t: String(nam - 1), so: true, an: "md" }, { k: "v1", t: String(nam), so: true }, { k: "tong", t: "Tổng từ trước", so: true, an: "lg" },
        { k: "cuoi", t: "Mua gần nhất", an: "md" }, { k: "lau", t: "Số ngày chưa mua", so: true, an: "lg" },
        { k: "nv", t: "NV phụ trách", chon: { ten: "nv", opts: [{ v: "", l: "(chưa gán)" }, ...nv.map((n) => ({ v: String(n._id), l: String(n.ten) }))], an: { kh: "kh", ten: "tenKH" } } }]} />
    </section>
  );
}
