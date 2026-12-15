import type { Metadata } from "next";
import { SpreadsAdmin } from "@/components/admin/spreads-admin";

export const metadata: Metadata = { title: "Community spreads" };

export default function SpreadsPage() {
  return <SpreadsAdmin />;
}
