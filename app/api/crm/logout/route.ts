import { logout } from "@/lib/auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  await logout();
  return Response.redirect(new URL("/crm/login", req.url), 303);
}
