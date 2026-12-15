"use client";

import { usePathname } from "next/navigation";

/** Signed-in Sanctuary pages (not the login/signup screens). */
export function isPortalPath(pathname: string) {
  return pathname.startsWith("/client/") && !/^\/client\/(login|signup)(\/|$)/.test(pathname);
}

/**
 * Hides the public site header/footer inside the admin app (it has its own navigation), and on
 * phones inside the Sanctuary, which becomes an app there with its own top bar and tab bar.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  // display: contents keeps the sticky header working from md up.
  if (isPortalPath(pathname)) return <div className="hidden md:contents">{children}</div>;
  // In the installed app on phones the app shell replaces the website header and footer (html.is-app is set
  // by an inline script before first paint, so the website header never flashes).
  return <div className="contents app-site-chrome">{children}</div>;
}
