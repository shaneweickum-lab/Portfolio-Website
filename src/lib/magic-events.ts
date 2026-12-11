/** Fire a burst of sparkles at a screen position (picked up by <MagicBackdrop/>). */
export function sparkleBurst(x: number, y: number, count = 28) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("magic:burst", { detail: { x, y, count } }));
}
