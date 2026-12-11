/**
 * The Workshop (AI tutoring, glossary, courses, articles, projects) is built but kept hidden while the
 * spiritual side is the focus. Set NEXT_PUBLIC_WORKSHOP_ENABLED=true (and redeploy) to bring it back:
 * the gateway home, the wing switch, nav/footer links, /workshop pages and the tech booking/course
 * paths all return together. Defaults to hidden.
 */
export const WORKSHOP_ENABLED = process.env.NEXT_PUBLIC_WORKSHOP_ENABLED === "true";
