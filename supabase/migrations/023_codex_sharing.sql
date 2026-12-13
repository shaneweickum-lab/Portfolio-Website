-- A client can choose to share a saved profile with the practitioner. NULL = private. Unsharing clears it.
ALTER TABLE public.codex_profiles ADD COLUMN IF NOT EXISTS shared_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS codex_profiles_shared_idx ON public.codex_profiles (shared_at) WHERE shared_at IS NOT NULL;
