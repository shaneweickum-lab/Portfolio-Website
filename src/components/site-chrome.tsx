"use client";

import { usePathname } from "next/navigation";

/** Hides the public site header/footer inside the admin app (the installed phone app has its own navigation). */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return <>{children}</>;
}
