import "server-only";
import type { Db } from "mongodb";
// API strict cua Atlas khong cho "distinct": gom bang aggregate
const khac = async (db: Db, ten: string, truong: string, loc: Record<string, unknown> = {}) =>
  (await db.collection(ten).aggregate([{ $match: loc }, { $group: { _id: "$" + truong } }]).toArray()).map((x) => x._id).filter((x) => x !== null && x !== undefined);
// Tien ich theo THANG cho nguoi quan ly (Dien 08/12/2026: luon mo san thang gan nhat co so lieu).
export const lui = (t: string, n: number) => { let [y, m] = t.split("-").map(Number); m -= n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return `${y}-${String(m).padStart(2, "0")}`; };
export const tenThang = (t: string) => `${Number(t.slice(5))}/${t.slice(0, 4)}`;
export const cuoiThangNgay = (t: string) => { const [y, m] = t.split("-").map(Number); return `${t}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`; };
// cac thang co so lieu (hoa don ban hoac so NKC)
export async function thangCoSoLieu(db: Db): Promise<string[]> {
  const [a, b] = await Promise.all([khac(db, "hoa_don", "thang", { loai: "BAN" }), khac(db, "nkc", "thang")]);
  return Array.from(new Set([...a, ...b].map(String).filter((x) => /^\d{4}-\d{2}$/.test(x)))).sort();
}
// thang dang xem: ?t= hop le, khong thi thang gan nhat co so lieu
export async function thangDangXem(db: Db, t?: string) {
  const ds = await thangCoSoLieu(db);
  const gan = ds[ds.length - 1] || new Date().toISOString().slice(0, 7);
  return { t: typeof t === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(t) ? t : gan, gan, ds };
}
// ty le thay doi a so voi b
export const doi = (a: number, b: number) => (b ? Math.round((100 * (a - b)) / Math.abs(b)) : null);
// ---- KY XEM: thang (?t=) | quy (?q=YYYY-Qn) | tuy chon (?tu=&den=) ----
const pad2 = (n: number) => String(n).padStart(2, "0");
const ngay = (d: Date) => `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
const congNgay = (s: string, n: number) => ngay(new Date(Date.parse(s + "T00:00:00Z") + n * 86400_000));
const luiNam = (s: string) => { const y = Number(s.slice(0, 4)) - 1; const r = `${y}${s.slice(4)}`; return r.endsWith("-02-29") ? `${y}-02-28` : r; };
export type Ky = { kieu: "thang" | "quy" | "tuy"; tu: string; den: string; nhan: string; nam: number; t?: string; q?: number;
  truoc: { tu: string; den: string; nhan: string }; cungKy: { tu: string; den: string }; lui: string; toi: string };
const kyThang = (t: string) => ({ tu: `${t}-01`, den: cuoiThangNgay(t) });
const kyQuy = (y: number, q: number) => ({ tu: `${y}-${pad2(q * 3 - 2)}-01`, den: cuoiThangNgay(`${y}-${pad2(q * 3)}`) });
export function docKy(sp: Record<string, string | undefined>, gan: string): Ky {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if (sp.tu && sp.den && re.test(sp.tu) && re.test(sp.den)) {
    let [a, b] = [sp.tu, sp.den]; if (a > b) [a, b] = [b, a]; const n = Math.round((Date.parse(b) - Date.parse(a)) / 86400_000) + 1;
    const tTu = congNgay(a, -n), tDen = congNgay(a, -1); const d = (s: string) => s.split("-").reverse().join("/");
    return { kieu: "tuy", tu: a, den: b, nhan: `${d(a)} – ${d(b)}`, nam: Number(b.slice(0, 4)), truoc: { tu: tTu, den: tDen, nhan: `${n} ngày trước đó` }, cungKy: { tu: luiNam(a), den: luiNam(b) },
      lui: `?tu=${tTu}&den=${tDen}`, toi: `?tu=${congNgay(b, 1)}&den=${congNgay(b, n)}` };
  }
  const mq = String(sp.q || "").match(/^(\d{4})-Q([1-4])$/);
  if (mq) { const y = +mq[1], q = +mq[2]; const k = kyQuy(y, q); const [py, pq] = q === 1 ? [y - 1, 4] : [y, q - 1]; const [ny, nq] = q === 4 ? [y + 1, 1] : [y, q + 1];
    return { kieu: "quy", ...k, nhan: `Quý ${q}/${y}`, nam: y, q, truoc: { ...kyQuy(py, pq), nhan: `quý ${pq}/${py}` }, cungKy: kyQuy(y - 1, q), lui: `?q=${py}-Q${pq}`, toi: `?q=${ny}-Q${nq}` }; }
  const t = typeof sp.t === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.t) ? sp.t : gan;
  return { kieu: "thang", ...kyThang(t), nhan: `Tháng ${tenThang(t)}`, nam: Number(t.slice(0, 4)), t, truoc: { ...kyThang(lui(t, 1)), nhan: `tháng ${tenThang(lui(t, 1))}` },
    cungKy: kyThang(lui(t, 12)), lui: `?t=${lui(t, 1)}`, toi: `?t=${lui(t, -1)}` };
}
export const thangTrongKy = (tu: string, den: string) => { const o: string[] = []; let x = tu.slice(0, 7); while (x <= den.slice(0, 7) && o.length < 240) { o.push(x); x = lui(x, -1); } return o; };
