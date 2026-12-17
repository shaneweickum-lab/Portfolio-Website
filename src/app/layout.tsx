import { SHARE_IMAGES } from "@/lib/share";
import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter, JetBrains_Mono, Noto_Sans_Runic } from "next/font/google";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { MagicBackdrop } from "@/components/magic/magic-backdrop";
import { SiteChrome } from "@/components/site-chrome";
import { SiteFrame } from "@/components/site-frame";
import { THRESHOLD_GATE_SCRIPT, Threshold } from "@/components/magic/threshold";
import { WORKSHOP_ENABLED } from "@/lib/features";
import { RegisterAppSw } from "@/components/pwa/register-app-sw";
import { AppShell } from "@/components/client/app-shell";
import { INSTALL_EARLY_SCRIPT } from "@/components/pwa/early-script";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const runic = Noto_Sans_Runic({
  variable: "--font-runic",
  subsets: ["runic"],
  weight: "400",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://shaneweickum.com"),
  title: {
    default: "Shane Weickum",
    template: "%s · Shane Weickum",
  },
  description:
    "Shane Weickum offers tarot, runes, I Ching and oracle readings, energy cleansing, and spiritual education through DreamWell School of Magick.",
  applicationName: "DreamWell",
  manifest: "/app.webmanifest",
  appleWebApp: { capable: true, title: "DreamWell", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  openGraph: {
    title: "Shane Weickum",
    description:
      "Divination, energy cleansing, and spiritual education. Ancient wisdom, modern understanding.",
    type: "website",
    siteName: "Shane Weickum",
    images: SHARE_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    images: SHARE_IMAGES,
    title: "Shane Weickum",
    description: "Divination, energy cleansing, and spiritual education. Ancient wisdom, modern understanding.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a09",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning /* the entrance gate script may add a class before hydration */
      className={`dark ${cormorant.variable} ${runic.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <script dangerouslySetInnerHTML={{ __html: INSTALL_EARLY_SCRIPT }} />
        <RegisterAppSw />
        {!WORKSHOP_ENABLED ? (
          <>
            <script dangerouslySetInnerHTML={{ __html: THRESHOLD_GATE_SCRIPT }} />
            <noscript><style>{".threshold{display:none!important}"}</style></noscript>
          </>
        ) : null}
        <a href="#content" className="skip-link">Skip to content</a>
        <MagicBackdrop />
        {WORKSHOP_ENABLED ? <><Threshold wing="knowledge" /><Threshold wing="workshop" /></> : <Threshold wing="spiritual" />}
        <SiteChrome><SiteNav /></SiteChrome>
        <AppShell />
        <main id="content" tabIndex={-1} className="relative z-10 flex-1 outline-none"><SiteFrame>{children}</SiteFrame></main>
        <SiteChrome><SiteFooter /></SiteChrome>
      </body>
    </html>
  );
}
