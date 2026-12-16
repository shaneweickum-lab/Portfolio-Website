import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PromptsAdmin } from "@/components/admin/prompts-admin";
import { WORKSHOP_ENABLED } from "@/lib/features";

export const metadata: Metadata = { title: "Community prompts" };

export default function PromptsPage() {
  if (!WORKSHOP_ENABLED) notFound();
  return <PromptsAdmin />;
}
