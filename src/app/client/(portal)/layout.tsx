import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/client";
import { PortalNav } from "@/components/client/portal-nav";

export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/client/login");

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-6 sm:py-12">
      <PortalNav />
      {children}
    </div>
  );
}
