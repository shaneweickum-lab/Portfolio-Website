"use client";

import { usePathname } from "next/navigation";

/** Signed-in Sanctuary pages (not the login/signup screens). */
/** Full-screen game: it brings its own shell, so the site header, footer and sidebar are all left out. */
export const isGamePath = (pathname: string) => pathname === "/proving-ground" || pathname.startsWith("/proving-ground/");

export function isPortalPath(pathname: string) {
  return pathname.startsWith("/client/") && !/^\/client\/(login|signup)(\/|$)/.test(pathname);
}

/**
 * Hides the public site header/footer inside the admin app (it has its own navigation), and on
 * phones everywhere, where the app shell provides a top bar and tab bar.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/") || isGamePath(pathname)) return null;
  // On phones the app shell (top bar + bottom tabs) replaces the website header and footer everywhere.
  // display: contents keeps the sticky header working from md up.
  return <div className="hidden md:contents">{children}</div>;
}
