-- DreamWell School of Artificial Intelligence: the Sanctuary's AI tools.
-- Prompt Lab (twin of the divination studio) and Build log (twin of the journal). Private to each student.

CREATE TABLE IF NOT EXISTS public.lab_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  pattern TEXT,
  role TEXT,
  task TEXT NOT NULL,
  context TEXT,
  format TEXT,
  constraints TEXT,
  notes TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lab_prompts_client ON public.lab_prompts (client_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.build_log_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title VARCHAR(255),
  content TEXT NOT NULL,
  status TEXT CHECK (status IN ('exploring', 'building', 'shipped', 'stuck', 'learned')),
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_build_log_client ON public.build_log_entries (client_id, created_at DESC);

-- RLS on, no policies: only server routes (service-role key) can touch these.
ALTER TABLE public.lab_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.build_log_entries ENABLE ROW LEVEL SECURITY;
