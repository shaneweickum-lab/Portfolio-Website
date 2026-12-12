-- Scheduling: editable availability instead of fixed 9:00–18:00 every day.
--  * availability_rules     weekly hours (several ranges per weekday allowed)
--  * availability_overrides date-specific hours or a closed day (replaces the weekly hours that date)
--  * busy_blocks            one-off blocked time (an errand, a personal appointment)
--  * booking_settings       slot interval, buffer, notice, horizon, hold and client self-service policy
-- Appointments gain a no-show status and a cancel/reschedule history.
-- Private tables: RLS on, no policies, service-role key only.

CREATE TABLE IF NOT EXISTS public.availability_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  weekday SMALLINT NOT NULL CHECK (weekday BETWEEN 0 AND 6), -- 0 = Sunday
  start_minute SMALLINT NOT NULL CHECK (start_minute BETWEEN 0 AND 1439),
  end_minute SMALLINT NOT NULL CHECK (end_minute BETWEEN 1 AND 1440),
  CHECK (end_minute > start_minute)
);
CREATE INDEX IF NOT EXISTS availability_rules_weekday_idx ON public.availability_rules (weekday);

-- Rows with NULL minutes close the whole day; rows with minutes are that day's only hours.
CREATE TABLE IF NOT EXISTS public.availability_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  start_minute SMALLINT CHECK (start_minute BETWEEN 0 AND 1439),
  end_minute SMALLINT CHECK (end_minute BETWEEN 1 AND 1440),
  note TEXT CHECK (char_length(note) <= 200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((start_minute IS NULL AND end_minute IS NULL) OR (start_minute IS NOT NULL AND end_minute IS NOT NULL AND end_minute > start_minute))
);
CREATE INDEX IF NOT EXISTS availability_overrides_date_idx ON public.availability_overrides (date);

CREATE TABLE IF NOT EXISTS public.busy_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  note TEXT CHECK (char_length(note) <= 200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ends_at > starts_at)
);
CREATE INDEX IF NOT EXISTS busy_blocks_range_idx ON public.busy_blocks (starts_at, ends_at);

CREATE TABLE IF NOT EXISTS public.booking_settings (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  slot_interval_minutes SMALLINT NOT NULL DEFAULT 60 CHECK (slot_interval_minutes IN (15, 20, 30, 45, 60, 90, 120)),
  buffer_minutes SMALLINT NOT NULL DEFAULT 0 CHECK (buffer_minutes BETWEEN 0 AND 120),
  min_notice_minutes INT NOT NULL DEFAULT 60 CHECK (min_notice_minutes BETWEEN 0 AND 20160),
  max_days_ahead SMALLINT NOT NULL DEFAULT 120 CHECK (max_days_ahead BETWEEN 1 AND 365),
  max_per_day SMALLINT CHECK (max_per_day BETWEEN 1 AND 50),
  hold_hours SMALLINT NOT NULL DEFAULT 48 CHECK (hold_hours BETWEEN 1 AND 168),
  allow_client_cancel BOOLEAN NOT NULL DEFAULT TRUE,
  allow_client_reschedule BOOLEAN NOT NULL DEFAULT TRUE,
  change_notice_hours SMALLINT NOT NULL DEFAULT 24 CHECK (change_notice_hours BETWEEN 0 AND 336),
  max_reschedules SMALLINT NOT NULL DEFAULT 2 CHECK (max_reschedules BETWEEN 0 AND 10),
  booking_paused BOOLEAN NOT NULL DEFAULT FALSE,
  paused_message TEXT CHECK (char_length(paused_message) <= 300),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO public.booking_settings (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;

-- Keep today's behaviour as the starting point: every day, 9:00 to 18:00.
INSERT INTO public.availability_rules (weekday, start_minute, end_minute)
SELECT d, 540, 1080 FROM generate_series(0, 6) AS d
WHERE NOT EXISTS (SELECT 1 FROM public.availability_rules);

-- Appointments: no-show, history, private admin notes, where the booking came from.
ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_status_check;
ALTER TABLE public.appointments ADD CONSTRAINT appointments_status_check
  CHECK (status IN ('pending_payment', 'confirmed', 'completed', 'cancelled', 'no_show'));
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS admin_notes TEXT CHECK (char_length(admin_notes) <= 5000);
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS cancelled_by TEXT CHECK (cancelled_by IN ('client', 'admin', 'system'));
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS cancel_reason TEXT CHECK (char_length(cancel_reason) <= 500);
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS reschedule_count SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS rescheduled_from TIMESTAMPTZ;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'online' CHECK (source IN ('online', 'admin'));

ALTER TABLE public.availability_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.busy_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.availability_rules FROM anon, authenticated;
REVOKE ALL ON public.availability_overrides FROM anon, authenticated;
REVOKE ALL ON public.busy_blocks FROM anon, authenticated;
REVOKE ALL ON public.booking_settings FROM anon, authenticated;
