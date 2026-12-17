"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "framer-motion";
import {
  BookMarked, CalendarDays, ChevronLeft, ChevronRight, Compass, Download, Eye, GraduationCap, Hash, Home, LogOut,
  Blocks, Cpu, FlaskConical, Hammer, MoreHorizontal, Moon, NotebookPen, ScrollText, Scale, Settings, Sparkles, Users, WandSparkles, Wind, X,
} from "lucide-react";
import { isGamePath, isPortalPath } from "@/components/site-chrome";
import { useWaiting } from "./use-waiting";
import { useInstall } from "@/components/pwa/install";
import { forgetPushOnThisDevice } from "@/components/pwa/client-push";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

type Tab = { href: string; label: string; icon: typeof Home; also?: string[] };

/** Inside the Sanctuary. */
const TABS: Tab[] = [
  { href: "/client/dashboard", label: "Overview", icon: Home },
  { href: "/client/appointments", label: "Sessions", icon: CalendarDays },
  { href: "/client/studio", label: "Studio", icon: WandSparkles },
  { href: "/client/learning", label: "Learn", icon: GraduationCap, also: ["/client/classroom"] },
];

/** Everywhere else in the installed app: the school itself. */
const SITE_TABS: Tab[] = [
  { href: "/", label: "Home", icon: Home, also: ["/home"] },
  { href: "/dreamwell", label: "Learn", icon: GraduationCap, also: ["/academy"] },
  { href: "/appointments", label: "Book", icon: CalendarDays },
  { href: "/client/dashboard", label: "Sanctuary", icon: Moon, also: ["/client/login", "/client/signup"] },
];

/** The Sanctuary's own pages that don't fit on the tab bar. */
const MORE: Tab[] = [
  { href: "/client/readings", label: "Readings", icon: ScrollText },
  { href: "/client/journal", label: "Journal", icon: NotebookPen },
  { href: "/client/friends", label: "Friends", icon: Users },
  ...(WORKSHOP ? [{ href: "/client/lab", label: "Prompt Lab", icon: FlaskConical }, { href: "/client/build-log", label: "Build log", icon: Hammer }] : []),
  { href: "/client/numerology", label: "Numerology", icon: Hash, also: ["/client/codex"] },
  { href: "/client/settings", label: "Settings", icon: Settings },
];

/** The School of Technology's own tab bar (only exists when the Workshop is switched on). */
const TECH_TABS: Tab[] = [
  { href: "/workshop", label: "Home", icon: Home },
  { href: "/workshop/courses", label: "Courses", icon: GraduationCap },
  { href: "/workshop/play", label: "Play", icon: Blocks },
  { href: "/appointments?wing=tech", label: "Book", icon: CalendarDays, also: ["/appointments"] },
];
const TECH_MORE: Tab[] = [
  { href: "/workshop/tutoring", label: "Tutoring", icon: Sparkles },
  { href: "/workshop/glossary", label: "AI glossary", icon: BookMarked },
  { href: "/workshop/patterns", label: "Pattern Library", icon: Blocks },
  { href: "/workshop/articles", label: "Field notes", icon: ScrollText },
  { href: "/client/dashboard", label: "Sanctuary", icon: Moon },
];
const isAiPath = (p: string) => WORKSHOP && /^\/(workshop|client\/(lab|build-log|classroom\/technology))(\/|$)/.test(p);
const isTechPath = (p: string) => WORKSHOP && (p === "/workshop" || p.startsWith("/workshop/"));

/** Pages of the school that live under More rather than on the tab bar. */
const EXPLORE: Tab[] = [
  { href: "/divination", label: "Divination", icon: Eye },
  { href: "/cleansing", label: "Cleansing", icon: Wind },
  { href: "/grimoire", label: "Grimoire", icon: BookMarked },
  ...(WORKSHOP ? [{ href: "/workshop/patterns", label: "Pattern Library", icon: Blocks }, { href: "/workshop/glossary", label: "AI glossary", icon: BookMarked }] : []),
  { href: "/grimoire/numerology/calculator", label: "Numerology calculator", icon: Hash },
];
const ABOUT: Tab[] = [
  { href: "/journey", label: "The Journey", icon: Compass },
  { href: "/ethics", label: "Ethics", icon: Scale },
];

const SITE_TITLES: [RegExp, string][] = [
  [/^\/$|^\/home/, "Welcome"],
  [/^\/divination/, "Divination"],
  [/^\/cleansing/, "Cleansing"],
  [/^\/grimoire\/tarot/, "Tarot"],
  [/^\/grimoire\/runes/, "Runes"],
  [/^\/grimoire\/iching/, "I Ching"],
  [/^\/grimoire\/numerology/, "Numerology"],
  [/^\/grimoire\/entries/, "Entries"],
  [/^\/grimoire/, "Grimoire"],
  [/^\/workshop\/patterns/, "Patterns"],
  [/^\/workshop\/glossary/, "Glossary"],
  [/^\/workshop\/courses/, "AI courses"],
  [/^\/workshop\/tutoring/, "Tutoring"],
  [/^\/workshop\/articles/, "Field notes"],
  [/^\/workshop\/play/, "Play & Learn"],
  [/^\/workshop/, "Technology"],
  [/^\/dreamwell/, "Courses"],
  [/^\/academy/, "Academy"],
  [/^\/appointments\/thanks/, "Thank you"],
  [/^\/appointments/, "Reserve"],
  [/^\/journey/, "The Journey"],
  [/^\/ethics/, "Ethics"],
  [/^\/privacy/, "Privacy"],
  [/^\/terms/, "Terms"],
  [/^\/client\/(login|signup)/, "Sanctuary"],
];

const TITLES: [RegExp, string][] = [
  [/^\/client\/dashboard/, "Home"],
  [/^\/client\/appointments/, "Sessions"],
  [/^\/client\/readings/, "Readings"],
  [/^\/client\/classroom\/technology/, "Technology"],
  [/^\/client\/classroom\/magick/, "Magick"],
  [/^\/client\/learning\/[^/]+\/certificate/, "Certificate"],
  [/^\/client\/learning\/[^/]+\/lesson/, "Lesson"],
  [/^\/client\/learning\/[^/]+/, "Course"],
  [/^\/client\/learning/, "Learning"],
  [/^\/client\/lab\/new/, "New prompt"],
  [/^\/client\/lab\/[^/]+/, "Prompt"],
  [/^\/client\/lab/, "Prompt Lab"],
  [/^\/client\/build-log\/new/, "New entry"],
  [/^\/client\/build-log\/[^/]+/, "Build log entry"],
  [/^\/client\/build-log/, "Build log"],
  [/^\/client\/journal\/new/, "New entry"],
  [/^\/client\/journal\/[^/]+/, "Journal entry"],
  [/^\/client\/journal/, "Journal"],
  [/^\/client\/studio\/spreads/, "Spreads"],
  [/^\/client\/studio\/together/, "Read together"],
  [/^\/client\/studio\/new/, "New reading"],
  [/^\/client\/studio\/[^/]+/, "Reading"],
  [/^\/client\/studio/, "Studio"],
  [/^\/client\/friends\/chat/, "Messages"],
  [/^\/client\/friends/, "Friends"],
  [/^\/client\/(numerology|codex)/, "Numerology"],
  [/^\/client\/settings/, "Settings"],
];

export type ShellContext = "sanctuary" | "site";
const titleFor = (p: string, ctx: ShellContext) => (ctx === "sanctuary" ? TITLES : SITE_TITLES).find(([re]) => re.test(p))?.[1] ?? "DreamWell";
const matches = (p: string, t: Tab) => [t.href, ...(t.also ?? [])].some((h) => p === h || p.startsWith(`${h}/`));

/** Full-screen moments (a reading in progress, a chat) where the tab bar would be in the way. */
const isFocusRoute = (p: string) =>
  /^\/client\/studio\/(?!new$|spreads|together\/new)[^/]+/.test(p) || /^\/client\/friends\/chat\//.test(p);

/** Pages one level below a tab show a back button instead of the brand mark. */
function parentOf(p: string, ctx: ShellContext): string | null {
  if (ctx === "site") {
    const segs = p.split("/").filter(Boolean);
    if (segs.length <= 1 || p.startsWith("/client")) return null;
    return "/" + segs.slice(0, -1).join("/");
  }
  const parts = p.split("/").filter(Boolean); // client, section, ...
  if (parts.length <= 2) return null;
  if (parts[1] === "classroom") return "/client/learning";
  if (parts[1] === "learning" && parts.length > 3) return `/client/learning/${parts[2]}`;
  if (parts[1] === "studio" && parts[2] === "spreads" && parts.length > 3) return "/client/studio/spreads";
  if (parts[1] === "numerology") return "/client/numerology";
  return `/client/${parts[1]}`;
}

function useScrolled(threshold = 56) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > threshold);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [threshold]);
  return scrolled;
}

/** True while the on-screen keyboard is likely up (a text field has focus). */
function useTyping() {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLElement && (el.matches("input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), textarea, select") || el.isContentEditable);
    const onIn = (e: FocusEvent) => isField(e.target) && setTyping(true);
    const onOut = (e: FocusEvent) => isField(e.target) && setTyping(false);
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);
  return typing;
}

/** Phone-only top bar: brand mark (or back), with the page title fading in once you scroll. */
export function AppTopBar({ context }: { context: ShellContext }) {
  const pathname = usePathname();
  const router = useRouter();
  const scrolled = useScrolled();
  const waiting = useWaiting();
  const parent = parentOf(pathname, context);
  const isMagick = /^\/client\/classroom\/magick/.test(pathname);
  const isAi = WORKSHOP && /^\/(workshop|client\/(lab|build-log|classroom\/technology))(\/|$)/.test(pathname);
  const title = titleFor(pathname, context);
  const schoolName = isAi ? "DreamWell School of Technology" : WORKSHOP && !isMagick ? "DreamWell School of Knowledge" : "DreamWell School of Magick";

  // Hierarchical, like a native app: Back always goes up a level, never out of the section you are in.
  const back = () => parent && router.push(parent);

  return (
    <header
      className={`sticky top-0 z-40 select-none pt-[env(safe-area-inset-top)] transition-[background-color,border-color,backdrop-filter] duration-300 md:hidden ${
        scrolled ? "border-b border-signal/15 bg-background/80 backdrop-blur-xl" : "border-b border-transparent bg-background/0"
      }`}
    >
      <div className="relative mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-3">
        {parent ? (
          <button type="button" onClick={back} className="press -ml-1 flex min-h-11 min-w-11 items-center gap-0.5 rounded-full pr-2 text-sm text-ember" aria-label="Back">
            <ChevronLeft size={22} aria-hidden /> <span>Back</span>
          </button>
        ) : (
          <Link href="/" className="press flex min-h-11 items-center gap-2.5 pl-1" aria-label={`${schoolName}, home`}>
            <Image src="/icons/app-192.png" alt="" width={30} height={30} className="shrink-0 rounded-[9px] shadow-[0_0_18px_rgb(var(--signal-rgb)/0.25)]" priority />
            <span className={`flex flex-col whitespace-nowrap leading-tight transition-opacity duration-300 ${scrolled ? "opacity-0" : "opacity-100"}`}>
              <span className="font-display text-[0.98rem] font-semibold text-gilded min-[380px]:text-[1.05rem]">{schoolName}</span>
              <span className="text-[0.58rem] uppercase tracking-[0.34em] text-muted">{context === "sanctuary" ? "Sanctuary" : title === "Welcome" ? "Welcome" : title}</span>
            </span>
          </Link>
        )}

        <p
          aria-hidden
          className={`pointer-events-none absolute left-1/2 max-w-[55%] -translate-x-1/2 truncate font-display text-lg font-semibold text-bright transition-all duration-300 ${
            scrolled || parent ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
          }`}
        >
          {title}
        </p>

        {context === "sanctuary" ? (
          <Link
            href="/client/friends"
            className="press relative flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted hover:text-bright"
            aria-label={waiting > 0 ? `Friends, ${waiting} waiting` : "Friends"}
          >
            <Users size={20} aria-hidden />
            {waiting > 0 ? (
              <span className="absolute right-1 top-1.5 min-w-[1.05rem] rounded-full bg-signal px-1 text-center text-[10px] font-semibold leading-[1.05rem] text-background">
                {waiting > 9 ? "9+" : waiting}
              </span>
            ) : null}
          </Link>
        ) : (
          <Link href="/appointments" className="press flex min-h-11 min-w-11 items-center justify-center rounded-full text-signal hover:text-bright" aria-label="Book a session">
            <Sparkles size={20} aria-hidden />
          </Link>
        )}
      </div>
    </header>
  );
}

const noopSubscribe = () => () => {};

/** Phone-only bottom tab bar plus the "More" sheet. Rendered into <body> so page transitions never move it. */
export function AppTabBar({ context }: { context: ShellContext }) {
  const pathname = usePathname();
  const tech = context === "site" && isTechPath(pathname);
  const tabs = context === "sanctuary" ? TABS : tech ? TECH_TABS : SITE_TABS;
  const waiting = useWaiting();
  const typing = useTyping();
  const reduce = useReducedMotion();
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  // The sheet belongs to the page it was opened on, so it closes by itself after any navigation.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const moreOpen = openOn === pathname;
  const closeMore = useCallback(() => setOpenOn(null), []);

  const hidden = isFocusRoute(pathname) || typing;
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("has-tabbar", !hidden);
    return () => root.classList.remove("has-tabbar");
  }, [hidden]);

  if (!mounted) return null;
  const moreActive = (context === "sanctuary" ? MORE : tech ? TECH_MORE : [...EXPLORE, ...ABOUT, { href: "/privacy" }, { href: "/terms" }] as Tab[]).some((t) => matches(pathname, t));

  return createPortal(
    <>
      <nav
        aria-label="DreamWell"
        className={`app-tabbar fixed inset-x-0 bottom-0 z-50 select-none border-t border-signal/15 bg-[#0c0b09]/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl transition-transform duration-300 md:hidden ${
          hidden ? "translate-y-full" : "translate-y-0"
        }`}
        aria-hidden={hidden || undefined}
      >
        <div className="mx-auto grid h-16 max-w-md grid-cols-5">
          {tabs.map((t) => {
            const active = matches(pathname, t);
            return (
              <Link
                key={t.href}
                href={t.href}
                tabIndex={hidden ? -1 : undefined}
                aria-current={active ? "page" : undefined}
                className={`press relative flex flex-col items-center justify-center gap-1 text-[10.5px] tracking-wide transition-colors ${active ? "text-bright" : "text-muted"}`}
              >
                {active ? (
                  <motion.span
                    layoutId={reduce ? undefined : "tab-glow"}
                    className="absolute top-0 h-[2px] w-8 rounded-full bg-signal shadow-[0_0_12px_2px_rgb(var(--signal-rgb)/0.7)]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                ) : null}
                <t.icon size={22} strokeWidth={active ? 2 : 1.6} aria-hidden className={active ? "text-signal drop-shadow-[0_0_8px_rgb(var(--signal-rgb)/0.6)]" : ""} />
                {t.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setOpenOn(pathname)}
            tabIndex={hidden ? -1 : undefined}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            className={`press relative flex flex-col items-center justify-center gap-1 text-[10.5px] tracking-wide transition-colors ${moreActive ? "text-bright" : "text-muted"}`}
          >
            {moreActive ? (
              <motion.span
                layoutId={reduce ? undefined : "tab-glow"}
                className="absolute top-0 h-[2px] w-8 rounded-full bg-signal shadow-[0_0_12px_2px_rgb(var(--signal-rgb)/0.7)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            ) : null}
            <span className="relative">
              <MoreHorizontal size={22} strokeWidth={moreActive ? 2 : 1.6} aria-hidden className={moreActive ? "text-signal" : ""} />
              {waiting > 0 ? <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-signal shadow-[0_0_6px_rgb(var(--signal-rgb))]" aria-hidden /> : null}
            </span>
            More
          </button>
        </div>
      </nav>
      <MoreSheet open={moreOpen} onClose={closeMore} pathname={pathname} waiting={waiting} context={context} />
    </>,
    document.body
  );
}

function MoreSheet({ open, onClose, pathname, waiting, context }: { open: boolean; onClose: () => void; pathname: string; waiting: number; context: ShellContext }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const dragControls = useDragControls();
  const install = useInstall();
  const [leaving, setLeaving] = useState(false);
  const [iosHelp, setIosHelp] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  async function logout() {
    setLeaving(true);
    try {
      await forgetPushOnThisDevice();
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/client/login");
      router.refresh();
    }
  }

  const showInstall = install.ready && !install.standalone && (install.canPrompt || install.ios);
  const installRow = showInstall ? (
    <li className="border-t border-white/[0.06]">
      <button
        type="button"
        onClick={async () => {
          if (install.canPrompt) {
            if (await install.prompt()) onClose();
          } else setIosHelp((v) => !v);
        }}
        className="press flex min-h-14 w-full items-center gap-3.5 px-4 text-left"
        aria-expanded={install.canPrompt ? undefined : iosHelp}
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-ember"><Download size={18} aria-hidden /></span>
        <span className="flex-1">Install the app</span>
      </button>
      {iosHelp ? (
        <p className="px-4 pb-4 text-sm leading-relaxed text-muted">
          In Safari, tap the <strong className="text-foreground">Share</strong> button, then{" "}
          <strong className="text-foreground">Add to Home Screen</strong>.
        </p>
      ) : null}
    </li>
  ) : null;

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label="More">
          <motion.button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[28px] border-t border-signal/25 bg-[#12110e] shadow-[0_-20px_60px_rgb(0_0_0/0.6)]"
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            drag={reduce ? false : "y"}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => (info.offset.y > 90 || info.velocity.y > 500) && onClose()}
          >
            {/* Only this header starts the swipe-down, so the list below can scroll freely. */}
            <div className="shrink-0 touch-none px-4 pt-2" onPointerDown={(e) => !reduce && dragControls.start(e)}>
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/15" aria-hidden />
              <div className="mb-2 flex items-center justify-between px-1">
                <div className="leading-tight">
                  <p className="font-display text-2xl font-semibold text-gilded">DreamWell</p>
                  <p className="text-[0.6rem] uppercase tracking-[0.34em] text-muted">{context === "sanctuary" ? "Sanctuary" : isTechPath(pathname) ? "School of Technology" : "School of Magick"}</p>
                </div>
                <button type="button" onClick={onClose} onPointerDown={(e) => e.stopPropagation()} className="press flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted" aria-label="Close">
                  <X size={20} aria-hidden />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3">

            {WORKSHOP ? (
              <div role="group" aria-label="Switch school" className="mb-4 grid grid-cols-2 gap-1 rounded-2xl border border-signal/20 bg-white/[0.03] p-1">
                {[
                  { href: "/home", label: "Magick", Icon: Moon, on: !isAiPath(pathname) },
                  { href: "/workshop", label: "Technology", Icon: Cpu, on: isAiPath(pathname) },
                ].map(({ href, label, Icon, on }) => (
                  <Link key={href} href={href} onClick={onClose} aria-current={on ? "true" : undefined}
                    className={`press flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm ${on ? "bg-signal/20 text-bright" : "text-muted"}`}>
                    <Icon size={16} aria-hidden /> {label}
                  </Link>
                ))}
              </div>
            ) : null}

            {context === "sanctuary" ? (
              <>
                <SheetList items={MORE} pathname={pathname} waiting={waiting} onClose={onClose} />
                <p className="eyebrow mb-2 mt-5 px-1">✦ DreamWell</p>
                <SheetList
                  items={[
                    { href: "/", label: "Home", icon: Home },
                    { href: "/appointments", label: "Book a session", icon: Sparkles, accent: true },
                    ...EXPLORE,
                    { href: "/dreamwell", label: "Courses", icon: GraduationCap },
                    ...ABOUT,
                  ]}
                  pathname={pathname}
                  waiting={0}
                  onClose={onClose}
                  extra={installRow}
                />
              </>
            ) : isTechPath(pathname) ? (
              <>
                <SheetList items={TECH_MORE} pathname={pathname} waiting={0} onClose={onClose} />
                <p className="eyebrow mb-2 mt-5 px-1">✦ About</p>
                <SheetList
                  items={[...ABOUT, { href: "/privacy", label: "Privacy", icon: ScrollText }, { href: "/terms", label: "Terms", icon: ScrollText }]}
                  pathname={pathname}
                  waiting={0}
                  onClose={onClose}
                  extra={installRow}
                />
              </>
            ) : (
              <>
                <SheetList items={[{ href: "/appointments", label: "Book a session", icon: Sparkles, accent: true }, ...EXPLORE]} pathname={pathname} waiting={0} onClose={onClose} />
                <p className="eyebrow mb-2 mt-5 px-1">✦ About</p>
                <SheetList
                  items={[...ABOUT, { href: "/privacy", label: "Privacy", icon: ScrollText }, { href: "/terms", label: "Terms", icon: ScrollText }]}
                  pathname={pathname}
                  waiting={0}
                  onClose={onClose}
                  extra={installRow}
                />
              </>
            )}

            </div>

            {context === "sanctuary" ? (
              <div className="shrink-0 border-t border-white/[0.06] px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
                <button
                  type="button"
                  onClick={logout}
                  disabled={leaving}
                  className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.06] text-sm text-muted disabled:opacity-50"
                >
                  <LogOut size={16} aria-hidden /> {leaving ? "Leaving…" : "Log out"}
                </button>
              </div>
            ) : (
              <div className="shrink-0 border-t border-white/[0.06] px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 text-center text-[0.65rem] uppercase tracking-[0.2em] text-faint">
                &copy; {new Date().getFullYear()} Shane Weickum
              </div>
            )}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

type SheetItem = Tab & { accent?: boolean };

/** One grouped card of tappable rows in the More sheet. */
function SheetList({ items, pathname, waiting, onClose, extra }: { items: SheetItem[]; pathname: string; waiting: number; onClose: () => void; extra?: React.ReactNode }) {
  return (
    <ul className="overflow-hidden rounded-2xl border border-signal/12 bg-white/[0.025]">
      {items.map((t, i) => {
        const active = matches(pathname, t);
        return (
          <li key={t.href} className={i ? "border-t border-white/[0.06]" : ""}>
            <Link href={t.href} onClick={onClose} aria-current={active ? "page" : undefined} className={`press flex min-h-14 items-center gap-3.5 px-4 ${active ? "text-bright" : "text-foreground"}`}>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${active || t.accent ? "bg-signal/20 text-signal" : "bg-white/[0.05] text-ember"}`}>
                <t.icon size={18} aria-hidden />
              </span>
              <span className="flex-1">{t.label}</span>
              {t.href === "/client/friends" && waiting > 0 ? (
                <span className="rounded-full bg-signal px-2 text-xs font-semibold leading-5 text-background" aria-label={`${waiting} waiting`}>{waiting}</span>
              ) : null}
              <ChevronRight size={16} className="text-faint" aria-hidden />
            </Link>
          </li>
        );
      })}
      {extra}
    </ul>
  );
}

/**
 * The installed app's chrome for the whole site: on phones it replaces the website header and footer with
 * a top bar and a bottom tab bar (the important pages as icons, the rest under More). It is on for every
 * page on phones, in the browser as well as the installed app.
 */
export function AppShell() {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/") || isGamePath(pathname)) return null;
  const portal = isPortalPath(pathname);
  const context: ShellContext = portal ? "sanctuary" : "site";
  return (
    <>
      <AppTopBar context={context} />
      <AppTabBar context={context} />
    </>
  );
}
