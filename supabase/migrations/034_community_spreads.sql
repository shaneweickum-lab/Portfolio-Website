-- Spreads that members submit for the owner to review. A submission is a frozen copy of the layout, so editing
-- the member's own spread afterwards never changes what the owner reviewed. Approved ones ('published') are
-- offered to every member in the Divination Studio as "community:<id>". Readings keep their own spread_def copy.
CREATE TABLE IF NOT EXISTS public.spread_submissions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id    UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name         TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  blurb        TEXT NOT NULL DEFAULT '' CHECK (char_length(blurb) <= 300),
  positions    JSONB NOT NULL,
  note         TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'rejected')),
  review_note  TEXT NOT NULL DEFAULT '' CHECK (char_length(review_note) <= 500),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS spread_submissions_status_idx ON public.spread_submissions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS spread_submissions_client_idx ON public.spread_submissions (client_id, created_at DESC);
ALTER TABLE public.spread_submissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.spread_submissions FROM anon, authenticated;
