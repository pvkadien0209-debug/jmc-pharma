import { docYeuCau, VAI_TRO, HAN_NGAY } from "@/lib/dang-nhap-mail";
const TEN: Record<string, string> = { admin: "Quản trị", ceo: "CEO", "co-dong": "Cổ đông", sale: "Sale" };
export const dynamic = "force-dynamic";
export const metadata = { title: "Duyệt đăng nhập", robots: { index: false } };
const vn = (d: Date) => new Date(d).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
export default async function Duyet({ searchParams: sp }: { searchParams: Record<string, string> }) {
  const m = String(sp.m || ""), t = String(sp.t || ""); const y = await docYeuCau(m, t);
  const TT: Record<string, string> = { cho: "Đang chờ anh duyệt", duyet: "Đã duyệt: máy kia sẽ tự vào trong vài giây", tu_choi: "Đã từ chối" };
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
        <h1 className="font-display text-2xl font-extrabold text-sky-700">Duyệt đăng nhập</h1>
        {!y ? <p className="text-sm text-red-600">Link không hợp lệ hoặc đã hết hạn.</p> : <>
          <p className={`rounded-lg p-2 text-center text-sm font-bold ${y.loai === "gia_han" ? "bg-violet-50 text-violet-700" : "bg-sky-50 text-sky-700"}`}>{y.loai === "gia_han" ? "GIA HẠN MÃ CŨ" : "DUYỆT MÃ MỚI"}</p>
          <p className="text-sm text-slate-700">Máy mã <b className="font-mono text-base">{String(y.username)}</b> yêu cầu lúc {vn(y.taoLuc)}.</p>
          <p className="rounded-lg bg-slate-50 p-2 text-xs text-slate-600">Chỉ duyệt khi anh biết người yêu cầu (họ đã nhắn anh). Mỗi lần vào là một phiên 1 ngày; trong hạn máy, bấm yêu cầu là vào luôn không cần duyệt lại.</p>
          {y.may && <p className="text-xs text-slate-600">Lần trước: quyền {TEN[String(y.may.role)] || String(y.may.role)}, hết hạn {vn(y.may.hanDen)}, đã vào {Number(y.may.soLanVao || 0)} lần.</p>}
          <p className="break-all text-xs text-slate-500">Máy: {String(y.ua)}<br />IP: {String(y.ip)}<br />Link duyệt hết hạn: {vn(y.hetHan)}</p>
          <p className={`rounded-lg p-2 text-sm font-medium ${y.trangThai === "duyet" ? "bg-emerald-50 text-emerald-700" : y.trangThai === "tu_choi" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>{TT[String(y.trangThai)] || ""}{y.trangThai === "duyet" && y.role ? ` (quyền ${TEN[String(y.role)] || y.role})` : ""}</p>
          {y.trangThai === "cho" && <form method="post" action="/api/crm/duyet" className="grid grid-cols-2 gap-2"><input type="hidden" name="m" value={m} /><input type="hidden" name="t" value={t} />
            <label className="col-span-2 flex items-center gap-2 text-sm text-slate-700">Hạn máy
              <select name="ngay" defaultValue="7" className="flex-1 rounded-lg border border-slate-300 px-2 py-2">{HAN_NGAY.map((n) => <option key={n} value={n}>{n} ngày</option>)}</select></label>
            <button name="hd" value="duyet:admin" className="col-span-2 rounded-lg bg-sky-600 py-2.5 font-medium text-white">Duyệt toàn quyền</button>
            <p className="col-span-2 pt-1 text-xs text-slate-500">Hoặc duyệt giới hạn quyền:</p>
            {VAI_TRO.filter((v) => v !== "admin").map((v) => <button key={v} name="hd" value={`duyet:${v}`} className="rounded-lg border border-sky-300 py-2 text-sm font-medium text-sky-700">Chỉ {TEN[v]}</button>)}
            <button name="hd" value="tu_choi" className="col-span-2 rounded-lg border border-red-300 py-2.5 font-medium text-red-700">Từ chối</button></form>}
          <p className="text-xs text-slate-500">Không biết là ai thì bấm Từ chối. Trang này không đăng nhập máy anh đang mở; chỉ máy đã bấm yêu cầu mới vào được.</p>
        </>}
      </div>
    </main>
  );
}
