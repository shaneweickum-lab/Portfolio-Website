-- Prompts that students submit for the owner to review. A submission is a frozen copy, so editing the student's own
-- prompt afterwards never changes what the owner reviewed. Approved ones ('published') are shown to every student
-- in the Prompt Lab, who can copy them or save them into their own lab.
CREATE TABLE IF NOT EXISTS public.prompt_submissions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id    UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title        TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  pattern      TEXT,
  role         TEXT,
  task         TEXT NOT NULL CHECK (char_length(task) BETWEEN 1 AND 4000),
  context      TEXT,
  format       TEXT,
  constraints  TEXT,
  note         TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'rejected')),
  review_note  TEXT NOT NULL DEFAULT '' CHECK (char_length(review_note) <= 500),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS prompt_submissions_status_idx ON public.prompt_submissions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS prompt_submissions_client_idx ON public.prompt_submissions (client_id, created_at DESC);
ALTER TABLE public.prompt_submissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.prompt_submissions FROM anon, authenticated;
