import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/client";
import { PortalNav } from "@/components/client/portal-nav";

export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/client/login");

  return (
    <>
      {/* Phones get the app shell (see AppShell in the root layout); tablets and up get the site header and a tab row. */}
      <div className="mx-auto w-full max-w-5xl px-4 pb-10 pt-3 sm:px-6 md:py-12">
        <PortalNav />
        {children}
      </div>
    </>
  );
}
