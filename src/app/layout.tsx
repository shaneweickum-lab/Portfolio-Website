import { SHARE_IMAGES } from "@/lib/share";
import type { Metadata } from "next";
import { Cormorant_Garamond, Inter, JetBrains_Mono, Noto_Sans_Runic } from "next/font/google";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { MagicBackdrop } from "@/components/magic/magic-backdrop";
import { SiteChrome } from "@/components/site-chrome";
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
  preload: false,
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`dark ${cormorant.variable} ${runic.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <MagicBackdrop />
        <SiteChrome><SiteNav /></SiteChrome>
        <main className="relative z-10 flex-1">{children}</main>
        <SiteChrome><SiteFooter /></SiteChrome>
      </body>
    </html>
  );
}
