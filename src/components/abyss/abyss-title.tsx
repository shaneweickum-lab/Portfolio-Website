"use client";

import { useEffect, useRef } from "react";
import { generateAbyss, seabedAt } from "@/game/abyss/world";
import type { AbyssFrame } from "@/game/abyss/sim";
import { IntroScreen } from "@/components/proving-ground/intro-screen";
import { drawDive } from "./abyss-view";

/** A made-up cruise for the title screen: no simulation, just a sub gliding down and along a generated seabed. */
function cruise() {
  const world = generateAbyss(4242, { width: [420, 420], depth: [55, 80], outcrops: [5, 7], currents: [1, 2], currentSpeed: [0.3, 0.4], target: "seabed" });
  const frames: AbyssFrame[] = [];
  for (let i = 0, x = 18; x < world.width - 40; i++, x += 0.12) {
    const t = i * 0.1;
    const floor = seabedAt(world, x);
    const z = Math.min(floor - 7, 6 + t * 0.35) + Math.sin(t * 0.25) * 1.2;
    frames.push({ t, x, z, fill: 0.55, hp: 100, bat: 1, th: 0.6, tv: 0.1 * Math.cos(t * 0.25) });
  }
  return { world, frames };
}

export function AbyssTitle({ onDone }: { onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const { world, frames } = cruise();
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const start = 300; // begin already under water
    let raf = 0, last = 0, size = "";
    const t0 = performance.now();
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 33 || document.hidden) return;
      last = now;
      const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      const key = `${w}x${h}@${dpr}`;
      if (key !== size) { size = key; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const ctx = cv.getContext("2d"); if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const secs = still ? 0 : (now - t0) / 1000;
      const index = start + (Math.floor(secs * 10) % (frames.length - start));
      drawDive(ctx, world, frames[index], w, h, { tether: false, clock: still ? 3 : now / 1000, frames, index, hud: false });
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="absolute inset-0 z-[90] bg-[#02060a]">
      <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
      <IntroScreen onDone={onDone} text={{ eyebrow: "A Proving Ground expansion · Preview", title: ["Into the", "Abyss"], tagline: "Pressure, buoyancy and the dark. Build a machine that comes back.", label: "Into the Abyss title screen" }} />
    </div>
  );
}
