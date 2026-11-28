"use server";
import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/mongodb";
import { currentUser, logAccess } from "@/lib/auth";
import { GIAI_DOAN } from "@/lib/ban-hang";

async function canQuyen() { const u = await currentUser(); if (!u) throw new Error("Chua dang nhap"); return u; }
const s = (f: FormData, k: string, max = 120) => String(f.get(k) ?? "").trim().slice(0, max);
const so = (f: FormData, k: string) => { const n = Number(String(f.get(k) ?? "").replace(/[.,\s]/g, "")); return Number.isFinite(n) && n >= 0 ? n : 0; };
const thangOk = (t: string) => /^\d{4}-\d{2}$/.test(t);

export async function themNV(f: FormData) {
  const u = await canQuyen(); const ten = s(f, "ten", 80); if (!ten) return;
  const ma = s(f, "ma", 20).toUpperCase().replace(/[^A-Z0-9-]/g, "") || ten.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 12);
  await (await getCollection("nhan_vien_sale")).updateOne({ _id: ma as never }, { $set: { ten, khuVuc: s(f, "khuVuc", 60), active: true, capNhat: new Date() }, $setOnInsert: { taoLuc: new Date() } }, { upsert: true });
  await logAccess("sua_nv_sale", u.username, { ma }); revalidatePath("/crm/ban-hang", "layout");
}
export async function doiTrangThaiNV(f: FormData) {
  const u = await canQuyen(); const ma = s(f, "ma", 20);
  await (await getCollection("nhan_vien_sale")).updateOne({ _id: ma as never }, { $set: { active: s(f, "active") === "1", capNhat: new Date() } });
  await logAccess("sua_nv_sale", u.username, { ma }); revalidatePath("/crm/ban-hang", "layout");
}
export async function luuChiTieu(f: FormData) {
  const u = await canQuyen(); const thang = s(f, "thang", 7); if (!thangOk(thang)) return;
  const c = await getCollection("chi_tieu");
  for (const [k, v] of Array.from(f.entries())) {
    if (!k.startsWith("ct_")) continue; const nv = k.slice(3, 23); const n = so(f, k);
    await c.updateOne({ _id: `${thang}|${nv}` as never }, { $set: { thang, nv, doanhSo: n, capNhat: new Date(), boi: u.username } }, { upsert: true });
    void v;
  }
  await logAccess("sua_chi_tieu", u.username, { thang }); revalidatePath("/crm/ban-hang", "layout");
}
export async function ganNV(f: FormData) {
  const u = await canQuyen(); const kh = s(f, "kh", 200); if (!kh) return;
  await (await getCollection("khach_hang_gan")).updateOne({ _id: kh as never }, { $set: { nv: s(f, "nv", 20), ten: s(f, "ten", 200), capNhat: new Date(), boi: u.username } }, { upsert: true });
  await logAccess("gan_kh_nv", u.username, { kh }); revalidatePath("/crm/ban-hang", "layout");
}
export async function themCoHoi(f: FormData) {
  const u = await canQuyen(); const kh = s(f, "khachHang", 200); if (!kh) return;
  const gd = s(f, "giaiDoan", 40); const giaiDoan = (GIAI_DOAN as readonly string[]).includes(gd) ? gd : GIAI_DOAN[0];
  await (await getCollection("co_hoi")).insertOne({ khachHang: kh, nv: s(f, "nv", 20), sanPham: s(f, "sanPham", 200), giaTri: so(f, "giaTri"), giaiDoan,
    ngayDuKien: s(f, "ngayDuKien", 10), ghiChu: s(f, "ghiChu", 500), taoLuc: new Date(), capNhat: new Date(), lichSu: [{ luc: new Date(), giaiDoan, boi: u.username }] });
  await logAccess("them_co_hoi", u.username, { kh }); revalidatePath("/crm/ban-hang", "layout");
}
export async function doiGiaiDoan(f: FormData) {
  const u = await canQuyen(); const id = s(f, "id", 30); if (!ObjectId.isValid(id)) return;
  const gd = s(f, "giaiDoan", 40); if (!(GIAI_DOAN as readonly string[]).includes(gd)) return;
  await (await getCollection("co_hoi")).updateOne({ _id: new ObjectId(id) }, { $set: { giaiDoan: gd, capNhat: new Date() }, $push: { lichSu: { luc: new Date(), giaiDoan: gd, boi: u.username } } as never });
  await logAccess("doi_giai_doan", u.username, { id, gd }); revalidatePath("/crm/ban-hang", "layout");
}
