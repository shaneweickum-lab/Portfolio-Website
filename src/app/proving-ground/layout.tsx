import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WORKSHOP_ENABLED } from "@/lib/features";

export const metadata: Metadata = {
  title: { absolute: "The Proving Ground · DreamWell Technology" },
  description: "A robotics engineering game: build the machine, engineer its intelligence, prove its adaptability.",
};

/** Hidden together with the rest of the Workshop until NEXT_PUBLIC_WORKSHOP_ENABLED is on. */
export default function ProvingGroundLayout({ children }: { children: React.ReactNode }) {
  if (!WORKSHOP_ENABLED) notFound();
  return children;
}
