import { getCollection } from "@/lib/mongodb";
import SortTable from "@/components/crm/SortTable";
import { TieuDe } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
const TEN: Record<string, string> = { view: "xem trang", login_ok: "đăng nhập", login_fail: "đăng nhập sai", logout: "đăng xuất", login_locked: "bị khóa tạm" };
export default async function AccessLog() {
  const ds = await (await getCollection("access_log")).find({}, { projection: { _id: 0 } }).sort({ at: -1 }).limit(300).toArray();
  const rows = ds.map((r) => ({ luc: new Date(r.at).toISOString(), hien: new Date(r.at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }), hd: TEN[String(r.action)] || String(r.action),
    u: String(r.user ?? ""), ip: String(r.ip ?? ""), p: String(r.path ?? ""), _cls: String(r.action).includes("fail") || String(r.action).includes("lock") ? "bg-red-50" : "" }));
  return (
    <section>
      <TieuDe ten="Nhật ký truy cập" mo="300 lượt gần nhất: ai đăng nhập, xem trang nào, từ địa chỉ IP nào. Tự xóa sau 400 ngày." />
      <SortTable rows={rows} cols={[{ k: "hien", t: "Lúc", sx: "luc" }, { k: "hd", t: "Hành động" }, { k: "u", t: "Tài khoản" }, { k: "ip", t: "IP", an: "md" }, { k: "p", t: "Trang", an: "md" }]} />
    </section>
  );
}
