-- Custom tarot spreads that members design in the spread editor. A reading (and a shared reading) keeps its own
-- copy of the layout it was made with, so editing or deleting a spread never changes a past reading.
CREATE TABLE IF NOT EXISTS public.custom_spreads (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id  UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name       TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  blurb      TEXT NOT NULL DEFAULT '' CHECK (char_length(blurb) <= 300),
  positions  JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS custom_spreads_client_idx ON public.custom_spreads (client_id, updated_at DESC);
ALTER TABLE public.custom_spreads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.custom_spreads FROM anon, authenticated;

ALTER TABLE public.studio_sessions ADD COLUMN IF NOT EXISTS spread_def JSONB;
ALTER TABLE public.studio_pairs ADD COLUMN IF NOT EXISTS spread_def JSONB;
