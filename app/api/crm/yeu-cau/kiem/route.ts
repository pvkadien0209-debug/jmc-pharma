import { cungNguon, kiemYeuCau } from "@/lib/dang-nhap-mail";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// may hoi 5 giay/lan: ma (tren link) + ma may (localStorage) gui trong than POST, khong qua URL
export async function POST(req: Request) {
  if (!cungNguon(req)) return Response.json({ kq: "het_han" }, { status: 403 });
  let b: { ma?: string; maMay?: string } = {}; try { b = await req.json(); } catch {}
  try { return Response.json({ kq: await kiemYeuCau(String(b.ma || ""), String(b.maMay || "")) }); }
  catch (e) { console.error("[crm kiem]", (e as Error).message); return Response.json({ kq: "loi" }, { status: 500 }); }
}
