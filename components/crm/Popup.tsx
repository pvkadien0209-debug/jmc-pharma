"use client";
import { useEffect, useRef, useState } from "react";
import { X, ExternalLink, ArrowLeft } from "lucide-react";
// Bat moi link co data-popup tren trang: mo cua so chi tiet 90% man hinh (iframe cung web), Esc hoac X de dong
export default function Popup() {
  const [url, setUrl] = useState(""); const f = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const bam = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest("a[data-popup]") as HTMLAnchorElement | null;
      if (!a) return; e.preventDefault(); setUrl(a.href);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setUrl(""); };
    document.addEventListener("click", bam); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", bam); document.removeEventListener("keydown", esc); };
  }, []);
  useEffect(() => { document.body.style.overflow = url ? "hidden" : ""; }, [url]);
  if (!url) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-[2vw] sm:p-0" onClick={() => setUrl("")} role="dialog" aria-modal="true">
      <div className="relative flex h-[94vh] w-[96vw] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:h-[90vh] sm:w-[90vw]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-end gap-1 border-b bg-slate-50 px-2 py-1">
          <button onClick={() => f.current?.contentWindow?.history.back()} className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-200"><ArrowLeft size={14} />Quay lại</button>
          <span className="mr-auto px-2 text-xs text-slate-500">Bấm chữ gạch chân để xem sâu hơn. Esc hoặc X để đóng.</span>
          <a href={url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-200"><ExternalLink size={14} />Mở tab riêng</a>
          <button onClick={() => setUrl("")} aria-label="Đóng" className="rounded p-1.5 hover:bg-slate-200"><X size={20} /></button>
        </div>
        <iframe ref={f} src={url} className="h-full w-full flex-1" title="Chi tiết" />
      </div>
    </div>
  );
}
