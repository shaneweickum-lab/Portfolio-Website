-- The teacher's board: posts the owner publishes to one school's classroom (announcements, a pinned resource shelf,
-- and class notes). Visible only to students with an open course in that school.
CREATE TABLE IF NOT EXISTS public.classroom_posts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school      TEXT NOT NULL CHECK (school IN ('magick', 'technology')),
  kind        TEXT NOT NULL CHECK (kind IN ('announcement', 'resource', 'note')),
  title       TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  body        TEXT NOT NULL DEFAULT '' CHECK (char_length(body) <= 4000),
  url         TEXT CHECK (url IS NULL OR url ~ '^https?://'),
  pinned      BOOLEAN NOT NULL DEFAULT false,
  published   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS classroom_posts_school_idx ON public.classroom_posts (school, pinned DESC, created_at DESC);
ALTER TABLE public.classroom_posts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.classroom_posts FROM anon, authenticated;
