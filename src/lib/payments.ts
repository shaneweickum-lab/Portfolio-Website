/** Cash App payment link for an amount in USD (the site takes Cash App only, confirmed by hand). */
export function cashAppUrl(amountUsd: number | string): string {
  const tag = (process.env.NEXT_PUBLIC_CASH_APP_TAG || "$shane0423").replace(/^\$?/, "$");
  const amount = Number(amountUsd);
  return `https://cash.app/${tag}/${Number.isFinite(amount) ? amount.toFixed(2).replace(/\.00$/, "") : ""}`;
}
