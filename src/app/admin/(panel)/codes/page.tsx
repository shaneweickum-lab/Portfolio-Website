import type { Metadata } from "next";
import { CodesView } from "@/components/admin/codes-view";

export const metadata: Metadata = { title: "Codes" };

export default function CodesPage() {
  return <CodesView />;
}
