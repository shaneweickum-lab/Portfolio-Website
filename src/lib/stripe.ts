import Stripe from "stripe";

/**
 * Stripe is opt-in. It is on only when STRIPE_ENABLED=true AND a secret key exists, so deploying this code
 * changes nothing until the keys are added. Amounts are always taken from the database, never from the browser.
 */
export const stripeEnabled = () => process.env.STRIPE_ENABLED === "true" && Boolean(process.env.STRIPE_SECRET_KEY);

let client: Stripe | null = null;
export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  if (!client) client = new Stripe(key, { maxNetworkRetries: 2, appInfo: { name: "shaneweickum.com" } });
  return client;
}

export const siteUrl = (fallback: string) => (process.env.NEXT_PUBLIC_SITE_URL || fallback).replace(/\/$/, "");
export const toCents = (usd: number | string) => Math.round(Number(usd) * 100);
