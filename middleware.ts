import { NextResponse, type NextRequest } from "next/server";
// Chi chay cho /crm va /api/crm: gan duong dan de ghi nhat ky, cam may tim kiem, cam nhung khung.
export function middleware(req: NextRequest) {
  const h = new Headers(req.headers);
  h.set("x-crm-path", req.nextUrl.pathname);
  const res = NextResponse.next({ request: { headers: h } });
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("X-Frame-Options", "SAMEORIGIN"); // chi cho phep cua so chi tiet (pop-up) cua chinh web
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
export const config = { matcher: ["/crm/:path*", "/api/crm/:path*"] };
