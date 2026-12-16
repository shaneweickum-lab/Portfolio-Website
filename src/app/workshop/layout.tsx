import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WORKSHOP_ENABLED } from "@/lib/features";

export const metadata: Metadata = {
  title: { default: "DreamWell School of Artificial Intelligence", template: "%s · DreamWell AI" },
  description:
    "AI tutoring, courses, a plain-English glossary and explainers from Shane Weickum. Making AI make sense.",
};

/** Marks everything inside as the technical wing; globals.css swaps the palette via :has([data-wing]). */
export default function WorkshopLayout({ children }: { children: React.ReactNode }) {
  if (!WORKSHOP_ENABLED) notFound();
  return <div data-wing="workshop">{children}</div>;
}
