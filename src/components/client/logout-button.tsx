"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { forgetPushOnThisDevice } from "@/components/pwa/client-push";

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await forgetPushOnThisDevice();
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/client/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className="flex shrink-0 items-center gap-1.5 min-h-11 rounded-full px-3 py-2 text-sm text-muted transition-colors hover:text-bright disabled:opacity-50"
    >
      <LogOut size={15} aria-hidden /> {busy ? "Leaving…" : "Log out"}
    </button>
  );
}
