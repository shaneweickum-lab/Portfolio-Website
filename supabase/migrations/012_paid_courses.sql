-- Paid courses: an enrolment can be requested before it is paid, and only becomes usable once the
-- admin confirms the Cash App payment (same manual flow as appointments).
ALTER TABLE public.enrollments
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS amount_usd NUMERIC(8,2),
  ADD COLUMN IF NOT EXISTS requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;

ALTER TABLE public.enrollments
  ADD CONSTRAINT enrollments_status_check CHECK (status IN ('pending_payment', 'active'));

-- A planned video edition of a course (shown as "coming soon" with its price).
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS video_edition_price_usd NUMERIC(8,2);

CREATE INDEX IF NOT EXISTS enrollments_pending_idx ON public.enrollments (requested_at) WHERE status = 'pending_payment';
