-- Stripe card payments, alongside Cash App. Cash App stays the default and is unchanged: a NULL payment_method
-- means "Cash App / manual". Stripe fills these in only when a card payment completes.
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS payment_method TEXT CHECK (payment_method IN ('cash_app', 'stripe')),
  ADD COLUMN IF NOT EXISTS stripe_checkout_session_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_payment_intent_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS appointments_stripe_session_idx
  ON public.appointments (stripe_checkout_session_id) WHERE stripe_checkout_session_id IS NOT NULL;

-- Every Stripe webhook event we have processed, so a redelivered event is never applied twice.
CREATE TABLE IF NOT EXISTS public.stripe_events (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.stripe_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.stripe_events FROM anon, authenticated;
