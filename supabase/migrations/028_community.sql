-- Friends, chat and shared Divination Studio readings. Everything is opt-in (a member profile) and private by default.
CREATE TABLE IF NOT EXISTS public.member_profiles (
  client_id    UUID PRIMARY KEY REFERENCES public.clients(id) ON DELETE CASCADE,
  handle       TEXT NOT NULL CHECK (handle ~ '^[a-z0-9_]{3,20}$'),
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 40),
  bio          TEXT NOT NULL DEFAULT '' CHECK (char_length(bio) <= 300),
  suspended    BOOLEAN NOT NULL DEFAULT FALSE,
  agreed_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS member_profiles_handle_idx ON public.member_profiles (handle);

CREATE TABLE IF NOT EXISTS public.friendships (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  addressee_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (requester_id <> addressee_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS friendships_pair_idx ON public.friendships (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id));
CREATE INDEX IF NOT EXISTS friendships_addressee_idx ON public.friendships (addressee_id);

CREATE TABLE IF NOT EXISTS public.member_blocks (
  blocker_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id)
);

-- A reading done together. 'for_friend': the owner reads for the partner, who is the seeker.
-- 'same_scenario': both read the same scenario separately and compare afterwards.
CREATE TABLE IF NOT EXISTS public.studio_pairs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mode        TEXT NOT NULL CHECK (mode IN ('for_friend', 'same_scenario')),
  owner_id    UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  partner_id  UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  status      TEXT NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'active', 'declined')),
  seeker_name TEXT NOT NULL CHECK (char_length(seeker_name) BETWEEN 1 AND 80),
  question    TEXT NOT NULL CHECK (char_length(question) BETWEEN 1 AND 500),
  spread      TEXT NOT NULL,
  reversals   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (owner_id <> partner_id)
);
CREATE INDEX IF NOT EXISTS studio_pairs_owner_idx ON public.studio_pairs (owner_id);
CREATE INDEX IF NOT EXISTS studio_pairs_partner_idx ON public.studio_pairs (partner_id);

ALTER TABLE public.studio_sessions ADD COLUMN IF NOT EXISTS pair_id UUID REFERENCES public.studio_pairs(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS studio_sessions_pair_client_idx ON public.studio_sessions (pair_id, client_id) WHERE pair_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  friendship_id UUID REFERENCES public.friendships(id) ON DELETE CASCADE,
  pair_id       UUID REFERENCES public.studio_pairs(id) ON DELETE CASCADE,
  sender_id     UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  body          TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  hidden        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((friendship_id IS NOT NULL) <> (pair_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS chat_messages_friendship_idx ON public.chat_messages (friendship_id, created_at);
CREATE INDEX IF NOT EXISTS chat_messages_pair_idx ON public.chat_messages (pair_id, created_at);
CREATE INDEX IF NOT EXISTS chat_messages_sender_idx ON public.chat_messages (sender_id);

CREATE TABLE IF NOT EXISTS public.chat_reads (
  client_id    UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  thread       TEXT NOT NULL,            -- 'f:<friendship id>' or 'p:<pair id>'
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (client_id, thread)
);

CREATE TABLE IF NOT EXISTS public.chat_reports (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id  UUID NOT NULL REFERENCES public.chat_messages(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  reason      TEXT NOT NULL DEFAULT '' CHECK (char_length(reason) <= 300),
  resolved_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (message_id, reporter_id)
);

ALTER TABLE public.member_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.studio_pairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.member_profiles, public.friendships, public.member_blocks, public.studio_pairs, public.chat_messages, public.chat_reads, public.chat_reports FROM anon, authenticated;
