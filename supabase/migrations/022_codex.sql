-- The Personal Codex: numerology profiles a signed-in client chooses to save, and the editable notes the author
-- classifies and verifies in the Observatory. Both are reached only through the service role (RLS on).

CREATE TABLE IF NOT EXISTS public.codex_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  label TEXT NOT NULL CHECK (char_length(label) BETWEEN 1 AND 60),
  birth_name TEXT NOT NULL CHECK (char_length(birth_name) BETWEEN 1 AND 120),
  birth_date DATE NOT NULL,
  hebrew_name TEXT CHECK (char_length(hebrew_name) <= 60),
  is_self BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS codex_profiles_client_idx ON public.codex_profiles (client_id);
CREATE UNIQUE INDEX IF NOT EXISTS codex_profiles_one_self_idx ON public.codex_profiles (client_id) WHERE is_self;
ALTER TABLE public.codex_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.codex_profiles FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS public.codex_notes (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{1,60}$'),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  body TEXT NOT NULL CHECK (char_length(body) <= 5000),
  classification TEXT NOT NULL CHECK (classification IN (
    'mathematical-fact', 'historically-documented', 'traditional-belief', 'scholarly-interpretation',
    'modern-esoteric', 'original-framework', 'author-perspective')),
  sources TEXT[] NOT NULL DEFAULT '{}',
  verified BOOLEAN NOT NULL DEFAULT false,
  published BOOLEAN NOT NULL DEFAULT true,
  sort INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.codex_notes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.codex_notes FROM anon, authenticated;
