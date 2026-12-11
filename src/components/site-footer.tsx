import Link from "next/link";

const LINKS = [
  { href: "/divination", label: "Divination" },
  { href: "/cleansing", label: "Cleansing" },
  { href: "/grimoire", label: "Grimoire" },
  { href: "/dreamwell", label: "Learn" },
  { href: "/appointments", label: "Book" },
  { href: "/ethics", label: "Ethics" },
];

export function SiteFooter() {
  return (
    <footer className="relative z-10 mt-24 border-t border-signal/15 bg-background/50 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="divider-ornate mb-10" aria-hidden>
          <span className="text-lg">✦</span>
        </div>
        <div className="flex flex-col items-center gap-6 text-center">
          <p className="font-display text-2xl text-gilded">Ancient wisdom. Modern understanding.</p>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="transition-colors hover:text-bright">
                {l.label}
              </Link>
            ))}
          </nav>
          <p className="text-xs text-faint">&copy; {new Date().getFullYear()} Shane Weickum</p>
        </div>
      </div>
    </footer>
  );
}
