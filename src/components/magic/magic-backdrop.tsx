"use client";

import { useEffect, useRef } from "react";

type Star = { x: number; y: number; r: number; a: number; speed: number; phase: number; depth: number; warm: boolean };
type Mote = { x: number; y: number; r: number; vy: number; vx: number; a: number; phase: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hue: number };
type Streak = { x: number; y: number; vx: number; vy: number; life: number; max: number };

// Follow the active wing's palette (CSS variables), refreshed periodically.
let GOLD = "241, 221, 166";
let AMETHYST = "170, 140, 215";
function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const bright = cs.getPropertyValue("--bright-rgb").trim().split(/\s+/);
  const wonder = cs.getPropertyValue("--wonder-rgb").trim().split(/\s+/);
  if (bright.length === 3) GOLD = bright.join(", ");
  if (wonder.length === 3) AMETHYST = wonder.map((n) => Math.min(255, Number(n) + 48)).join(", ");
}

/** Fixed night sky: twinkling stars, drifting golden motes, rare shooting stars,
 *  a soft sparkle trail behind the cursor, and click/tap bursts. */
export function MagicBackdrop() {
  const skyRef = useRef<HTMLCanvasElement>(null);
  const sparkRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const sky = skyRef.current;
    const sparkCanvas = sparkRef.current;
    if (!sky || !sparkCanvas) return;
    const skyCtx = sky.getContext("2d");
    const sparkCtx = sparkCanvas.getContext("2d");
    if (!skyCtx || !sparkCtx) return;

    readPalette();
    const paletteTimer = window.setInterval(readPalette, 600);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let w = 0, h = 0;
    let stars: Star[] = [];
    let motes: Mote[] = [];
    const sparks: Spark[] = [];
    const streaks: Streak[] = [];
    let raf = 0;
    let last = performance.now();
    let nextStreak = last + 4000 + Math.random() * 6000;
    const pointer = { x: 0, y: 0, nx: 0, ny: 0 };
    let lastTrail = 0;

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      for (const c of [sky!, sparkCanvas!]) {
        c.width = Math.floor(w * dpr);
        c.height = Math.floor(h * dpr);
        c.style.width = `${w}px`;
        c.style.height = `${h}px`;
      }
      skyCtx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      sparkCtx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(170, Math.floor((w * h) / 9500));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.2 + 0.3,
        a: Math.random() * 0.55 + 0.25,
        speed: Math.random() * 1.4 + 0.4,
        phase: Math.random() * Math.PI * 2,
        depth: Math.random() * 0.9 + 0.1,
        warm: Math.random() < 0.28,
      }));
      motes = Array.from({ length: w < 640 ? 10 : 20 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 2.2 + 0.8,
        vy: -(Math.random() * 6 + 3),
        vx: (Math.random() - 0.5) * 4,
        a: Math.random() * 0.35 + 0.1,
        phase: Math.random() * Math.PI * 2,
      }));
      if (reduced) drawSky(0, 0);
    }

    function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb}, ${a})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawSky(t: number, dt: number) {
      const ctx = skyCtx!;
      ctx.clearRect(0, 0, w, h);
      const px = pointer.nx * 14;
      const py = pointer.ny * 14;

      for (const s of stars) {
        const tw = reduced ? 1 : 0.55 + 0.45 * Math.sin(t * 0.001 * s.speed + s.phase);
        const x = s.x + px * s.depth;
        const y = s.y + py * s.depth;
        ctx.fillStyle = s.warm ? `rgba(${GOLD}, ${s.a * tw})` : `rgba(232, 236, 245, ${s.a * tw})`;
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.r > 1.1) glow(ctx, x, y, s.r * 5, s.warm ? GOLD : "200, 215, 255", 0.12 * tw);
      }

      for (const m of motes) {
        m.y += m.vy * dt;
        m.x += (m.vx + Math.sin(t * 0.0004 + m.phase) * 3) * dt;
        if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
        if (m.x < -10) m.x = w + 10;
        if (m.x > w + 10) m.x = -10;
        glow(ctx, m.x, m.y, m.r * 6, GOLD, m.a * (0.6 + 0.4 * Math.sin(t * 0.0012 + m.phase)));
      }

      for (let i = streaks.length - 1; i >= 0; i--) {
        const s = streaks[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const k = 1 - s.life / s.max;
        if (k <= 0) { streaks.splice(i, 1); continue; }
        const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 0.12, s.y - s.vy * 0.12);
        g.addColorStop(0, `rgba(255, 246, 220, ${0.9 * k})`);
        g.addColorStop(1, "rgba(255, 246, 220, 0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.12, s.y - s.vy * 0.12);
        ctx.stroke();
      }
    }

    function drawStarGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.quadraticCurveTo(x, y, x + size, y);
      ctx.quadraticCurveTo(x, y, x, y + size);
      ctx.quadraticCurveTo(x, y, x - size, y);
      ctx.quadraticCurveTo(x, y, x, y - size);
      ctx.fill();
    }

    function drawSparks(dt: number) {
      const ctx = sparkCtx!;
      ctx.clearRect(0, 0, w, h);
      if (!sparks.length) return;
      ctx.globalCompositeOperation = "lighter";
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life += dt;
        if (p.life >= p.max) { sparks.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 40 * dt;
        p.vx *= 0.985;
        const k = 1 - p.life / p.max;
        const rgb = p.hue === 0 ? GOLD : AMETHYST;
        glow(ctx, p.x, p.y, p.size * 3.2, rgb, 0.35 * k);
        ctx.fillStyle = `rgba(${rgb}, ${0.95 * k})`;
        drawStarGlyph(ctx, p.x, p.y, p.size * (0.6 + 0.4 * k));
      }
      ctx.globalCompositeOperation = "source-over";
    }

    function spawn(x: number, y: number, n: number, speed: number) {
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const v = Math.random() * speed;
        sparks.push({
          x, y,
          vx: Math.cos(ang) * v,
          vy: Math.sin(ang) * v - speed * 0.25,
          life: 0,
          max: 0.6 + Math.random() * 0.7,
          size: Math.random() * 3 + 2,
          hue: Math.random() < 0.8 ? 0 : 1,
        });
      }
      if (sparks.length > 260) sparks.splice(0, sparks.length - 260);
    }

    function frame(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (now > nextStreak) {
        const fromLeft = Math.random() < 0.5;
        streaks.push({
          x: fromLeft ? Math.random() * w * 0.5 : w * 0.5 + Math.random() * w * 0.5,
          y: Math.random() * h * 0.4,
          vx: (fromLeft ? 1 : -1) * (420 + Math.random() * 260),
          vy: 200 + Math.random() * 160,
          life: 0,
          max: 0.9,
        });
        nextStreak = now + 7000 + Math.random() * 9000;
      }
      drawSky(now, dt);
      drawSparks(dt);
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (reduced || raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function onMove(e: PointerEvent) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.nx = e.clientX / w - 0.5;
      pointer.ny = e.clientY / h - 0.5;

      // light-follow on cards
      const card = (e.target as Element | null)?.closest?.(".arcane-card") as HTMLElement | null;
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      }

      if (!reduced && finePointer && e.pointerType === "mouse") {
        const now = performance.now();
        if (now - lastTrail > 38) {
          lastTrail = now;
          spawn(e.clientX, e.clientY, 1, 26);
        }
      }
    }
    function onDown(e: PointerEvent) {
      if (!reduced) spawn(e.clientX, e.clientY, 14, 120);
    }
    function onBurst(e: Event) {
      const d = (e as CustomEvent<{ x: number; y: number; count: number }>).detail;
      if (!reduced) spawn(d.x, d.y, d.count, 210);
    }
    function onVisibility() {
      if (document.hidden) stop();
      else start();
    }
    let resizeTimer: number | undefined;
    function onResize() {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    }

    resize();
    start();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("magic:burst", onBurst);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      window.clearInterval(paletteTimer);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("magic:burst", onBurst);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <>
      <canvas ref={skyRef} aria-hidden className="pointer-events-none fixed inset-0 -z-[1]" />
      <canvas ref={sparkRef} aria-hidden className="pointer-events-none fixed inset-0 z-[60]" />
    </>
  );
}
