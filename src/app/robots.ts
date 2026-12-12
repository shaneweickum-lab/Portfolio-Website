import type { MetadataRoute } from "next";
import { WORKSHOP_ENABLED } from "@/lib/features";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://shaneweickum.com").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/client/", ...(WORKSHOP_ENABLED ? [] : ["/workshop"])] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
