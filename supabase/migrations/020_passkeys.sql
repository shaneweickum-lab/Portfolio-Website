-- Passkeys (WebAuthn) for Sanctuary clients and Observatory admins. Server-only: RLS on, no policies.
CREATE TABLE IF NOT EXISTS public.passkeys (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_kind    TEXT NOT NULL CHECK (owner_kind IN ('client', 'admin')),
  owner_id      UUID NOT NULL,
  credential_id TEXT NOT NULL UNIQUE,
  public_key    TEXT NOT NULL,
  counter       BIGINT NOT NULL DEFAULT 0,
  transports    TEXT[] NOT NULL DEFAULT '{}',
  backed_up     BOOLEAN NOT NULL DEFAULT false,
  name          TEXT NOT NULL DEFAULT 'Passkey' CHECK (char_length(name) BETWEEN 1 AND 60),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS passkeys_owner_idx ON public.passkeys (owner_kind, owner_id);
ALTER TABLE public.passkeys ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.passkeys FROM anon, authenticated;
