-- A small built-in error log (no third-party service): server errors and errors the browser reports. No personal data is stored:
-- the path has no query string, and no cookies, headers or user ids are kept. Rows older than 30 days are trimmed.
CREATE TABLE IF NOT EXISTS public.error_log (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source     TEXT NOT NULL CHECK (source IN ('server', 'browser')),
  message    TEXT NOT NULL CHECK (char_length(message) <= 500),
  digest     TEXT CHECK (char_length(digest) <= 80),
  path       TEXT CHECK (char_length(path) <= 200),
  detail     TEXT CHECK (char_length(detail) <= 300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS error_log_created_idx ON public.error_log (created_at DESC);
ALTER TABLE public.error_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.error_log FROM anon, authenticated;

-- Indexes for foreign keys the advisor flagged, so deletes and joins stay fast as the community tables grow.
CREATE INDEX IF NOT EXISTS accounting_entries_created_by_idx ON public.accounting_entries (created_by);
CREATE INDEX IF NOT EXISTS accounting_entries_recurring_idx ON public.accounting_entries (recurring_id);
CREATE INDEX IF NOT EXISTS certificates_course_idx ON public.certificates (course_id);
CREATE INDEX IF NOT EXISTS chat_reports_reporter_idx ON public.chat_reports (reporter_id);
CREATE INDEX IF NOT EXISTS community_grants_code_idx ON public.community_grants (code_id);
CREATE INDEX IF NOT EXISTS friendships_requester_idx ON public.friendships (requester_id);
CREATE INDEX IF NOT EXISTS journal_entries_appointment_idx ON public.journal_entries (appointment_id);
CREATE INDEX IF NOT EXISTS member_blocks_blocked_idx ON public.member_blocks (blocked_id);
CREATE INDEX IF NOT EXISTS promo_codes_course_idx ON public.promo_codes (course_id);
CREATE INDEX IF NOT EXISTS promo_codes_service_idx ON public.promo_codes (service_id);
CREATE INDEX IF NOT EXISTS promo_redemptions_enrollment_idx ON public.promo_redemptions (enrollment_id);
CREATE INDEX IF NOT EXISTS student_progress_lesson_idx ON public.student_progress (lesson_id);
CREATE INDEX IF NOT EXISTS testimonials_client_idx ON public.testimonials (client_id);
