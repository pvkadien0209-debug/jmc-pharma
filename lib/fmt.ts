export const vnd = (n: number) => Math.round(n || 0).toLocaleString("vi-VN");
export const safe = (s: unknown, re: RegExp, d = "") => (typeof s === "string" && re.test(s) ? s : d);
// chu thuong khong dau (giong scripts/nap-du-lieu.mjs) va bieu thuc tim an toan
export const kd = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/\s+/g, " ").trim();
export const timRe = (q: string) => kd(q).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").split(" ").filter(Boolean).map((w) => `(?=.*${w})`).join("") + ".*";
