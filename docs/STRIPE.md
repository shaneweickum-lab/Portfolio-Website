# Stripe card payments

Cash App is unchanged and remains the default. Card payments appear on the booking confirmation only when Stripe is switched on.

## What is built
- Booking confirmation shows **Pay by card** (and Cash App as the alternative) once enabled.
- `POST /api/appointments/[id]/checkout` makes a Stripe Checkout Session. The price is read from the booking, never from the browser.
- `POST /api/stripe/webhook` verifies Stripe's signature, then confirms the booking. Each event is applied once (`stripe_events`).
- Safeguards: amount must match the booking exactly (otherwise held and you are notified); a payment that arrives after the hold expired restores the slot if it is free, otherwise refunds in full; a booking already paid another way is refunded automatically; refunds and disputes notify the admin phone.
- Admin payment panel and the accounting ledger show the method (Card or Cash App).

## Turning it on
1. In Stripe (test mode first), copy the secret key.
2. Add a webhook endpoint `https://<domain>/api/stripe/webhook` with events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`, `charge.dispute.created`; copy its signing secret.
3. Set in Vercel: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, then `STRIPE_ENABLED=true`. Redeploy.
4. Make one test booking with card `4242 4242 4242 4242`, then switch to live keys.

## Not built yet
Course payments by card, admin-issued refunds from the app, Stripe fees in the ledger, receipts/invoices by email, Apple Pay and Google Pay (available automatically in Checkout once enabled in the Stripe dashboard).
