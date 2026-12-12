import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Baked in at build time so code for the hidden Workshop is dropped from the browser bundles entirely.
  env: { WORKSHOP_FLAG: process.env.NEXT_PUBLIC_WORKSHOP_ENABLED === "true" ? "true" : "false" },
  async headers() {
    return [
      {
        // The admin service worker must never be served stale, and is allowed to control /admin.
        source: "/admin-sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/admin" },
        ],
      },
      { source: "/admin.webmanifest", headers: [{ key: "Content-Type", value: "application/manifest+json" }] },
    ];
  },
};

export default nextConfig;
