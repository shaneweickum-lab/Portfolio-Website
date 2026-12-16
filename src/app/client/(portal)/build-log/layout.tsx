import { notFound } from "next/navigation";
import { WORKSHOP_ENABLED } from "@/lib/features";

/** The AI school's Sanctuary pages exist only while the Workshop is switched on. */
export default function Layout({ children }: { children: React.ReactNode }) {
  if (!WORKSHOP_ENABLED) notFound();
  return <div data-wing="workshop">{children}</div>;
}
