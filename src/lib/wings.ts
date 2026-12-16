import { HOME_PATH } from "@/lib/features";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

/** The site has two wings sharing one login, one booking system and one visual DNA. */
export type WingKey = "spiritual" | "workshop" | "neutral";

export function wingForPath(pathname: string): WingKey {
  // With the Workshop hidden there is only one wing, so every page uses the spiritual nav and footer.
  if (!WORKSHOP) return "spiritual";
  if (pathname === "/workshop" || pathname.startsWith("/workshop/")) return "workshop";
  // The gateway and shared tools (booking, accounts) belong to neither wing.
  if (pathname === "/" || pathname.startsWith("/appointments") || pathname.startsWith("/client")) return "neutral";
  return "spiritual";
}

export interface NavLink {
  href: string;
  label: string;
}

export const WING_NAV: Record<WingKey, NavLink[]> = {
  spiritual: [
    { href: HOME_PATH, label: "Home" },
    { href: "/divination", label: "Divination" },
    { href: "/cleansing", label: "Cleansing" },
    { href: "/grimoire", label: "Grimoire" },
    { href: "/dreamwell", label: "Learn" },
    { href: "/appointments", label: "Reserve" },
    { href: "/client/login", label: "Sanctuary" },
  ],
  workshop: WORKSHOP ? [
    { href: "/workshop", label: "Home" },
    { href: "/workshop/tutoring", label: "Tutoring" },
    { href: "/workshop/courses", label: "Courses" },
    { href: "/workshop/glossary", label: "Glossary" },
    { href: "/workshop/patterns", label: "Patterns" },
    { href: "/workshop/articles", label: "Articles" },
    { href: "/workshop/projects", label: "Projects" },
    { href: "/appointments?wing=tech", label: "Book" },
    { href: "/client/login", label: "Account" },
  ] : [],
  neutral: WORKSHOP ? [
    { href: "/appointments", label: "Reserve" },
    { href: "/client/login", label: "Account" },
  ] : [],
};

export const WING_FOOTER: Record<WingKey, { tagline: string; links: NavLink[] }> = {
  spiritual: {
    tagline: "Ancient wisdom. Modern understanding.",
    links: [
      { href: "/divination", label: "Divination" },
      { href: "/cleansing", label: "Cleansing" },
      { href: "/grimoire", label: "Grimoire" },
      { href: "/grimoire/numerology/calculator", label: "Numerology" },
      { href: "/dreamwell", label: "Learn" },
      { href: "/appointments", label: "Reserve" },
      { href: "/ethics", label: "Ethics" },
    ],
  },
  workshop: WORKSHOP ? {
    tagline: "Making AI make sense.",
    links: [
      { href: "/workshop/tutoring", label: "Tutoring" },
      { href: "/workshop/courses", label: "Courses" },
      { href: "/workshop/glossary", label: "Glossary" },
      { href: "/workshop/articles", label: "Articles" },
      { href: "/workshop/projects", label: "Projects" },
      { href: "/appointments?wing=tech", label: "Book" },
    ],
  } : { tagline: "", links: [] },
  neutral: WORKSHOP ? {
    tagline: "One curious mind. Many schools.",
    links: [
      { href: "/home", label: "School of Magick" },
      { href: "/workshop", label: "School of Technology" },
      { href: "/appointments", label: "Reserve" },
      { href: "/client/login", label: "Account" },
    ],
  } : { tagline: "", links: [] },
};
