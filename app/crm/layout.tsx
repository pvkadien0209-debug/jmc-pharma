import type { Metadata } from "next";
export const metadata: Metadata = { title: "JMC CRM", robots: { index: false, follow: false } };
export default function CrmRoot({ children }: { children: React.ReactNode }) {
  return <div lang="vi" className="min-h-screen bg-slate-50 text-slate-900">{children}</div>;
}
