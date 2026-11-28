import { redirect } from "next/navigation";
import { currentUser, logAccess } from "@/lib/auth";
import Nav from "@/components/crm/Nav";
import Popup from "@/components/crm/Popup";
export const dynamic = "force-dynamic";
export default async function Secure({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  if (!u) redirect("/crm/login");
  await logAccess("view", u.username);
  return (
    <div className="lg:flex">
      <Nav user={u.username} />
      <Popup />
      <main className="min-w-0 flex-1 px-3 py-4 sm:px-6 lg:py-6">{children}</main>
    </div>
  );
}
