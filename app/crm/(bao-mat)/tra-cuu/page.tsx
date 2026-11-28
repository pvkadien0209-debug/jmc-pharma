import { redirect } from "next/navigation";
// Duong dan cu: chuyen sang phan Quan tri cong ty
export default function Cu({ searchParams }: { searchParams: Record<string, string> }) {
  redirect("/crm/quan-tri/tra-cuu?" + new URLSearchParams(searchParams).toString());
}
