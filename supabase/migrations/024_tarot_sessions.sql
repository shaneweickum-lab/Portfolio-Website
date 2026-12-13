-- Four tarot sessions, by length. The existing 45-minute, $75 "Tarot Reading" becomes the 45-minute tier
-- (renamed in place so existing appointments keep pointing at it); the other three are new and bookable.

UPDATE public.services
SET name = 'Tarot: Five-Card Spread & Guidance',
    description = 'A five-card spread read at length, with spiritual guidance for the question in front of you.',
    duration_minutes = 45, price_usd = 75.00
WHERE lower(name) = 'tarot reading';

INSERT INTO public.services (name, description, duration_minutes, price_usd, category, active, coming_soon)
SELECT v.name, v.description, v.mins, v.price, 'spiritual', TRUE, FALSE
FROM (VALUES
  ('Tarot: Three-Card Spread', 'A focused three-card spread, read as a mirror for one clear question.', 20, 40.00),
  ('Tarot: Three-Card Spread & Rune', 'A three-card spread with a single rune drawn alongside it, for a second angle on the same question.', 30, 50.00),
  ('Tarot: Celtic Cross, Guidance & Energy Cleansing', 'The full ten-card Celtic Cross, with spiritual guidance and an energy cleansing to close the session.', 60, 125.00)
) AS v(name, description, mins, price)
WHERE NOT EXISTS (SELECT 1 FROM public.services s WHERE lower(s.name) = lower(v.name));
