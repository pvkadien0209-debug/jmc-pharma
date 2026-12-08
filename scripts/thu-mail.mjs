// Gui thu 1 mail theo .env.local, cung cach lib/dang-nhap-mail.ts (Gmail: GMAIL_USER + GMAIL_APP_PASSWORD; ban cu SMTP_* van doc). KHONG in mat khau.
import { readFileSync } from "node:fs"; import nodemailer from "nodemailer";
const env = {}; for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const user = env.GMAIL_USER || env.SMTP_USER || "", nguonPass = env.GMAIL_APP_PASSWORD ? "GMAIL_APP_PASSWORD" : env.SMTP_PASS ? "SMTP_PASS" : "";
const pass = (env.GMAIL_APP_PASSWORD || env.SMTP_PASS || "").replace(/\s+/g, ""); const den = env.MAIL_DUYET || user;
console.log("Tai khoan gui:", user ? `co (lay tu ${env.GMAIL_USER ? "GMAIL_USER" : "SMTP_USER"})` : "THIEU");
console.log("Mat khau:", nguonPass ? `co (lay tu ${nguonPass}, ${pass.length} ky tu${pass.length === 16 ? "" : " - mat khau ung dung Gmail phai 16 ky tu"})` : "THIEU");
console.log("Gui toi:", env.MAIL_DUYET ? "MAIL_DUYET" : "chinh tai khoan gui", "| SMTP_HOST:", env.SMTP_HOST || "(khong) -> Gmail");
if (!user || !pass) { console.log("\nThieu GMAIL_USER / GMAIL_APP_PASSWORD trong .env.local"); process.exit(0); }
const host = env.SMTP_HOST;
const t = host && host !== "smtp.gmail.com"
  ? nodemailer.createTransport({ host, port: Number(env.SMTP_PORT || 465), secure: Number(env.SMTP_PORT || 465) === 465, auth: { user, pass } })
  : nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
try { await t.verify(); console.log("\nDANG NHAP GMAIL: OK");
  await t.sendMail({ from: `"JMC CRM" <${env.MAIL_TU || user}>`, to: den, subject: "JMC CRM: mail thu " + new Date().toLocaleString("vi-VN"), text: "Mail thu tu bat 'JMC thu gui mail'. Nhan duoc la web gui mail duyet dang nhap duoc." });
  console.log("DA GUI 1 MAIL THU. Anh kiem tra hop thu (ca Spam).");
} catch (e) { console.log("\nLOI:", e.code || "", "|", String(e.response || e.message).slice(0, 300));
  if (String(e.response || "").includes("535")) console.log("=> Gmail khong nhan mat khau: phai la MAT KHAU UNG DUNG 16 ky tu cua dung tai khoan gui (myaccount.google.com/apppasswords)."); }
