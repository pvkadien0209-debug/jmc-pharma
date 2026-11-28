import { getDb } from "@/lib/mongodb";
import { vnd } from "@/lib/fmt";
import { danhSachNV, GIAI_DOAN } from "@/lib/ban-hang";
import { themCoHoi, doiGiaiDoan } from "../actions";
import SortTable from "@/components/crm/SortTable";
import { TieuDe, GiaiThich } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
export default async function CoHoi({ searchParams }: { searchParams: { nv?: string } }) {
  const db = await getDb(); const nv = await danhSachNV(db);
  const loc = typeof searchParams.nv === "string" && searchParams.nv ? { nv: searchParams.nv } : {};
  const ds = await db.collection("co_hoi").find(loc).sort({ capNhat: -1 }).limit(500).toArray();
  const pheu = GIAI_DOAN.map((g) => ({ g, n: ds.filter((d) => d.giaiDoan === g).length, v: ds.filter((d) => d.giaiDoan === g).reduce((s, d) => s + (d.giaTri || 0), 0) }));
  const max = Math.max(1, ...pheu.map((p) => p.n));
  const tenNV = (m: string) => String(nv.find((n) => String(n._id) === m)?.ten || m || "");
  const rows = ds.map((d) => ({ kh: d.khachHang, _phu: d.sanPham, nv: tenNV(d.nv), gt: d.giaTri, ngay: d.ngayDuKien, gc: d.ghiChu, gd: d.giaiDoan, _gd: GIAI_DOAN.indexOf(d.giaiDoan), id: String(d._id) }));
  const inp = "rounded border border-slate-300 px-2 py-1.5 text-sm";
  const chip = (h: string, l: string, on: boolean) => <a key={h} href={h} className={`rounded-full px-3 py-1 text-sm ${on ? "bg-sky-600 text-white" : "border border-slate-300 bg-white"}`}>{l}</a>;
  return (
    <section>
      <TieuDe ten="Cơ hội bán hàng" mo="Theo dõi từng khách đang chào hàng: đang ở bước nào, giá trị dự kiến, ai phụ trách." />
      <div className="mb-3 flex flex-wrap gap-2">{chip("/crm/ban-hang/co-hoi", "Tất cả", !searchParams.nv)}{nv.map((n) => chip(`/crm/ban-hang/co-hoi?nv=${n._id}`, String(n.ten), searchParams.nv === String(n._id)))}</div>
      <div className="mb-5 space-y-1.5 rounded-xl border border-slate-200 bg-white p-3">{pheu.map((p) => <div key={p.g} className="grid grid-cols-[7.5rem_1fr] items-center gap-2 text-sm sm:grid-cols-[10rem_1fr_12rem]">
        <span className="truncate">{p.g}</span><div className={`h-5 rounded ${p.g === "Thua" ? "bg-slate-400" : p.g === "Ký hợp đồng" ? "bg-emerald-500" : "bg-sky-600"}`} style={{ width: `${Math.max(2, (100 * p.n) / max)}%` }} />
        <span className="col-span-2 text-xs text-slate-600 sm:col-span-1">{p.n} cơ hội, {vnd(p.v)} đ</span></div>)}</div>
      <details className="mb-5 rounded-xl border border-sky-200 bg-white p-3" open={!ds.length}><summary className="cursor-pointer font-medium text-sky-800">+ Thêm cơ hội mới</summary>
        <form action={themCoHoi} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <input name="khachHang" required placeholder="Khách hàng / bệnh viện" className={inp} /><input name="sanPham" placeholder="Sản phẩm" className={inp} />
          <input name="giaTri" inputMode="numeric" placeholder="Giá trị dự kiến (đồng)" className={inp} />
          <select name="nv" className={inp}><option value="">NV phụ trách</option>{nv.map((n) => <option key={String(n._id)} value={String(n._id)}>{String(n.ten)}</option>)}</select>
          <select name="giaiDoan" className={inp}>{GIAI_DOAN.map((g) => <option key={g}>{g}</option>)}</select>
          <label className="flex items-center gap-2 text-xs text-slate-500">Dự kiến ký<input name="ngayDuKien" type="date" className={`flex-1 ${inp}`} /></label>
          <input name="ghiChu" placeholder="Ghi chú" className={`${inp} sm:col-span-2`} /><button className="rounded bg-sky-600 px-3 py-1.5 text-white">Thêm cơ hội</button>
        </form></details>
      <GiaiThich><p>Đổi bước ở cột “Bước” rồi bấm <b>Lưu</b>; hệ thống ghi lại lịch sử ai đổi, lúc nào. Bấm tiêu đề cột để sắp xếp, ví dụ theo giá trị lớn nhất.</p></GiaiThich>
      <SortTable rows={rows} action={doiGiaiDoan} rong="Chưa có cơ hội nào. Bấm “Thêm cơ hội mới” ở trên." cols={[{ k: "kh", t: "Khách hàng" }, { k: "nv", t: "Phụ trách", an: "md" }, { k: "gt", t: "Giá trị", so: true },
        { k: "ngay", t: "Dự kiến ký", an: "md" }, { k: "gc", t: "Ghi chú", an: "lg" }, { k: "gd", t: "Bước", chon: { ten: "giaiDoan", opts: GIAI_DOAN.map((g) => ({ v: g, l: g })), an: { id: "id" } } }]} />
    </section>
  );
}
