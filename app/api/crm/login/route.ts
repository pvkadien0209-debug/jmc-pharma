import { login } from "@/lib/auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  // Chan gui form tu trang khac
  const origin = req.headers.get("origin"); const host = req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return Response.json({ ok: false }, { status: 403 });
  let body: { username?: string; password?: string } = {};
  try { body = await req.json(); } catch {}
  const u = String(body.username || "").slice(0, 64), p = String(body.password || "").slice(0, 256);
  if (!u || !p) return Response.json({ ok: false, msg: "Thieu ten hoac mat khau" }, { status: 400 });
  try {
    const r = await login(u, p);
    if (r === "ok") return Response.json({ ok: true });
    if (r === "locked") return Response.json({ ok: false, msg: "Tam khoa 15 phut do sai nhieu lan" }, { status: 429 });
    await new Promise((x) => setTimeout(x, 800));
    return Response.json({ ok: false, msg: "Sai ten dang nhap hoac mat khau" }, { status: 401 });
  } catch (e) {
    // ghi ly do vao log may chu (Vercel > Logs), khong lo ra trinh duyet
    console.error("[crm login] loi:", (e as Error).message);
    return Response.json({ ok: false, msg: "Loi may chu: chua ket noi duoc co so du lieu" }, { status: 500 });
  }
}
