/**
 * The link-preview image: an animated tarot-card reveal (Moon, Sun, Star, then the finished card).
 * Its FIRST frame is the finished card, so platforms that only show a still (iMessage, Facebook, X, LinkedIn)
 * display the full image, while GIF-friendly ones (Discord, Slack) play the animation.
 * Regenerate with `node scripts/og-animation/render.mjs`.
 */
export const SHARE_IMAGES = [
  {
    url: "/share/shane-weickum-reveal.gif",
    width: 800,
    height: 420,
    type: "image/gif",
    alt: "Shane Weickum: tarot, runes, I Ching, energy cleansing and spiritual education",
  },
];
