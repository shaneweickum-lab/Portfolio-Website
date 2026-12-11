/**
 * The link-preview image, served by src/app/share/preview.png/route.ts:
 *  - platforms that animate GIFs in previews (Discord, Slack, Telegram) get the animated tarot-card reveal;
 *  - everything else gets a still of the finished card (the animation's last frame).
 * Regenerate both with `node scripts/og-animation/render.mjs`.
 * Both files share one aspect ratio (1.905), so the declared size fits either.
 */
export const SHARE_IMAGES = [
  {
    url: "/share/preview.png",
    width: 1200,
    height: 630,
    alt: "Shane Weickum: tarot, runes, I Ching, energy cleansing and spiritual education",
  },
];
