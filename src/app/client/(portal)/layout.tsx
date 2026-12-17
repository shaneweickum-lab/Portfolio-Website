import Link from "next/link";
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
      <div
        data-sanctuary
        className="mx-auto w-full max-w-[88rem] pt-3 md:pt-12 lg:grid lg:min-h-[calc(100dvh-5rem)] lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-6 lg:pl-10 lg:pt-0"
      >
        <PortalNav />
        <div className="min-w-0 max-w-4xl px-4 pb-10 sm:px-6 md:pb-12 lg:px-10 lg:pt-12">
          {children}
          {/* On desktop the site footer is hidden inside the Sanctuary so the sidebar can stay in view; keep the legal links. */}
          <p className="mt-14 hidden flex-wrap items-center gap-x-3 text-[0.68rem] uppercase tracking-[0.2em] text-faint lg:flex">
            <Link href="/privacy" className="hover:text-bright">Privacy</Link>
            <span aria-hidden>·</span>
            <Link href="/terms" className="hover:text-bright">Terms</Link>
            <span aria-hidden>·</span>
            <span>&copy; {new Date().getFullYear()} Shane Weickum</span>
          </p>
        </div>
      </div>
    </>
  );
}
