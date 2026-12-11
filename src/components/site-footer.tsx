import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          &copy; {new Date().getFullYear()} Shane Weickum.
        </p>
        <div className="flex flex-wrap gap-5">
          <Link href="/home" className="hover:text-foreground">
            Home
          </Link>
          <Link href="/divination" className="hover:text-foreground">
            Divination
          </Link>
          <Link href="/cleansing" className="hover:text-foreground">
            Cleansing
          </Link>
          <Link href="/dreamwell" className="hover:text-foreground">
            Learn
          </Link>
          <Link href="/appointments" className="hover:text-foreground">
            Book
          </Link>
        </div>
      </div>
    </footer>
  );
}
