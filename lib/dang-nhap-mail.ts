import "server-only";
import { randomBytes } from "crypto";
import nodemailer from "nodemailer";
import { getCollection } from "@/lib/mongodb";
import { sha, taoPhien, logAccess, clientInfo } from "@/lib/auth";
// Dang nhap bang ma hash duyet qua mail (Dien 07/12/2026):
//  - may bam "Yeu cau dang nhap": web tao ma (hien tren link ?ma=) + may tu sinh ma may (chi o localStorage, chi gui len dang bam);
//  - mail gui link duyet (ma duyet rieng, khong phai ma tren link) ve hop thu chu tai khoan;
//  - may hoi 5 giay/lan; chi dang nhap khi ma link = ma local = ma trong Mongo, ma may khop va da duyet;
//  - gui link ?ma= sang may khac: khong co ma may -> khong dang nhap duoc.
// Bien moi truong (anh tu dat trong .env.local / Vercel, KHONG ghi vao ma) - cung cach DetPro (lib/baoMail.server.js, 08/12):
//   GMAIL_USER, GMAIL_APP_PASSWORD (mat khau ung dung 16 ky tu; goc o KD-QuanTri\bi-mat\khoa.env)
//   MAIL_DUYET (khong co -> gui ve GMAIL_USER), SITE_URL (khong co -> WEB_URL -> https://www.jmcpharma.com)
//   Ban cu SMTP_USER / SMTP_PASS / SMTP_HOST / SMTP_PORT / MAIL_TU / WEB_URL van doc duoc (de .env.local cu khong hong).
export const HAN_MA_GIO = 24;          // ma hash con han 1 ngay; phien dang nhap bang ma hash cung 1 ngay
export const HOI_LAI_GIAY = 5;         // may hoi Mongo moi 5 giay
const GIOI_HAN = { phut: 15, moiIP: 5, tong: 15 }; // chong gui mail don dap
const C = () => getCollection("yeu_cau_dang_nhap");
// Dien 08/12: moi may (trinh duyet) mot ma may co dinh o localStorage; Mongo luu ma may (bam sha) + quyen + han.
// May con han: bam yeu cau la vao luon (phien 1 ngay, khong qua han may). Het han: mail "Gia han ma cu"; may la: "Duyet ma moi".
// Khoa may: dat trangThai "khoa" trong collection may_dang_nhap.
const M = () => getCollection("may_dang_nhap");
export const HAN_NGAY = [1, 7, 30] as const;
const hop = (s: unknown, n: number) => typeof s === "string" && /^[A-Za-z0-9_-]+$/.test(s) && s.length >= 20 && s.length <= n;

// ma ngan hien cho nguoi yeu cau + trong mail; suy tu ma may (ma may co dinh moi trinh duyet, luu localStorage)
export const maNgan = (maMay: string) => "may-" + sha("ten:" + maMay).slice(0, 8);
export const VAI_TRO = ["admin", "ceo", "co-dong", "sale"] as const;
// Khong nhap ten: web tu cap ma lam ten phien (vd "ma-k3x9q2"), vai tro do anh chon khi duyet (Dien 08/12/2026).
export async function taoYeuCau(maMay: string): Promise<{ ok: true; vao?: boolean; ma?: string; hetHan?: number; ten: string } | { ok: false; msg: string }> {
  if (!hop(maMay, 100)) return { ok: false, msg: "Yeu cau khong hop le" };
  const { ip, ua } = clientInfo();
  const may = await (await M()).findOne({ mayHash: sha(maMay) });
  if (may?.trangThai === "khoa") { await logAccess("may_bi_khoa", String(may.ten)); return { ok: false, msg: "Máy này đã bị khóa." }; }
  if (may?.trangThai === "duyet" && may.hanDen > new Date()) { // con han: vao luon
    const gio = Math.max(0.05, Math.min(HAN_MA_GIO, (may.hanDen.getTime() - Date.now()) / 3600_000));
    await taoPhien(String(may.ten), String(may.role || "sale"), gio, "ma_may");
    await (await M()).updateOne({ _id: may._id }, { $set: { lanCuoi: new Date(), ipCuoi: ip }, $inc: { soLanVao: 1 } });
    await logAccess("login_ok_may", String(may.ten));
    return { ok: true, vao: true, ten: String(may.ten) };
  }
  const loai = may ? "gia_han" : "moi";
  const tu = new Date(Date.now() - GIOI_HAN.phut * 60_000);
  const dem = { taoLuc: { $gte: tu }, loai: { $exists: true } }; // chi dem yeu cau da gui mail theo cach moi (ban cu khong gui mail thi bo qua)
  const [nIP, nTong] = await Promise.all([(await C()).countDocuments({ ...dem, ip }), (await C()).countDocuments(dem)]);
  if (nIP >= GIOI_HAN.moiIP || nTong >= GIOI_HAN.tong) return { ok: false, msg: `Đã yêu cầu nhiều lần, thử lại sau ${GIOI_HAN.phut} phút` };
  const den = process.env.MAIL_DUYET || mailUser();
  if (!coMail() || !den) { console.error("[crm ma] thieu GMAIL_USER / GMAIL_APP_PASSWORD"); return { ok: false, msg: "Máy chủ chưa cấu hình gửi mail" }; }
  const goc = SITE();
  const ma = randomBytes(24).toString("base64url"), duyet = randomBytes(32).toString("base64url");
  const username = maNgan(maMay); // co dinh theo may: nguoi yeu cau nhan ma nay cho anh, anh so voi mail roi moi duyet
  const hetHan = new Date(Date.now() + HAN_MA_GIO * 3600_000);
  const r = await (await C()).insertOne({ maHash: sha(ma), mayHash: sha(maMay), duyetHash: sha(duyet), username, loai, ip, ua, trangThai: "cho", taoLuc: new Date(), hetHan });
  const link = `${goc}/crm/duyet?m=${ma}&t=${duyet}`;
  const gio = new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  const esc = escHtml;
  const LOAI = loai === "moi" ? "DUYỆT MÃ MỚI" : "GIA HẠN MÃ CŨ";
  const cu = may ? `Lần trước: quyền ${String(may.role)}, hết hạn ${new Date(may.hanDen).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}.` : "Máy này chưa từng được duyệt.";
  {
    try {
      await guiMail({ to: den, subject: `JMC CRM [${loai === "moi" ? "Duyet ma moi" : "Gia han ma cu"}] ${username} luc ${gio}`,
        text: `${LOAI}: may ${username} luc ${gio}.\n${cu}\nMay: ${ua}\nIP: ${ip}\nMo link de chon quyen va duyet, hoac tu choi (con han ${HAN_MA_GIO} gio):\n${link}\nChi duyet khi anh biet nguoi yeu cau.`,
        html: `<p><b>${LOAI}</b>: máy mã <b>${esc(username)}</b>, lúc ${gio}.</p><p style="font-size:13px">${esc(cu)}</p><p style="color:#555;font-size:13px">Máy: ${esc(ua)}<br>IP: ${esc(ip)}</p>
          <p><a href="${link}" style="display:inline-block;background:#0284c7;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Mở trang duyệt</a></p>
          <p style="color:#555;font-size:13px">Chỉ duyệt khi anh biết người yêu cầu (họ đã nhắn anh). Trang duyệt có chọn hạn (1, 7, 30 ngày), nút Duyệt (toàn quyền) và Từ chối. Link còn hạn ${HAN_MA_GIO} giờ.</p>` });
    } catch (e) { console.error("[crm ma] gui mail loi:", (e as Error).message); await (await C()).deleteOne({ _id: r.insertedId }); return { ok: false, msg: "Không gửi được mail" }; }
  }
  return { ok: true, ma, hetHan: hetHan.getTime(), ten: username };
}

export const escHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
// Gui mail cung cach DetPro: nodemailer service "gmail" + GMAIL_USER / GMAIL_APP_PASSWORD (bo dau cach trong mat khau 16 ky tu)
const mailUser = () => process.env.GMAIL_USER || process.env.SMTP_USER || "";
const mailPass = () => (process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS || "").replace(/\s+/g, "");
export const coMail = () => !!(mailUser() && mailPass());
export const SITE = () => (process.env.SITE_URL || process.env.WEB_URL || "https://www.jmcpharma.com").replace(/\/$/, "");
export async function guiMail(m: { to: string; subject: string; text: string; html: string }) {
  const host = process.env.SMTP_HOST;
  const tp = host && host !== "smtp.gmail.com" // may chu mail khac Gmail (neu sau nay can)
    ? nodemailer.createTransport({ host, port: Number(process.env.SMTP_PORT || 465), secure: Number(process.env.SMTP_PORT || 465) === 465, auth: { user: mailUser(), pass: mailPass() } })
    : nodemailer.createTransport({ service: "gmail", auth: { user: mailUser(), pass: mailPass() } });
  await tp.sendMail({ from: `"JMC CRM" <${process.env.MAIL_TU || mailUser()}>`, ...m });
}

export type KetQuaKiem = "ok" | "cho" | "tu_choi" | "het_han" | "sai_may";
export async function kiemYeuCau(ma: string, maMay: string): Promise<KetQuaKiem> {
  if (!hop(ma, 60) || !hop(maMay, 100)) return "het_han";
  const y = await (await C()).findOne({ maHash: sha(ma) });
  if (!y || y.hetHan < new Date()) return "het_han";
  if (y.mayHash !== sha(maMay)) { await logAccess("ma_sai_may", String(y.username)); return "sai_may"; }
  if (y.trangThai === "tu_choi") return "tu_choi";
  if (y.trangThai !== "duyet") return "cho";
  const may = await (await M()).findOne({ mayHash: y.mayHash });
  if (!may || may.trangThai !== "duyet" || !(may.hanDen > new Date())) return "het_han";
  const gio = Math.max(0.05, Math.min(HAN_MA_GIO, (may.hanDen.getTime() - Date.now()) / 3600_000)); // phien 1 ngay, khong vuot han may
  await taoPhien(String(y.username), String(y.role || "sale"), gio, "ma_hash");
  await (await C()).updateOne({ _id: y._id }, { $set: { dungLuc: new Date() }, $inc: { soLanDung: 1 } });
  await logAccess("login_ok_ma", String(y.username));
  return "ok";
}

// trang duyet (mo tu mail): doc thong tin + duyet/tu choi
export async function docYeuCau(m: string, t: string) {
  if (!hop(m, 60) || !hop(t, 60)) return null;
  const y = await (await C()).findOne({ maHash: sha(m), duyetHash: sha(t) }, { projection: { _id: 0, username: 1, ip: 1, ua: 1, trangThai: 1, taoLuc: 1, hetHan: 1, role: 1, loai: 1, mayHash: 1 } });
  if (!y || !(y.hetHan > new Date())) return null;
  const may = await (await M()).findOne({ mayHash: y.mayHash }, { projection: { _id: 0, role: 1, hanDen: 1, taoLuc: 1, soLanVao: 1 } });
  const { mayHash: _b, _id: _i, ...con } = y as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
  return { ...con, may } as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}
export async function duyetYeuCau(m: string, t: string, role: string | null, ngay = 1) {
  if (!hop(m, 60) || !hop(t, 60)) return false;
  const dongY = !!role && (VAI_TRO as readonly string[]).includes(role);
  if (!(HAN_NGAY as readonly number[]).includes(ngay)) ngay = 1;
  const y = await (await C()).findOneAndUpdate({ maHash: sha(m), duyetHash: sha(t), trangThai: "cho", hetHan: { $gt: new Date() } }, { $set: { trangThai: dongY ? "duyet" : "tu_choi", duyetLuc: new Date(), ...(dongY ? { role, ngay } : {}) } });
  if (!y) return false;
  if (dongY) await (await M()).updateOne({ mayHash: y.mayHash }, { $set: { ten: y.username, role, trangThai: "duyet", hanDen: new Date(Date.now() + ngay * 86400_000), duyetLuc: new Date() }, $setOnInsert: { taoLuc: new Date() } }, { upsert: true });
  await logAccess(dongY ? (y.loai === "gia_han" ? "gia_han_may" : "duyet_may") : "tu_choi_ma", String(y.username));
  return true;
}

// chan gui tu trang khac. Trang dat Referrer-Policy no-referrer nen form POST co Origin "null": khi do dua vao Sec-Fetch-Site.
export function cungNguon(req: Request) {
  const o = req.headers.get("origin"), h = req.headers.get("host"), sf = req.headers.get("sec-fetch-site");
  if (o && o !== "null") { try { return new URL(o).host === h; } catch { return false; } }
  return sf === "same-origin";
}
