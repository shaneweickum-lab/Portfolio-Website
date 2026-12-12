import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { HomeContent } from "@/components/home/home-content";
import { WORKSHOP_ENABLED } from "@/lib/features";

export const metadata: Metadata = {
  title: { absolute: "Shane Weickum · Tarot, Runes & Energy Cleansing" },
  description:
    "Discover your inner wisdom through divination, energy cleansing, and spiritual guidance. Ancient wisdom. Modern understanding.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  // With the Workshop hidden, the spiritual home lives at "/".
  if (!WORKSHOP_ENABLED) permanentRedirect("/");
  return <HomeContent />;
}
