// Tao/doi mat khau tai khoan CRM JMC. Mat khau go tai cho, chi luu dang bam scrypt trong MongoDB (DB jmc, collection users).
// Chay tu thu muc web: node scripts/tao-tai-khoan.mjs   (doc MONGODB_URI, MONGODB_DB tu .env.local)
import { readFileSync } from "node:fs";
import { randomBytes, scryptSync } from "node:crypto";
import readline from "node:readline";
import { MongoClient } from "mongodb";

function loadEnv() {
  try {
    for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch { /* khong co .env.local */ }
}

// Mot giao dien readline dung chung cho moi cau hoi; khi go mat khau chi hien dau *
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY });
let mask = null;
rl._writeToOutput = (s) => {
  if (mask === null || s.includes(mask)) rl.output.write(mask !== null && s.includes(mask) ? mask : s);
  else if (s !== "\r\n" && s !== "\n") rl.output.write("*".repeat(s.length));
};
const lines = [], waiters = [];
rl.on("line", (l) => { const w = waiters.shift(); if (w) w(l); else lines.push(l); });
rl.on("close", () => { while (waiters.length) waiters.shift()(""); });
function ask(q, hidden = false) {
  mask = hidden ? q : null;
  rl.output.write(q);
  return new Promise((res) => {
    const done = (a) => { mask = null; res(a); };
    if (lines.length) done(lines.shift()); else waiters.push(done);
  });
}

function hash(pw) {
  const N = 16384, r = 8, p = 1, salt = randomBytes(16);
  const h = scryptSync(pw.normalize("NFC"), salt, 64, { N, r, p });
  return `scrypt$${N}$${r}$${p}$${salt.toString("hex")}$${h.toString("hex")}`;
}

loadEnv();
if (!process.env.MONGODB_URI) { console.error("Thieu MONGODB_URI trong .env.local"); process.exit(1); }
const client = new MongoClient(process.env.MONGODB_URI);
try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "jmc");
  await db.collection("users").createIndex({ username: 1 }, { unique: true });
  await db.collection("sessions").createIndex({ tokenHash: 1 }, { unique: true });
  await db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await db.collection("access_log").createIndex({ at: 1 }, { expireAfterSeconds: 400 * 86400, name: "xoa_sau_400_ngay" });

  const username = (await ask("Ten dang nhap (vd dien): ")).trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Error("Ten dang nhap 3-32 ky tu a-z 0-9 . _ -");
  const role = (await ask("Vai tro [admin/ceo/co-dong/sale] (Enter = admin): ")).trim() || "admin";
  const pw1 = await ask("Mat khau (toi thieu 10 ky tu): ", true);
  const pw2 = await ask("Nhap lai mat khau: ", true);
  if (pw1 !== pw2) throw new Error("Hai lan nhap khong khop");
  if (pw1.length < 10) throw new Error("Mat khau qua ngan");
  const r = await db.collection("users").updateOne(
    { username },
    { $set: { username, role, passwordHash: hash(pw1), active: true, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true });
  await db.collection("sessions").deleteMany({ username });
  await db.collection("access_log").insertOne({ at: new Date(), action: r.upsertedCount ? "user_create" : "user_password_change", user: username, ip: "noi-bo", path: "scripts/tao-tai-khoan" });
  console.log(r.upsertedCount ? `DA TAO tai khoan ${username} (${role}).` : `DA DOI mat khau ${username}; cac phien cu da dang xuat.`);
} catch (e) {
  console.error("LOI:", e.message); process.exitCode = 1;
} finally { rl.close(); await client.close(); }
