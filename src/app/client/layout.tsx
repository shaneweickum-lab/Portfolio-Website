import Link from 'next/link';

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-parchment">
      <nav className="border-b border-forest-green/20 bg-obsidian sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/client/dashboard" className="text-gold font-serif text-2xl">
              Sanctuary
            </Link>
            <div className="flex gap-6">
              <Link
                href="/client/dashboard"
                className="text-parchment hover:text-gold transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/client/appointments"
                className="text-parchment hover:text-gold transition-colors"
              >
                Appointments
              </Link>
              <Link
                href="/client/readings"
                className="text-parchment hover:text-gold transition-colors"
              >
                Readings
              </Link>
              <Link
                href="/client/journal"
                className="text-parchment hover:text-gold transition-colors"
              >
                Journal
              </Link>
              <Link
                href="/client/settings"
                className="text-parchment hover:text-gold transition-colors"
              >
                Settings
              </Link>
            </div>
          </div>
          <div className="flex gap-4">
            <Link
              href="/"
              className="text-parchment hover:text-gold transition-colors text-sm"
            >
              Public Site
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="text-parchment hover:text-gold transition-colors text-sm"
              >
                Logout
              </button>
            </form>
          </div>
        </div>
      </nav>
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
