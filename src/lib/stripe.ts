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

/**
 * Managed Payments (Stripe as merchant of record) is a second opt-in, for the self-paced COURSES only. Booked
 * sessions are live human services, which Stripe does not allow under Managed Payments, so they never use it.
 * It needs STRIPE_MANAGED_PAYMENTS=true plus an eligible product tax code in STRIPE_COURSE_TAX_CODE (for example
 * an "On demand Online Courses" code). The Dashboard terms and Stripe's eligibility review must be done first.
 */
export const managedPaymentsTaxCode = () => (process.env.STRIPE_COURSE_TAX_CODE || "").trim();
export const managedPaymentsEnabled = () => process.env.STRIPE_MANAGED_PAYMENTS === "true" && /^txcd_\d{8}$/.test(managedPaymentsTaxCode());

export const siteUrl= (fallback: string) => (process.env.NEXT_PUBLIC_SITE_URL || fallback).replace(/\/$/, "");
export const toCents = (usd: number | string) => Math.round(Number(usd) * 100);
