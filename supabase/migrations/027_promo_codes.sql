-- Promo codes: free access or a discount on a course, with a use limit and optional expiry. Created in the admin.
CREATE TABLE IF NOT EXISTS public.promo_codes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT NOT NULL UNIQUE CHECK (code = upper(code) AND code ~ '^[A-Z0-9_-]{3,32}$'),
  description TEXT,
  kind        TEXT NOT NULL CHECK (kind IN ('free', 'percent', 'amount')),
  value       NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (value >= 0),   -- percent (1-100) or dollars off; ignored for 'free'
  course_id   UUID REFERENCES public.courses(id) ON DELETE CASCADE,  -- NULL = any course
  max_uses    INTEGER CHECK (max_uses IS NULL OR max_uses > 0),      -- NULL = unlimited
  uses        INTEGER NOT NULL DEFAULT 0 CHECK (uses >= 0),
  expires_at  TIMESTAMPTZ,
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.promo_redemptions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code_id       UUID NOT NULL REFERENCES public.promo_codes(id) ON DELETE CASCADE,
  client_id     UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES public.enrollments(id) ON DELETE SET NULL,
  amount_before NUMERIC(10,2) NOT NULL,
  amount_after  NUMERIC(10,2) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (code_id, client_id)
);
CREATE INDEX IF NOT EXISTS promo_redemptions_client_idx ON public.promo_redemptions (client_id);

-- Atomically takes one use. False if the code is inactive, expired or used up (so two people cannot both take the last use).
CREATE OR REPLACE FUNCTION public.promo_take_use(p_id UUID) RETURNS BOOLEAN
LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$
  WITH u AS (
    UPDATE public.promo_codes SET uses = uses + 1
    WHERE id = p_id AND active AND (max_uses IS NULL OR uses < max_uses) AND (expires_at IS NULL OR expires_at > now())
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM u);
$$;
CREATE OR REPLACE FUNCTION public.promo_give_back_use(p_id UUID) RETURNS VOID
LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$
  UPDATE public.promo_codes SET uses = GREATEST(uses - 1, 0) WHERE id = p_id;
$$;

ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_redemptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.promo_codes, public.promo_redemptions FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.promo_take_use(UUID), public.promo_give_back_use(UUID) FROM PUBLIC, anon, authenticated;
