"use client";

import Image from "next/image";
import { useState } from "react";
import { Share, SquarePlus, X } from "lucide-react";
import { useInstall } from "./install";

const KEY = "sanctuary-install-dismissed";

function wasDismissed() {
  try {
    const t = Number(localStorage.getItem(KEY) || 0);
    return Date.now() - t < 30 * 86_400_000; // ask again after a month
  } catch {
    return false;
  }
}

/** Invites the client to add the Sanctuary to their home screen (hidden once installed or dismissed). */
export function InstallCard() {
  const install = useInstall();
  const [dismissed, setDismissed] = useState(wasDismissed);
  const [steps, setSteps] = useState(false);

  if (!install.ready || install.standalone || dismissed) return null;
  if (!install.canPrompt && !install.ios) return null;

  function dismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(KEY, String(Date.now()));
    } catch {}
  }

  return (
    <section className="relative mb-6 overflow-hidden rounded-2xl border border-signal/30 bg-gradient-to-br from-signal/[0.09] via-transparent to-transparent p-5" aria-label="Install the app">
      <button type="button" onClick={dismiss} className="press absolute right-1.5 top-1.5 flex min-h-11 min-w-11 items-center justify-center rounded-full text-faint hover:text-foreground" aria-label="Not now">
        <X size={18} aria-hidden />
      </button>
      <div className="flex items-start gap-4 pr-8">
        <Image src="/icons/app-192.png" alt="" width={52} height={52} className="shrink-0 rounded-[14px] shadow-[0_0_24px_rgb(var(--signal-rgb)/0.3)]" />
        <div className="min-w-0">
          <p className="font-display text-xl font-semibold text-bright">Keep the Sanctuary on your phone</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">Open your readings, sessions and studio in one tap, full screen, like an app.</p>
        </div>
      </div>
      {install.canPrompt ? (
        <button type="button" onClick={() => install.prompt()} className="btn-gold btn-sm mt-4 w-full sm:w-auto">
          Install the app
        </button>
      ) : steps ? (
        <ol className="mt-4 space-y-2 text-sm text-muted">
          <li className="flex items-center gap-2"><span className="text-signal">1.</span> Tap <Share size={16} className="text-foreground" aria-label="Share" /> <strong className="text-foreground">Share</strong> in Safari&apos;s toolbar</li>
          <li className="flex items-center gap-2"><span className="text-signal">2.</span> Choose <SquarePlus size={16} className="text-foreground" aria-hidden /> <strong className="text-foreground">Add to Home Screen</strong></li>
        </ol>
      ) : (
        <button type="button" onClick={() => setSteps(true)} className="btn-ghost btn-sm mt-4 w-full sm:w-auto">
          Show me how
        </button>
      )}
    </section>
  );
}
