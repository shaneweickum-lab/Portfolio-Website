"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

const COLLAPSE_THRESHOLD = 120;

const crossfade = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
  transition: { duration: 0.25, ease: "easeOut" as const },
};

function Crescent() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 text-signal drop-shadow-[0_0_8px_rgb(var(--signal-rgb)/0.8)] transition-transform duration-700 group-hover:rotate-[24deg]" aria-hidden>
      <path d="M15.5 3.2a9 9 0 1 0 5.3 11.9 7.2 7.2 0 0 1-5.3-11.9Z" fill="currentColor" />
      <path d="m19 4 .6 1.4L21 6l-1.4.6L19 8l-.6-1.4L17 6l1.4-.6L19 4Z" fill="var(--accent-bright)" />
    </svg>
  );
}

export function Logo() {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setCollapsed(window.scrollY > COLLAPSE_THRESHOLD);
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <Link href="/" className="group flex items-center gap-2.5 whitespace-nowrap text-foreground" aria-label="Shane Weickum, home">
      <Crescent />
      <AnimatePresence mode="wait" initial={false}>
        {collapsed ? (
          <motion.span key="c" className="font-display text-xl font-semibold tracking-wide" {...crossfade}>
            S<span className="text-signal">·</span>W
          </motion.span>
        ) : (
          <motion.span key="e" className="font-display text-xl font-semibold tracking-wide" {...crossfade}>
            Shane <span className="text-gilded">Weickum</span>
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );
}
