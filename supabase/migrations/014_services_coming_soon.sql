-- "Coming soon" services: listed publicly but not bookable yet. (active = false still means hidden.)
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS coming_soon BOOLEAN NOT NULL DEFAULT FALSE;

-- Launch state: only Tarot readings are bookable; every other spiritual service is coming soon.
UPDATE public.services SET coming_soon = TRUE WHERE category = 'spiritual' AND name <> 'Tarot Reading';
