import type { Metadata, Viewport } from "next";
import { RegisterAdminSw } from "@/components/admin/register-sw";

export const metadata: Metadata = {
  manifest: "/admin.webmanifest",
  applicationName: "Observatory",
  appleWebApp: { capable: true, title: "Observatory", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple-touch-icon.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0c1412",
  viewportFit: "cover",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <RegisterAdminSw />
      {children}
    </>
  );
}
