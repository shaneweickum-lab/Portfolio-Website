import type { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { AccountView } from "@/components/admin/account-view";

export const metadata: Metadata = { title: "Account" };

export default async function AdminAccountPage() {
  const session = await getAdminSession();
  return <AccountView email={session?.email ?? ""} />;
}
