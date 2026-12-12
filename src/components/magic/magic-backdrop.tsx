"use client";

import { useEffect, useRef } from "react";

type Star = { x: number; y: number; r: number; a: number; speed: number; phase: number; depth: number; warm: boolean };
type Mote = { x: number; y: number; r: number; vy: number; vx: number; a: number; phase: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hue: number; g?: number; rot?: number; vr?: number };
type Rune = { x: number; y: number; size: number; vy: number; sway: number; rot: number; vr: number; age: number; life: number; ch: string; phase: number; amethyst: boolean };
type Streak = { x: number; y: number; vx: number; vy: number; life: number; max: number };

// The 24 runes of the Elder Futhark.
const RUNES = Array.from("ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ");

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

/** Fixed night sky: twinkling stars, drifting golden motes, slowly rising glowing runes, rare shooting stars,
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
    let runeFont = "";
    let runeReady = false;

    // The runic font is loaded by next/font on demand; read its real family name and make sure it is ready
    // before drawing, so runes never appear as empty boxes.
    const probe = document.createElement("span");
    probe.className = "font-runic";
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
    probe.textContent = "ᚠ";
    document.body.appendChild(probe);
    // first family only: the generated metric-fallback face after it is not loadable on its own
    runeFont = getComputedStyle(probe).fontFamily.split(",")[0].trim();
    probe.remove();
    let disposed = false;
    document.fonts.load(`40px ${runeFont}`, "ᚠᚢᚦ").then(() => {
      runeReady = true;
      if (!disposed && reduced) drawSky(0, 0);
    }).catch(() => {});
    const paletteTimer = window.setInterval(readPalette, 600);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let w = 0, h = 0;
    let stars: Star[] = [];
    let motes: Mote[] = [];
    let runes: Rune[] = [];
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
      runes = Array.from({ length: w < 640 ? 7 : 15 }, () => makeRune(true));
      if (reduced) drawSky(0, 0);
    }

    function makeRune(initial: boolean): Rune {
      const life = 16 + Math.random() * 14;
      return {
        x: Math.random() * w,
        y: initial ? Math.random() * h : h + 40,
        size: 26 + Math.random() * 36,
        vy: -(5 + Math.random() * 7),
        sway: 6 + Math.random() * 14,
        rot: (Math.random() - 0.5) * 0.5,
        vr: (Math.random() - 0.5) * 0.05,
        // Reduced motion: hold every rune at its brightest, never move.
        age: reduced ? life / 2 : initial ? Math.random() * life : 0,
        life,
        ch: RUNES[Math.floor(Math.random() * RUNES.length)],
        phase: Math.random() * Math.PI * 2,
        amethyst: Math.random() < 0.3,
      };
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

      if (runeReady) {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let i = 0; i < runes.length; i++) {
          let r = runes[i];
          r.age += dt;
          if (r.age >= r.life) { r = runes[i] = makeRune(false); }
          const k = r.age / r.life;
          // fade in and out over the rune's life, with a slow candle-flicker on top
          const flicker = reduced ? 1 : 0.8 + 0.2 * Math.sin(t * 0.0017 + r.phase);
          const a = Math.pow(Math.sin(Math.PI * k), 1.4) * 0.2 * flicker;
          if (a < 0.004) continue;
          r.y += r.vy * dt;
          r.rot += r.vr * dt;
          const x = r.x + Math.sin(t * 0.0003 + r.phase) * r.sway + px * 0.5;
          const y = r.y + py * 0.5;
          const rgb = r.amethyst ? AMETHYST : GOLD;
          glow(ctx, x, y, r.size * 1.5, rgb, a * 0.55);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(r.rot);
          ctx.font = `${r.size}px ${runeFont}`;
          ctx.fillStyle = `rgba(${rgb}, ${a})`;
          ctx.fillText(r.ch, 0, 0);
          ctx.restore();
        }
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

    // Sacred-geometry marks (0..5) and runes (>= 6 → index into RUNES)
    const GEO = 6;
    function drawSymbol(ctx: CanvasRenderingContext2D, g: number, x: number, y: number, r: number, rot: number, rgb: string, a: number) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = `rgba(${rgb}, ${a})`;
      ctx.fillStyle = `rgba(${rgb}, ${a})`;
      ctx.lineWidth = 1.2;
      ctx.lineJoin = "round";
      const poly = (n: number, rad: number, off = -Math.PI / 2, step = 1) => {
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const t = off + ((i * step) % n) * (Math.PI * 2 / n);
          const px = Math.cos(t) * rad, py = Math.sin(t) * rad;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      };
      const circ = (cx: number, cy: number, rad: number) => { ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke(); };
      if (g >= GEO) {
        if (runeReady) {
          ctx.font = `${r * 4.2}px ${runeFont}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(RUNES[(g - GEO) % RUNES.length], 0, 0);
        } else poly(3, r * 1.5);
      } else if (g === 0) { poly(3, r * 1.6); }                       // triangle
      else if (g === 1) { poly(3, r * 1.6); poly(3, r * 1.6, Math.PI / 2); } // hexagram
      else if (g === 2) { circ(-r * 0.6, 0, r * 1.1); circ(r * 0.6, 0, r * 1.1); } // vesica piscis
      else if (g === 3) { poly(5, r * 1.6, -Math.PI / 2, 2); circ(0, 0, r * 1.6); } // pentacle
      else if (g === 4) { circ(0, 0, r); for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3; circ(Math.cos(t) * r, Math.sin(t) * r, r); } } // flower of life
      else { poly(4, r * 1.7, Math.PI / 4); poly(4, r * 1.7, 0); circ(0, 0, 1.4); } // square + diamond
      ctx.restore();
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
        if (p.g === undefined) drawStarGlyph(ctx, p.x, p.y, p.size * (0.6 + 0.4 * k));
        else {
          p.rot = (p.rot ?? 0) + (p.vr ?? 0) * dt;
          drawSymbol(ctx, p.g, p.x, p.y, p.size * (0.8 + 0.2 * k), p.rot, rgb, 0.95 * k);
        }
      }
      ctx.globalCompositeOperation = "source-over";
    }

    function spawn(x: number, y: number, n: number, speed: number, glyphs = false) {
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
          ...(glyphs ? {
            g: Math.floor(Math.random() * (GEO + RUNES.length)),
            rot: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 3,
            size: Math.random() * 3 + 5,
            max: 0.9 + Math.random() * 0.8,
          } : {}),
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
      if (!reduced) spawn(e.clientX, e.clientY, 9, 110, true);
    }
    function onBurst(e: Event) {
      const d = (e as CustomEvent<{ x: number; y: number; count: number }>).detail;
      if (!reduced) spawn(d.x, d.y, d.count, 210, true);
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
      disposed = true;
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
