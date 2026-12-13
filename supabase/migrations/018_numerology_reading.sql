-- Numerology: a new (coming soon) reading, and a place on each booking for the client's numbers.

INSERT INTO public.services (name, description, duration_minutes, price_usd, category, active, coming_soon)
SELECT 'Numerology Reading',
       'Your numerology chart read together: Life Path, name numbers, cycles and the year you are in, explored as a mirror for reflection.',
       60, 85.00, 'spiritual', TRUE, TRUE
WHERE NOT EXISTS (SELECT 1 FROM public.services WHERE lower(name) = 'numerology reading');

-- The birth name and date a client chose to share for their session, plus the numbers worked out from them
-- on the server at booking time. NULL when they didn't share any. Private like the rest of the row.
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS numerology JSONB;
ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_numerology_object;
ALTER TABLE public.appointments ADD CONSTRAINT appointments_numerology_object
  CHECK (numerology IS NULL OR (jsonb_typeof(numerology) = 'object' AND pg_column_size(numerology) < 8192));
