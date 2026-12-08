import "server-only";
import { kd } from "@/lib/fmt";
import { TU_CHUNG } from "@/lib/kiem-tra";
// cac tu rieng cua ten (bo "cong ty", "benh vien"...) de do tim hop dong, dong so, co hoi theo ten
export function tuRieng(ten: string) { return kd(ten).split(/[^a-z0-9]+/).filter((x) => x.length > 2 && !TU_CHUNG.has(x)); }
export const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const thang12 = (nam: number) => Array.from({ length: 12 }, (_, i) => `${nam}-${String(i + 1).padStart(2, "0")}`);
// Web khong luu tep. /api/crm/tep chuyen sang tep tren Google Drive; quyen xem do Drive quyet.
export const tep = (p: string) => `/api/crm/tep?p=${encodeURIComponent(p)}`;
