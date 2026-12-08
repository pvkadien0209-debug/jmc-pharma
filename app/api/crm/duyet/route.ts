import { cungNguon, duyetYeuCau, VAI_TRO } from "@/lib/dang-nhap-mail";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// nut Duyet/Tu choi tren trang /crm/duyet (POST, de trinh quet link cua hop thu khong tu duyet)
export async function POST(req: Request) {
  if (!cungNguon(req)) return new Response("Khong hop le", { status: 403 });
  const f = await req.formData();
  const m = String(f.get("m") || ""), t = String(f.get("t") || ""), hd = String(f.get("hd") || "");
  const role = hd.startsWith("duyet:") && (VAI_TRO as readonly string[]).includes(hd.slice(6)) ? hd.slice(6) : null; // nut "duyet:<vai tro>" hoac "tu_choi"
  if (!role && hd !== "tu_choi") return new Response("Khong hop le", { status: 400 });
  const dongY = !!role; const ok = await duyetYeuCau(m, t, role, Number(f.get("ngay") || 1));
  return Response.redirect(new URL(`/crm/duyet?m=${encodeURIComponent(m)}&t=${encodeURIComponent(t)}&xong=${ok ? (dongY ? "duyet" : "tu_choi") : "khong"}`, req.url), 303);
}
