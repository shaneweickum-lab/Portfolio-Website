import { notFound } from "next/navigation";
import { WORKSHOP_ENABLED } from "@/lib/features";

const SCHOOLS = ["magick", "technology"];

/** Each school's classroom wears that school's colours. Only exists while more than one school is open. */
export default async function ClassroomLayout({ children, params }: { children: React.ReactNode; params: Promise<{ school: string }> }) {
  const { school } = await params;
  if (!WORKSHOP_ENABLED || !SCHOOLS.includes(school)) notFound();
  return <div data-wing={school === "technology" ? "workshop" : undefined}>{children}</div>;
}
