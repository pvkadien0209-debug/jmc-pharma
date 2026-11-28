import { getDb } from "@/lib/mongodb";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const t0 = Date.now();
  try { const db = await getDb(); await db.command({ ping: 1 }); return Response.json({ ok: true, db: db.databaseName, ms: Date.now() - t0 }); }
  catch (e) { return Response.json({ ok: false, error: (e as Error).message, ms: Date.now() - t0 }, { status: 500 }); }
}
