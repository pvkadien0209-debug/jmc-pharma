# Chuyển tiếp: dùng chung MongoDB của DetPro cho web JMC

> Soạn 27/11/2026 (phiên KD-QuanTri). Phiên nhận việc của web JMC đọc tệp này trước, làm theo thứ tự ở mục 3, xong thì ghi sổ dự án JMC.
> Thư mục web JMC: `C:\Dienpham\App\Web\JMC` (cũng mở được qua junction `C:\Dienpham\App\jmc-pharma` và `KH-02-jmc`).

## 1. Tình trạng đã kiểm (27/11/2026)

| Việc | Kết quả |
|---|---|
| Web DetPro (`C:\Dienpham\App\Web\DetPro`) có dùng MongoDB không | **Có.** `lib/mongodb.js` đọc biến môi trường `MONGODB_URI`, tên DB lấy từ `MONGODB_DB` (mặc định `pvkadien0209_db_user`). |
| Trên Vercel đã nhập mã chưa | **Đã nhập.** Mở `https://detpro.vercel.app/api/mongo-check` → `{"ok":true,"db":"pvkadien0209_db_user","ttsCached":90}` (đã nối được cơ sở dữ liệu thật). |
| Web JMC hiện tại | Next.js 14.2.5 + TypeScript + Tailwind. **Chưa có MongoDB**: không có thư viện `mongodb`, không có API, dữ liệu lấy từ `data/*.ts`. `.gitignore` đã chặn `.env*.local`. |
| Hai web cùng tài khoản Vercel | Có, nhưng mỗi project Vercel có bộ biến môi trường riêng. JMC phải tự thêm biến của mình (mục 3, bước 5). |

## 2. Dùng chung được không: ĐƯỢC, với 2 điều kiện

1. **Cùng cụm (cluster) MongoDB Atlas, nhưng DB riêng tên `jmc`.** Không ghi vào DB `pvkadien0209_db_user` của DetPro, vì DB đó chứa tài khoản và dữ liệu học viên DetPro.
2. **Nên tạo người dùng DB riêng cho JMC**, chỉ có quyền trên DB `jmc`. Dùng chung chuỗi của DetPro vẫn chạy được, nhưng khi đó web JMC đọc và sửa được cả dữ liệu học viên DetPro. Nếu chuỗi JMC bị lộ thì DetPro cũng bị lộ theo.

Lưu ý thêm:
- Hai web chung một cụm thì chung luôn dung lượng và giới hạn kết nối của gói Atlas đang dùng. Gói miễn phí có dung lượng nhỏ, nên vào Atlas xem mức đang dùng trước khi đưa nhiều dữ liệu vào JMC.
- Network Access của Atlas đã cho Vercel nối vào (DetPro đang chạy), nên JMC không phải mở thêm.

## 3. Các bước cho phiên JMC

> Không bao giờ in ra, ghi vào tài liệu hay commit giá trị chuỗi kết nối. Khoá gốc chỉ nằm ở `C:\Dienpham\App\KD-QuanTri\bi-mat\` (sắp chuyển sang Bitwarden Secrets Manager). Anh Điện tự nhập giá trị; Claude chỉ viết mã đọc biến.

**Bước 1 — Anh tạo người dùng DB cho JMC (trên Atlas, anh tự làm)**
Atlas → Database Access → Add New Database User → đặt tên ví dụ `jmc_web` → Built-in Role: chọn *Specific Privileges* `readWrite` @ `jmc` → lưu mật khẩu vào Bitwarden / `bi-mat\`. Chuỗi kết nối JMC = chuỗi của DetPro, chỉ thay tên người dùng và mật khẩu.
(Nếu tạm thời dùng chung người dùng DetPro thì bỏ qua bước này, nhưng vẫn phải đặt `MONGODB_DB=jmc`.)

**Bước 2 — Thêm thư viện (ghi đúng số phiên bản, không `^`)**
```
npm install mongodb@7.7.0 server-only@0.0.1
```
(mongodb 7 cần Node từ 20 trở lên. Trên Vercel: Project Settings → General → Node.js Version 20.x hoặc mới hơn.)

**Bước 3 — Tạo `lib/mongodb.ts`** (cùng cách làm với DetPro: nối lười, giữ kết nối trên `globalThis`, nối hỏng thì lượt sau thử lại)
```ts
import "server-only";
import { MongoClient, ServerApiVersion, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "jmc";
const g = globalThis as unknown as { __jmcMongo?: Promise<MongoClient> | null };

function clientPromise(): Promise<MongoClient> {
  if (!uri) return Promise.reject(new Error("Thieu MONGODB_URI (.env.local tren may / Environment Variables tren Vercel)"));
  if (!g.__jmcMongo) {
    const client = new MongoClient(uri, { serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true }, maxPoolSize: 5 });
    g.__jmcMongo = client.connect().then(async (c) => { await c.db(dbName).command({ ping: 1 }); return c; })
      .catch((err) => { g.__jmcMongo = null; throw err; });
  }
  return g.__jmcMongo;
}

export async function getDb(): Promise<Db> { return (await clientPromise()).db(dbName); }
export async function getCollection(name: string) { return (await getDb()).collection(name); }
```

**Bước 4 — Tạo trang thử `app/api/mongo-check/route.ts`** (không in chuỗi kết nối)
```ts
import { getDb } from "@/lib/mongodb";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const t0 = Date.now();
  try { const db = await getDb(); await db.command({ ping: 1 }); return Response.json({ ok: true, db: db.databaseName, ms: Date.now() - t0 }); }
  catch (e) { return Response.json({ ok: false, error: (e as Error).message, ms: Date.now() - t0 }, { status: 500 }); }
}
```

**Bước 5 — Biến môi trường (anh tự dán giá trị)**
- Trên máy: tạo `C:\Dienpham\App\Web\JMC\.env.local` gồm 2 dòng `MONGODB_URI=...` và `MONGODB_DB=jmc` (`.gitignore` đã chặn tệp này).
- Trên Vercel: project JMC → Settings → Environment Variables → thêm `MONGODB_URI` và `MONGODB_DB` = `jmc` (đánh dấu Sensitive, chọn Production + Preview) → Redeploy.
- Nếu tài khoản Vercel là gói Pro: có thể tạo biến chung ở mức Team (Shared Environment Variables) rồi liên kết vào cả 2 project. Gói Hobby thì nhập riêng từng project như trên.

**Bước 6 — Kiểm**
- `npm run build` sạch.
- Chạy `npm run dev` → mở `http://localhost:3000/api/mongo-check`, phải thấy `"ok":true,"db":"jmc"`.
- Đẩy lên GitHub (kiểm danh sách tệp **không có `.env.local`**) → Vercel build → mở `https://<tên-miền-jmc>/api/mongo-check`, phải thấy `"db":"jmc"` (không được là `pvkadien0209_db_user`).
- Đặt tên collection có tiền tố hoặc để hẳn trong DB `jmc` (ví dụ `bai_viet`, `bai_hoc`, `ket_qua_trac_nghiem`), không đụng collection của DetPro.

## 4. Việc JMC dự kiến dùng MongoDB

Theo kế hoạch nâng cấp web JMC (100 bài viết + 100 video, phần học cho nhân viên bán hàng, bài trắc nghiệm 30 câu), MongoDB sẽ giữ kết quả trắc nghiệm, tiến độ học, tài khoản nhân viên (nếu có). Nội dung bài và video vẫn để trong tệp / Drive như DetPro.

## 5. Tham chiếu mẫu ở DetPro (chỉ đọc, không sửa)
- `C:\Dienpham\App\Web\DetPro\lib\mongodb.js` — bản gốc của bước 3
- `C:\Dienpham\App\Web\DetPro\app\api\mongo-check\route.js` — bản gốc của bước 4
- `C:\Dienpham\App\Web\DetPro\lib\taiKhoan.server.js` — mẫu tài khoản (scrypt, cookie httpOnly) nếu JMC cần đăng nhập
- `C:\Dienpham\App\Web\DetPro\README.md` mục "Biến môi trường" và "Lên Vercel"
