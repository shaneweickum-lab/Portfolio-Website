import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClassroomsAdmin } from "@/components/admin/classrooms-admin";
import { WORKSHOP_ENABLED } from "@/lib/features";

export const metadata: Metadata = { title: "Classrooms" };

export default function ClassroomsPage() {
  if (!WORKSHOP_ENABLED) notFound();
  return <ClassroomsAdmin />;
}
