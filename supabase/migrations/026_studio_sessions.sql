-- Divination Studio: a practice reading a student gives to a (real or imagined) seeker.
-- The cards are drawn on the server and stored, so a reading cannot be re-rolled by refreshing the page.
-- The student's quiz answers and their journal for the seeker live on the same row. Private to the client.

CREATE TABLE IF NOT EXISTS public.studio_sessions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id    UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  seeker_name  TEXT NOT NULL CHECK (char_length(seeker_name) BETWEEN 1 AND 80),
  question     TEXT NOT NULL CHECK (char_length(question) BETWEEN 1 AND 500),
  spread       TEXT NOT NULL,
  reversals    BOOLEAN NOT NULL DEFAULT FALSE,
  cards        JSONB NOT NULL,            -- [{ "key": "major-16", "reversed": false }, ...] in spread-position order
  quiz         JSONB,                     -- { "answers": [2,0,...], "score": 7, "total": 10 }
  journal      JSONB,                     -- { "notes": ["...", ...], "summary": "..." }
  completed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS studio_sessions_client_idx ON public.studio_sessions (client_id, created_at DESC);
ALTER TABLE public.studio_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.studio_sessions FROM anon, authenticated;
