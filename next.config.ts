import type { NextConfig } from "next";

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Baked in at build time so code for the hidden Workshop is dropped from the browser bundles entirely.
  env: { WORKSHOP_FLAG: process.env.NEXT_PUBLIC_WORKSHOP_ENABLED === "true" ? "true" : "false" },
  async redirects() {
    // The old Projects area became Play & Learn.
    return [{ source: "/workshop/projects/:path*", destination: "/workshop/play", permanent: true }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      {
        // The admin service worker must never be served stale, and is allowed to control /admin.
        source: "/admin-sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/admin" },
        ],
      },
      { source: "/admin.webmanifest", headers: [{ key: "Content-Type", value: "application/manifest+json" }] },
      // The Sanctuary app's service worker (whole-site scope; the admin keeps its own narrower one).
      { source: "/app-sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
      { source: "/app.webmanifest", headers: [{ key: "Content-Type", value: "application/manifest+json" }] },
    ];
  },
};

export default nextConfig;
