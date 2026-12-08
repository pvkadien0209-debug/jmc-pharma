import { cungNguon, taoYeuCau } from "@/lib/dang-nhap-mail";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  if (!cungNguon(req)) return Response.json({ ok: false }, { status: 403 });
  let b: { maMay?: string } = {}; try { b = await req.json(); } catch {}
  try { const r = await taoYeuCau(String(b.maMay || "")); return Response.json(r, { status: r.ok ? 200 : 429 }); }
  catch (e) { console.error("[crm yeu-cau]", (e as Error).message); return Response.json({ ok: false, msg: "Loi may chu" }, { status: 500 }); }
}
