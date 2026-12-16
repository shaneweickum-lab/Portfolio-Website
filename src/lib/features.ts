/**
 * The Workshop (AI tutoring, glossary, courses, articles, play & learn) is built but kept hidden while the
 * spiritual side is the focus. Set NEXT_PUBLIC_WORKSHOP_ENABLED=true (and redeploy) to bring it back:
 * the gateway home, the wing switch, nav/footer links, /workshop pages and the tech booking/course
 * paths all return together. Defaults to hidden.
 */
export const WORKSHOP_ENABLED = process.env.WORKSHOP_FLAG === "true"; // set in next.config.ts from NEXT_PUBLIC_WORKSHOP_ENABLED

/** Where "Home" points: the spiritual home is the front door while the Workshop is hidden. */
export const HOME_PATH = WORKSHOP_ENABLED ? "/home" : "/";
