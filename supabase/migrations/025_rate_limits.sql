-- Shared rate limiting. The old limiter lived in each serverless instance's memory, so a determined caller could
-- simply be routed to a fresh instance. Counters now live here, one row per (limiter name, hashed caller) window.
-- Callers are stored as a keyed hash, never as a raw IP address. Server-only, like every other table.

CREATE TABLE IF NOT EXISTS public.rate_limits (
  key        TEXT PRIMARY KEY,
  count      INTEGER NOT NULL,
  reset_at   TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at ON public.rate_limits (reset_at);
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rate_limits FROM anon, authenticated;

-- Atomically counts one hit and says whether it is allowed. Opens a new window when the old one has expired.
CREATE OR REPLACE FUNCTION public.rate_limit_hit(p_key TEXT, p_limit INTEGER, p_window_ms INTEGER)
RETURNS TABLE (allowed BOOLEAN, retry_after_s INTEGER)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
  v_reset TIMESTAMPTZ;
BEGIN
  INSERT INTO public.rate_limits AS r (key, count, reset_at)
  VALUES (p_key, 1, now() + make_interval(secs => p_window_ms / 1000.0))
  ON CONFLICT (key) DO UPDATE
    SET count    = CASE WHEN r.reset_at <= now() THEN 1 ELSE r.count + 1 END,
        reset_at = CASE WHEN r.reset_at <= now() THEN now() + make_interval(secs => p_window_ms / 1000.0) ELSE r.reset_at END
  RETURNING r.count, r.reset_at INTO v_count, v_reset;

  allowed := v_count <= p_limit;
  retry_after_s := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_reset - now())))::INTEGER);
  RETURN NEXT;
END;
$$;
REVOKE ALL ON FUNCTION public.rate_limit_hit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rate_limit_hit(TEXT, INTEGER, INTEGER) TO service_role;
