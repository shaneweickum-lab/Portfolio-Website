-- One practitioner: no two live appointments may overlap, regardless of service.
-- (The earlier unique index only stopped identical start times for one service.)
CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;

-- Immutable wrapper (minute-only intervals have no DST ambiguity).
CREATE OR REPLACE FUNCTION public.appointment_span(start_at timestamptz, minutes integer)
RETURNS tstzrange
LANGUAGE sql IMMUTABLE
SET search_path = ''
AS $$ SELECT tstzrange(start_at, start_at + make_interval(mins => minutes)) $$;

ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_no_overlap
  EXCLUDE USING gist (public.appointment_span(scheduled_at, duration_minutes) WITH &&)
  WHERE (status <> 'cancelled');
