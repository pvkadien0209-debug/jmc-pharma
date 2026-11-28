// Nap du lieu ke toan JMC tu Drive (Chuan-hoa) vao MongoDB DB jmc. Chay tren may anh Dien.
//   node scripts/nap-du-lieu.mjs                 -> XEM TRUOC: chi dem, khong ghi DB
//   node scripts/nap-du-lieu.mjs --nap           -> ghi DB (nap lai toan bo cac bo du lieu duoi day)
//   them --nguon "G:\My Drive\JMC-Docs" neu Drive o cho khac
// PHAM VI (anh Dien chot 28/11/2026): nap TAT CA, ke ca hoa hong va luong.
//   - nkc: dong hoa hong (ca chung tu) gan nhanCam="hoa_hong", dong TK 334 gan nhanCam="luong"
//     de sau nay an voi tai khoan CEO / co dong / sale.
//   - tep bang luong, TNCN, nguoi phu thuoc (CCCD, MST ca nhan) chua nap: dinh dang chua doc.
// Man hinh chi in so dong, khong in so tien.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import ExcelJS from "exceljs";
import { XMLParser } from "fast-xml-parser";
import { MongoClient } from "mongodb";

const args = process.argv.slice(2);
const NAP = args.includes("--nap");
const iN = args.indexOf("--nguon");
const ROOT = iN >= 0 ? args[iN + 1] : "G:\\My Drive\\JMC-Docs";
const CH = join(ROOT, "Chuan-hoa");
const KT = join(CH, "05_KE TOAN THUE");

const HOA_HONG = /HOA H[OỒ]NG|HH BS|B[AÁ]C S[IĨ]|KHOA D[UƯ][OỢ]C|CP KHOA|QU[AÀ] T[AẶ]NG|\bBS\./i;
const BO_FILE = /CHUYEN LUONG|Bang_Ke_05|QTT_TNCN|NPT|NGUOI PHU THUOC|TXN|desktop\.ini|Thumbs\.db|^~\$/i;

function loadEnv() {
  try {
    for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch { /* */ }
}
function* walk(dir) {
  let list = [];
  try { list = readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of list) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p); else yield p;
  }
}
const norm = (s) => s.normalize("NFC");
// chu thuong khong dau, de tim kiem
const kd = (...a) => a.filter(Boolean).join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/\s+/g, " ").trim();
const rel = (f) => norm(f).slice(norm(CH).length + 1);
const num = (v) => { const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/,/g, "")); return Number.isFinite(n) ? n : 0; };
const ymd = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : "");
const xp = new XMLParser({ ignoreAttributes: true, removeNSPrefix: true, parseTagValue: false, trimValues: true });

// tim gia tri dau tien cua the "name" o bat ky do sau nao
function find(o, name) {
  if (o == null || typeof o !== "object") return undefined;
  if (Object.prototype.hasOwnProperty.call(o, name)) return o[name];
  for (const k of Object.keys(o)) { const r = find(o[k], name); if (r !== undefined) return r; }
  return undefined;
}
const str = (v) => (v == null ? "" : typeof v === "object" ? "" : String(v).trim());

// ---------- 1. HOA DON XML (TT78) ----------
function napHoaDon() {
  const out = new Map(); let loi = 0;
  for (const f of walk(KT)) {
    const F = norm(f);
    if (!/\.xml$/i.test(F) || /\\_CHUA|\/_CHUA/.test(F)) continue;
    const m = F.match(/0[12] HOA DON (BAN RA|MUA VAO)/); if (!m) continue;
    let x; try { x = xp.parse(readFileSync(f, "utf8")); } catch { loi++; continue; }
    const so = str(find(x, "SHDon")); if (!so) { loi++; continue; }
    const nban = find(x, "NBan") || {}, nmua = find(x, "NMua") || {};
    const d = {
      loai: m[1] === "BAN RA" ? "BAN" : "MUA",
      ngay: str(find(x, "NLap")), kyHieu: str(find(x, "KHMSHDon")) + str(find(x, "KHHDon")), so,
      mstBan: str(nban.MST), tenBan: str(nban.Ten), mstMua: str(nmua.MST), tenMua: str(nmua.Ten),
      truocThue: num(find(x, "TgTCThue")), thue: num(find(x, "TgTThue")), tong: num(find(x, "TgTTTBSo")),
      tinhChat: str(find(x, "TCHDon")), khLienQuan: str(find(x, "KHHDCLQuan")), soLienQuan: str(find(x, "SHDCLQuan")),
      tep: rel(f),
    };
    d.tim = kd(d.tenBan, d.tenMua, d.mstBan, d.mstMua, d.kyHieu, d.so);
    d._id = [d.loai, d.kyHieu, d.so, d.mstBan].join("|");
    if (!out.has(d._id)) out.set(d._id, d);
  }
  // danh dau hoa don bi thay the (TCHDon=1 tro toi hoa don goc)
  const rows = [...out.values()];
  const biThay = new Set(rows.filter((r) => r.tinhChat === "1").map((r) => r.loai + "|" + r.khLienQuan.slice(-6) + "|" + r.soLienQuan));
  for (const r of rows) { r.biThayThe = biThay.has(r.loai + "|" + r.kyHieu.slice(-6) + "|" + r.so); r.nam = r.ngay.slice(0, 4); r.thang = r.ngay.slice(0, 7); }
  return { rows, loi };
}

// ---------- 2. SO NHAT KY CHUNG (MISA xlsx, 8 cot, tu dong 5) ----------
async function napNKC() {
  const rows = []; let boHH = 0, boLuong = 0, tep = 0;
  for (const f of walk(KT)) {
    const F = norm(f);
    const m = basename(F).match(/^So_nhat_ky_chung_(.+)\.xlsx$/i); if (!m || !/04 SO SACH/.test(F)) continue;
    tep++;
    const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(f);
    const ws = wb.worksheets[0]; const ky = m[1]; const tmp = [];
    ws.eachRow((row, i) => {
      if (i < 5) return;
      const v = (c) => { const x = row.getCell(c).value; return x && typeof x === "object" && "result" in x ? x.result : x; };
      const ngay = v(1); if (!(ngay instanceof Date) || v(5) == null) return;
      tmp.push({ ky, ngay: ymd(ngay), ngayCT: ymd(v(2)), soCT: str(v(3)), dienGiai: str(v(4)), tk: str(v(5)), tkDU: str(v(6)), no: num(v(7)), co: num(v(8)), tim: kd(str(v(3)), str(v(4))) });
    });
    const ctHH = new Set(tmp.filter((r) => HOA_HONG.test(r.dienGiai)).map((r) => r.soCT));
    for (const r of tmp) {
      if (ctHH.has(r.soCT)) { r.nhanCam = "hoa_hong"; boHH++; }
      else if (r.tk.startsWith("334") || r.tkDU.startsWith("334")) { r.nhanCam = "luong"; boLuong++; }
      r.nam = r.ngay.slice(0, 4); r.thang = r.ngay.slice(0, 7); rows.push(r);
    }
  }
  return { rows, tep, boHH, boLuong };
}

// ---------- 3. CONG NO PHAI THU (xlsx MISA, dong "Ten khach hang:") ----------
async function napCongNo() {
  const newest = new Map();
  for (const base of [join(ROOT, "ban-goc"), CH]) for (const f of walk(base)) {
    const b = basename(f); if (!/^Chi_tiet_cong_no.*\.xlsx$/i.test(b)) continue;
    const t = statSync(f).mtimeMs; if (!newest.has(b) || newest.get(b).t < t) newest.set(b, { f, t });
  }
  const rows = [];
  for (const [b, { f }] of newest) {
    const ky = b.replace(/^Chi_tiet_cong_no_phai_thu_khach_hang_?/i, "").replace(/\.xlsx$/i, "");
    const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(f);
    let kh = null;
    wb.worksheets[0].eachRow((row, i) => {
      if (i < 6) return;
      const v = (c) => { const x = row.getCell(c).value; return x && typeof x === "object" && "result" in x ? x.result : x; };
      const a = v(1);
      if (typeof a === "string" && a.startsWith("Tên khách hàng")) { kh = a.split(":").slice(1).join(":").trim(); return; }
      if (a instanceof Date && kh) rows.push({ ky, khachHang: kh, ngay: ymd(a), soCT: str(v(3)), hanTT: ymd(v(6)), dienGiai: str(v(7)), no: num(v(10)), co: num(v(11)), tim: kd(kh, str(v(3)), str(v(7))) });
    });
  }
  return { rows, tep: newest.size };
}

// ---------- 4. BCTC (HTKK XML TT200) va TO KHAI GTGT ----------
function chiTieu(o) { const d = {}; if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) if (/^ct\d+/.test(k)) { const n = num(v); if (n) d[k] = n; } return d; }
function napBaoCaoThue() {
  const bctc = [], gtgt = [];
  for (const f of walk(KT)) {
    const F = norm(f); if (!/\.xml$/i.test(F) || /HOA DON|_CHUA/.test(F)) continue;
    let s; try { s = readFileSync(f, "utf8"); } catch { continue; }
    let x; try { x = xp.parse(s); } catch { continue; }
    const meta = { kyKKhai: str(find(x, "kyKKhai")), kieuKy: str(find(x, "kieuKy")), soLan: str(find(x, "soLan")), loaiTKhai: str(find(x, "loaiTKhai")), ngayLap: str(find(x, "ngayLapTKhai") ?? find(x, "ngayLap")), tep: basename(F) };
    if (/<SoCuoiNam|<NamNay/.test(s)) {
      const doc = { ...meta, nam: meta.kyKKhai.slice(-4) };
      for (const p of ["CDKT", "PL_KQHDSXKD", "PL_LCTTTT", "PL_LCTTGT"]) {
        const node = find(x, p); if (!node) continue;
        for (const t of ["SoCuoiNam", "SoDauNam", "NamNay", "NamTruoc"]) if (node[t]) doc[p + "_" + t] = chiTieu(node[t]);
      }
      bctc.push(doc);
    } else if (/GTGT/i.test(str(find(x, "tenTKhai"))) || /<maTKhai>842</.test(s)) {
      gtgt.push({ ...meta, chiTieu: chiTieu(find(x, "CTieuTKhaiChinh") || {}) });
    }
  }
  return { bctc, gtgt };
}

// ---------- 5. MUC LUC HO SO (moi tep trong Chuan-hoa) ----------
function napHoSo() {
  const rows = [];
  for (const f of walk(CH)) {
    if (/desktop\.ini$|Thumbs\.db$|[\\/]~\$/i.test(f)) continue;
    let st; try { st = statSync(f); } catch { continue; }
    const r = rel(f); const parts = r.split(/[\\/]/);
    rows.push({ duongDan: r, ten: parts[parts.length - 1], nhom: parts[0], thuMuc: parts.slice(0, -1).join("\\"),
      duoi: (r.match(/\.([a-z0-9]+)$/i) || ["", ""])[1].toLowerCase(), kb: Math.round(st.size / 1024), sua: new Date(st.mtimeMs), tim: kd(r) });
  }
  return rows;
}

// ---------- chay ----------
loadEnv();
if (!existsSync(KT)) { console.error("Khong thay thu muc " + KT); process.exit(1); }
console.log(NAP ? "=== NAP DU LIEU VAO MONGODB ===" : "=== XEM TRUOC (khong ghi DB). Them --nap de ghi ===");
const t0 = Date.now();
const hd = napHoaDon(); console.log(`Hoa don XML: ${hd.rows.length} (bi thay the ${hd.rows.filter((r) => r.biThayThe).length}, tep loi ${hd.loi})`);
const nkc = await napNKC(); console.log(`So NKC: ${nkc.tep} tep, ${nkc.rows.length} dong nap (trong do ${nkc.boHH} dong hoa hong, ${nkc.boLuong} dong luong - da gan nhan nhay cam)`);
const cn = await napCongNo(); console.log(`Cong no phai thu: ${cn.tep} tep, ${cn.rows.length} dong`);
const bt = napBaoCaoThue(); console.log(`BCTC: ${bt.bctc.length} tep; to khai GTGT: ${bt.gtgt.length} tep`);
const hs = napHoSo(); console.log(`Muc luc ho so: ${hs.length} tep`);

if (NAP) {
  if (!process.env.MONGODB_URI) { console.error("Thieu MONGODB_URI trong .env.local"); process.exit(1); }
  const client = new MongoClient(process.env.MONGODB_URI);
  try {
    await client.connect();
    const db = client.db(process.env.MONGODB_DB || "jmc");
    if (db.databaseName !== "jmc" && !args.includes("--db-khac")) throw new Error("DB khong phai jmc - dung lai de khong ghi nham DB DetPro");
    const thay = async (name, docs, idx) => {
      const c = db.collection(name);
      await c.deleteMany({});
      for (let i = 0; i < docs.length; i += 1000) await c.insertMany(docs.slice(i, i + 1000), { ordered: false });
      for (const k of idx) await c.createIndex(k);
      console.log(`  ${name}: ${docs.length}`);
    };
    await thay("hoa_don", hd.rows, [{ loai: 1, thang: 1 }, { mstMua: 1 }]);
    await thay("nkc", nkc.rows, [{ thang: 1, tk: 1 }, { soCT: 1 }]);
    await thay("cong_no", cn.rows, [{ khachHang: 1, ngay: 1 }]);
    await thay("bctc", bt.bctc, [{ nam: 1 }]);
    await thay("to_khai", bt.gtgt, [{ kyKKhai: 1 }]);
    await thay("ho_so", hs, [{ nhom: 1 }]);
    await db.collection("nhat_ky_nap").insertOne({ at: new Date(), hoaDon: hd.rows.length, nkc: nkc.rows.length, dongHoaHong: nkc.boHH, dongLuong: nkc.boLuong, congNo: cn.rows.length, bctc: bt.bctc.length, toKhai: bt.gtgt.length, hoSo: hs.length });
    console.log("DA NAP XONG.");
  } catch (e) { console.error("LOI:", e.message); process.exitCode = 1; }
  finally { await client.close(); }
}
console.log(`Thoi gian: ${((Date.now() - t0) / 60000).toFixed(1)} phut`);
