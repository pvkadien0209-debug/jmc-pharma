"use client";
import { useState } from "react";
// O tin nhan soan san + nut chep (anh dan vao Zalo / mail gui ke toan)
export default function ChepTin({ noiDung }: { noiDung: string }) {
  const [da, setDa] = useState(false);
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
      <div className="mb-2 flex items-center justify-between gap-2"><b className="text-sm text-amber-900">Tin nhắn nhắc kế toán (soạn sẵn)</b>
        <button type="button" onClick={() => { navigator.clipboard?.writeText(noiDung).then(() => { setDa(true); setTimeout(() => setDa(false), 2000); }).catch(() => {}); }}
          className="rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-medium text-white">{da ? "Đã chép ✓" : "Chép tin nhắn"}</button></div>
      <textarea readOnly value={noiDung} rows={Math.min(14, noiDung.split("\n").length + 1)} className="w-full rounded-lg border border-amber-200 bg-white p-2 text-sm text-slate-700" />
    </div>
  );
}
