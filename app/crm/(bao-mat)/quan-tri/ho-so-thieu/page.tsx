import { getDb } from "@/lib/mongodb";
import { hoSoCanNop, tinNhac, LOAI_THANG, HAN_THANG } from "@/lib/ho-so-can-nop";
import ChepTin from "@/components/crm/ChepTin";
import { TieuDe, The, GiaiThich } from "@/components/crm/ui";
export const dynamic = "force-dynamic";
const d = (s: string) => s.split("-").reverse().join("/");
function O({ co, quaHan }: { co: boolean; quaHan: number }) {
  if (co) return <span className="inline-block rounded bg-emerald-50 px-2 py-0.5 text-emerald-700">✓ Đã có</span>;
  return quaHan ? <span className="inline-block rounded bg-red-100 px-2 py-0.5 font-medium text-red-700">Thiếu · quá {quaHan} ngày</span>
    : <span className="inline-block rounded bg-amber-50 px-2 py-0.5 text-amber-700">Chưa có · chưa đến hạn</span>;
}
export default async function HoSoThieu() {
  const db = await getDb(); const k = await hoSoCanNop(db); const tin = tinNhac(k);
  const thangThieu = k.thang.filter((t) => LOAI_THANG.some((l) => !k.bang[t][l.ma].co));
  return (
    <section>
      <TieuDe ten="Hồ sơ kế toán cần nộp" mo={`Tính đến hôm nay ${d(k.homNay)}. Mỗi tháng đã kết thúc phải có đủ ${LOAI_THANG.length} loại tài liệu, hạn nội bộ ngày ${HAN_THANG} tháng sau; tờ khai GTGT theo quý; báo cáo tài chính theo năm.`} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <The nhan="Còn thiếu" giaTri={String(k.thieu)} phu="mục tài liệu" mau={k.thieu ? "amber" : "green"} />
        <The nhan="Đã quá hạn" giaTri={String(k.quaHan)} phu="cần đốc thúc ngay" mau={k.quaHan ? "red" : "green"} />
        <The nhan="Tháng còn thiếu" giaTri={String(thangThieu.length)} phu={thangThieu.slice(0, 3).map((t) => `${Number(t.slice(5))}/${t.slice(2, 4)}`).join(", ")} />
        <The nhan="Tháng đầy đủ" giaTri={String(k.thang.length - thangThieu.length)} phu={`trên ${k.thang.length} tháng`} mau="green" />
      </div>
      {tin ? <div className="mb-5"><ChepTin noiDung={tin} /></div> : <p className="mb-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">Đủ hồ sơ đến hôm nay. Không có gì phải nhắc.</p>}
      <h2 className="mb-2 font-display text-lg font-bold text-slate-800">Theo tháng <span className="text-sm font-normal text-slate-500">(mới nhất trên cùng)</span></h2>
      <div className="mb-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[760px] text-sm"><thead className="bg-slate-50 text-left text-xs text-slate-500"><tr><th className="p-2">Tháng</th><th className="p-2">Hạn nộp</th>{LOAI_THANG.map((l) => <th key={l.ma} className="p-2" title={l.ghi}>{l.ten}</th>)}</tr></thead>
          <tbody>{k.thang.map((t) => <tr key={t} className="border-t border-slate-100"><td className="p-2 font-medium">{Number(t.slice(5))}/{t.slice(0, 4)}</td><td className="p-2 text-xs text-slate-500">{d(k.bang[t].hdBan.han)}</td>
            {LOAI_THANG.map((l) => <td key={l.ma} className="p-2 text-xs"><O {...k.bang[t][l.ma]} /></td>)}</tr>)}</tbody></table>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div><h2 className="mb-2 font-display text-lg font-bold text-slate-800">Tờ khai thuế GTGT (theo quý)</h2>
          <ul className="space-y-1 rounded-xl border border-slate-200 bg-white p-3 text-sm">{k.quy.map((q) => <li key={q.ky} className="flex items-center justify-between gap-2"><span>{q.ky.replace("-", " ")} <span className="text-xs text-slate-500">hạn {d(q.han)}</span></span><O co={q.co} quaHan={q.quaHan} /></li>)}</ul></div>
        <div><h2 className="mb-2 font-display text-lg font-bold text-slate-800">Báo cáo tài chính (theo năm)</h2>
          <ul className="space-y-1 rounded-xl border border-slate-200 bg-white p-3 text-sm">{k.nam.length ? k.nam.map((n) => <li key={n.ky} className="flex items-center justify-between gap-2"><span>Năm {n.ky} <span className="text-xs text-slate-500">hạn {d(n.han)}</span></span><O co={n.co} quaHan={n.quaHan} /></li>) : <li className="text-slate-500">Chưa có năm nào kết thúc.</li>}</ul></div>
      </div>
      <GiaiThich><p>Web dò tài liệu theo dữ liệu đã nạp và tên tệp trên Drive (thư mục CHUAN-HOA). Tài liệu kế toán đã đưa lên nhưng chưa nạp lại dữ liệu thì vẫn hiện là thiếu: chạy bat nạp dữ liệu rồi xem lại.</p>
        <p>Tháng không phát sinh (ví dụ không mua hàng) vẫn hiện thiếu: kế toán đặt một tệp ghi chú “khong phat sinh” vào đúng thư mục tháng đó.</p></GiaiThich>
    </section>
  );
}
