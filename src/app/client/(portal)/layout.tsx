import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/client";
import { PortalNav } from "@/components/client/portal-nav";

export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/client/login");

  return (
    <>
      {/* Phones get the app shell (see AppShell in the root layout); tablets get a tab row; desktops a sidebar. */}
      <div className="mx-auto w-full max-w-6xl px-4 pb-10 pt-3 sm:px-6 md:py-12 lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-14">
        <PortalNav />
        <div className="min-w-0 max-w-4xl">{children}</div>
      </div>
    </>
  );
}
