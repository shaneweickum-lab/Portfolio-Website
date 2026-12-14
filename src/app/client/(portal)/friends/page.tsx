"use client";

import { PageHeader } from "@/components/client/page-header";
import { FriendsView } from "@/components/community/friends-view";

export default function FriendsPage() {
  return (
    <div>
      <PageHeader eyebrow="Community" title="Friends" subtitle="Find friends who study the cards, chat with them, and read together in the Divination Studio." />
      <FriendsView />
    </div>
  );
}
