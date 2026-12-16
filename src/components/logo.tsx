"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { brandFor } from "@/lib/brand";
import { wingForPath } from "@/lib/wings";

const COLLAPSE_THRESHOLD = 120;

const crossfade = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
  transition: { duration: 0.25, ease: "easeOut" as const },
};

export function Logo() {
  const [collapsed, setCollapsed] = useState(false);
  const wing = wingForPath(usePathname());
  const brand = brandFor(wing);

  useEffect(() => {
    function handleScroll() {
      setCollapsed(window.scrollY > COLLAPSE_THRESHOLD);
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <Link href={wing === "workshop" ? brand.home : "/"} className="group flex min-h-11 items-center whitespace-nowrap text-foreground" aria-label={brand.label}>
      <AnimatePresence mode="wait" initial={false}>
        {collapsed ? (
          <motion.span key={`c-${wing}`} className="font-display text-lg font-medium uppercase tracking-[0.42em]" {...crossfade}>
            {brand.short[0]}<span className="text-signal">·</span>{brand.short[1]}
          </motion.span>
        ) : (
          <motion.span key={`e-${wing}`} className="flex flex-col leading-tight" {...crossfade}>
            <span className="font-display text-[1.05rem] font-medium uppercase tracking-[0.34em]">
              {brand.first}<span className="text-signal">{brand.second}</span>
            </span>
            <span className="mt-0.5 text-[0.58rem] uppercase tracking-[0.34em] text-muted">{brand.tag}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );
}
