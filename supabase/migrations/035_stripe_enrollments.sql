-- Card payments for paid courses, alongside Cash App. A NULL payment_method still means "Cash App / manual".
-- Stripe fills these in only when a card payment completes (see src/lib/stripe-payments.ts).
ALTER TABLE public.enrollments
  ADD COLUMN IF NOT EXISTS payment_method TEXT CHECK (payment_method IN ('cash_app', 'stripe')),
  ADD COLUMN IF NOT EXISTS stripe_checkout_session_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_payment_intent_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS enrollments_stripe_session_idx
  ON public.enrollments (stripe_checkout_session_id) WHERE stripe_checkout_session_id IS NOT NULL;
