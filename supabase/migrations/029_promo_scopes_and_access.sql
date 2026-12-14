-- Promo codes can now apply to a course (as before), to a session booking, or grant Friends access.
ALTER TABLE public.promo_codes
  ADD COLUMN IF NOT EXISTS applies_to TEXT NOT NULL DEFAULT 'course' CHECK (applies_to IN ('course', 'appointment', 'access')),
  ADD COLUMN IF NOT EXISTS service_id UUID REFERENCES public.services(id) ON DELETE CASCADE;   -- NULL = any service

ALTER TABLE public.promo_redemptions
  ADD COLUMN IF NOT EXISTS appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS promo_redemptions_appt_idx ON public.promo_redemptions (appointment_id) WHERE appointment_id IS NOT NULL;

-- Friends access. A member has it when a row is here, or they have a paid course, or a confirmed session.
CREATE TABLE IF NOT EXISTS public.community_grants (
  client_id  UUID PRIMARY KEY REFERENCES public.clients(id) ON DELETE CASCADE,
  source     TEXT NOT NULL CHECK (source IN ('promo', 'admin')),
  code_id    UUID REFERENCES public.promo_codes(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.community_grants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_grants FROM anon, authenticated;
