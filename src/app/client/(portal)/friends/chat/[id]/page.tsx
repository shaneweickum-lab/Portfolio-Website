"use client";

import Link from "next/link";
import { use } from "react";
import { PageHeader } from "@/components/client/page-header";
import { ChatPanel } from "@/components/community/chat-panel";

export default function FriendChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/client/friends" className="max-md:!hidden mb-6 inline-block text-sm text-ember hover:text-bright">&larr; Friends</Link>
      <PageHeader eyebrow="Chat" title="Messages" />
      <ChatPanel kind="f" id={id} />
      <p className="mt-4 text-xs text-faint">Be kind. Use the flag on a message to report it. Reports are read by Shane.</p>
    </div>
  );
}
