import { createReadStream, statSync } from "node:fs";
import { Readable } from "node:stream";
import path from "node:path";
import { currentUser, logAccess } from "@/lib/auth";
import { getCollection } from "@/lib/mongodb";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Mo tep hoa don/chung tu tren Drive. Chi tep co trong muc luc ho_so; chi chay khi web chay tren may co o G:.
const GOC = process.env.JMC_GOC || "G:\\My Drive\\JMC-Docs\\Chuan-hoa";
const LOAI: Record<string, string> = { pdf: "application/pdf", xml: "text/xml; charset=utf-8", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };
export async function GET(req: Request) {
  const u = await currentUser(); if (!u) return new Response("Chua dang nhap", { status: 401 });
  const p = (new URL(req.url).searchParams.get("p") || "").slice(0, 400);
  if (!p || p.includes("..") || path.isAbsolute(p)) return new Response("Duong dan khong hop le", { status: 400 });
  const co = await (await getCollection("ho_so")).findOne({ duongDan: p }, { projection: { _id: 1 } });
  if (!co) return new Response("Tep khong co trong muc luc ho so", { status: 404 });
  const full = path.join(GOC, p);
  if (!full.startsWith(path.resolve(GOC))) return new Response("Duong dan khong hop le", { status: 400 });
  let st; try { st = statSync(full); } catch { return new Response("Khong mo duoc tep: web phai chay tren may co o Drive (G:). Duong dan: " + full, { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } }); }
  await logAccess("mo_tep", u.username, { p });
  const duoi = (p.match(/\.([a-z0-9]+)$/i) || ["", ""])[1].toLowerCase();
  return new Response(Readable.toWeb(createReadStream(full)) as ReadableStream, { headers: { "Content-Type": LOAI[duoi] || "application/octet-stream", "Content-Length": String(st.size),
    "Content-Disposition": `${LOAI[duoi] ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(path.basename(full))}`, "X-Content-Type-Options": "nosniff" } });
}
