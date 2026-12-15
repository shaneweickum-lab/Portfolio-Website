"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useInstall } from "@/components/pwa/install";

const COLLAPSE_THRESHOLD = 120;

const crossfade = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
  transition: { duration: 0.25, ease: "easeOut" as const },
};

export function Logo() {
  const [collapsed, setCollapsed] = useState(false);
  // In the installed app the header carries the school's name; the website keeps Shane's.
  const { standalone } = useInstall();

  useEffect(() => {
    function handleScroll() {
      setCollapsed(window.scrollY > COLLAPSE_THRESHOLD);
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (standalone) {
    return (
      <Link href="/" className="group flex min-h-11 items-center whitespace-nowrap text-foreground" aria-label="DreamWell School of Magick, home">
        <AnimatePresence mode="wait" initial={false}>
          {collapsed ? (
            <motion.span key="c" className="font-display text-lg font-medium uppercase tracking-[0.42em]" {...crossfade}>
              D<span className="text-signal">·</span>W
            </motion.span>
          ) : (
            <motion.span key="e" className="flex flex-col leading-tight" {...crossfade}>
              <span className="font-display text-[1.05rem] font-medium uppercase tracking-[0.34em]">
                Dream<span className="text-signal">Well</span>
              </span>
              <span className="mt-0.5 text-[0.58rem] uppercase tracking-[0.34em] text-muted">School of Magick</span>
            </motion.span>
          )}
        </AnimatePresence>
      </Link>
    );
  }

  return (
    <Link href="/" className="group flex min-h-11 items-center whitespace-nowrap text-foreground" aria-label="Shane Weickum, home">
      <AnimatePresence mode="wait" initial={false}>
        {collapsed ? (
          <motion.span key="c" className="font-display text-lg font-medium uppercase tracking-[0.42em]" {...crossfade}>
            S<span className="text-signal">·</span>W
          </motion.span>
        ) : (
          <motion.span key="e" className="font-display text-[0.95rem] font-medium uppercase tracking-[0.42em] sm:text-lg" {...crossfade}>
            Shane <span className="text-signal">Weickum</span>
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );
}
