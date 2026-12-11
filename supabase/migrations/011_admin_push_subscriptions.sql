-- Web Push subscriptions for the admin phone app. Private: RLS on, no policies, no anon/authenticated grants.
CREATE TABLE IF NOT EXISTS public.admin_push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.admin_users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  -- which notifications this device wants
  prefs JSONB NOT NULL DEFAULT '{"bookings": true, "agenda": true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_sent_at TIMESTAMPTZ,
  CONSTRAINT admin_push_endpoint_https CHECK (endpoint LIKE 'https://%' AND length(endpoint) <= 2048)
);

CREATE INDEX IF NOT EXISTS admin_push_subscriptions_admin_idx ON public.admin_push_subscriptions (admin_id);

ALTER TABLE public.admin_push_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_push_subscriptions FROM anon, authenticated;
