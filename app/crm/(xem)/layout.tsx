import { redirect } from "next/navigation";
import { currentUser, logAccess } from "@/lib/auth";
export const dynamic = "force-dynamic";
// Trang chi tiet mo trong cua so pop-up: khong co menu; moi link dao sau tiep ngay trong cua so
export default async function Xem({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  if (!u) redirect("/crm/login");
  await logAccess("view", u.username);
  return <main className="px-3 py-4 sm:px-6">{children}</main>;
}
