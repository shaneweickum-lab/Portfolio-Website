import type { Metadata } from "next";
import { CommunityAdmin } from "@/components/admin/community-admin";

export const metadata: Metadata = { title: "Community" };

export default function CommunityPage() {
  return <CommunityAdmin />;
}
