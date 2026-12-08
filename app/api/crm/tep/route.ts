import { currentUser, logAccess } from "@/lib/auth";
import { getCollection } from "@/lib/mongodb";
import { linkDrive } from "@/lib/xin-tep";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Mo tep goc: web khong luu tep, chuyen sang Google Drive. Quyen xem do Drive quyet (anh duyet tren Drive).
export async function GET(req: Request) {
  const u = await currentUser(); if (!u) return new Response("Chua dang nhap", { status: 401 });
  const p = (new URL(req.url).searchParams.get("p") || "").slice(0, 400);
  if (!p || p.includes("..")) return new Response("Duong dan khong hop le", { status: 400 });
  const h = await (await getCollection("ho_so")).findOne({ duongDan: p }, { projection: { driveId: 1 } });
  if (!h) return new Response("Tep khong co trong muc luc ho so", { status: 404 });
  await logAccess("mo_tep", u.username, { p });
  return Response.redirect(linkDrive(p, String(h.driveId || "")), 302);
}
