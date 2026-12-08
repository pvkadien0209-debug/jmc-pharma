import "server-only";
import { randomBytes, scrypt as _scrypt, timingSafeEqual, createHash } from "crypto";
import { promisify } from "util";
import { cookies, headers } from "next/headers";
import { getCollection } from "@/lib/mongodb";

const scrypt = promisify(_scrypt) as (p: string, s: Buffer, k: number, o: object) => Promise<Buffer>;
const N = 16384, R = 8, P = 1, KEYLEN = 64;
export const COOKIE = "jmc_crm";
const SESSION_HOURS = 72; // dang nhap bang mat khau: giu 3 ngay (Dien 07/12/2026); bang ma hash duyet qua mail: 1 ngay (lib/dang-nhap-mail.ts)
const MAX_FAIL = 5, LOCK_MIN = 15;

// Chuoi bam: scrypt$N$r$p$saltHex$hashHex (giong cach scripts/tao-tai-khoan.mjs)
export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const h = await scrypt(pw.normalize("NFC"), salt, KEYLEN, { N, r: R, p: P });
  return `scrypt$${N}$${R}$${P}$${salt.toString("hex")}$${h.toString("hex")}`;
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const parts = (stored || "").split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltHex, hashHex] = parts;
  const want = Buffer.from(hashHex, "hex");
  const got = await scrypt(pw.normalize("NFC"), Buffer.from(saltHex, "hex"), want.length, { N: +n, r: +r, p: +p });
  return got.length === want.length && timingSafeEqual(got, want);
}

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export function clientInfo() {
  const h = headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "?";
  return { ip, ua: (h.get("user-agent") || "").slice(0, 200), path: h.get("x-crm-path") || "" };
}

export async function logAccess(action: string, user: string | null, extra: Record<string, unknown> = {}) {
  const { ip, ua, path } = clientInfo();
  try {
    await (await getCollection("access_log")).insertOne({ at: new Date(), action, user, ip, ua, path, ...extra });
  } catch { /* khong de loi ghi nhat ky lam hong trang */ }
}

export async function isLocked(username: string): Promise<boolean> {
  const { ip } = clientInfo();
  const since = new Date(Date.now() - LOCK_MIN * 60_000);
  const n = await (await getCollection("access_log")).countDocuments({
    action: "login_fail", at: { $gte: since }, $or: [{ user: username }, { ip }],
  });
  return n >= MAX_FAIL;
}

export type CrmUser = { username: string; role: string; name?: string };

export async function login(username: string, password: string): Promise<"ok" | "fail" | "locked"> {
  username = username.trim().toLowerCase();
  if (await isLocked(username)) { await logAccess("login_locked", username); return "locked"; }
  const u = await (await getCollection("users")).findOne({ username, active: { $ne: false } });
  const ok = !!u && (await verifyPassword(password, String(u.passwordHash || "")));
  if (!ok) { await logAccess("login_fail", username); return "fail"; }
  await taoPhien(username, String(u!.role || "admin"), SESSION_HOURS, "mat_khau");
  await (await getCollection("users")).updateOne({ _id: u!._id }, { $set: { lastLoginAt: new Date() } });
  await logAccess("login_ok", username);
  return "ok";
}

// tao phien + cookie; cach = mat_khau | ma_hash
export async function taoPhien(username: string, role: string, gio: number, cach: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + gio * 3600_000);
  await (await getCollection("sessions")).insertOne({ tokenHash: sha(token), username, role, cach, createdAt: new Date(), expiresAt });
  cookies().set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", expires: expiresAt });
}

export async function currentUser(): Promise<CrmUser | null> {
  const token = cookies().get(COOKIE)?.value;
  if (!token) return null;
  const s = await (await getCollection("sessions")).findOne({ tokenHash: sha(token), expiresAt: { $gt: new Date() } });
  if (!s) return null;
  return { username: String(s.username), role: String(s.role || "admin") };
}

export async function logout() {
  const token = cookies().get(COOKIE)?.value;
  const u = await currentUser();
  if (token) await (await getCollection("sessions")).deleteOne({ tokenHash: sha(token) });
  cookies().delete(COOKIE);
  await logAccess("logout", u?.username ?? null);
}
