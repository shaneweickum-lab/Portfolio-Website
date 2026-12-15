-- Web Push subscriptions for the client (Sanctuary) app. Private: RLS on, no policies, no anon/authenticated grants.
-- One row per browser/device. If someone else signs in on the same device, the row moves to them.
CREATE TABLE IF NOT EXISTS public.client_push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  -- which notifications this device wants: sessions (bookings, reminders, readings, course access), friends
  prefs JSONB NOT NULL DEFAULT '{"sessions": true, "friends": true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_sent_at TIMESTAMPTZ,
  CONSTRAINT client_push_endpoint_https CHECK (endpoint LIKE 'https://%' AND length(endpoint) <= 2048)
);

CREATE INDEX IF NOT EXISTS client_push_subscriptions_client_idx ON public.client_push_subscriptions (client_id);

ALTER TABLE public.client_push_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.client_push_subscriptions FROM anon, authenticated;

-- Session reminders are sent once per booking time (cleared again when a session is moved).
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS appointments_reminder_due_idx ON public.appointments (scheduled_at)
  WHERE status = 'confirmed' AND reminder_sent_at IS NULL;
