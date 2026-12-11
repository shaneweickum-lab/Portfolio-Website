-- The Workshop (technical wing): categories for shared tables + new public content tables.

-- Services and courses belong to a wing.
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'spiritual';
ALTER TABLE public.services DROP CONSTRAINT IF EXISTS services_category_check;
ALTER TABLE public.services ADD CONSTRAINT services_category_check CHECK (category IN ('spiritual', 'tech'));

ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS wing TEXT NOT NULL DEFAULT 'spiritual';
ALTER TABLE public.courses DROP CONSTRAINT IF EXISTS courses_wing_check;
ALTER TABLE public.courses ADD CONSTRAINT courses_wing_check CHECK (wing IN ('spiritual', 'tech'));

-- Plain-English glossary of AI terms.
CREATE TABLE IF NOT EXISTS public.glossary_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,                       -- e.g. 'fundamentals', 'models', 'building', 'training', 'safety', 'tools'
  short_definition TEXT NOT NULL,               -- one or two plain sentences
  explanation TEXT NOT NULL,                    -- longer markdown-subset explanation
  example TEXT,
  aliases TEXT[] NOT NULL DEFAULT '{}',         -- other names / abbreviations (e.g. 'LLM')
  related TEXT[] NOT NULL DEFAULT '{}',         -- slugs of related terms
  featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_glossary_category ON public.glossary_terms(category);

-- Articles ("field notes").
CREATE TABLE IF NOT EXISTS public.articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT,
  content TEXT NOT NULL,
  category TEXT,                                -- 'explainer', 'how-to', 'opinion', 'build-log'
  tags TEXT[] NOT NULL DEFAULT '{}',
  featured BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_articles_published ON public.articles(published_at DESC);

-- Projects.
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  summary TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active',        -- 'active', 'shipped', 'experimental', 'archived'
  tech TEXT[] NOT NULL DEFAULT '{}',
  url TEXT,
  repo_url TEXT,
  featured BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.glossary_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Public read of published content only; all writes go through the server (service key).
DROP POLICY IF EXISTS glossary_read_all ON public.glossary_terms;
CREATE POLICY glossary_read_all ON public.glossary_terms FOR SELECT USING (true);
DROP POLICY IF EXISTS articles_read_published ON public.articles;
CREATE POLICY articles_read_published ON public.articles FOR SELECT USING (published_at IS NOT NULL AND published_at <= NOW());
DROP POLICY IF EXISTS projects_read_published ON public.projects;
CREATE POLICY projects_read_published ON public.projects FOR SELECT USING (published = true);

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.glossary_terms, public.articles, public.projects FROM anon, authenticated;
