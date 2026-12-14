-- A reading can start from a random practice seeker (src/data/seeker-scenarios.ts). Only the id is stored; the text
-- (name, question and the look, clothing and demeanor shown to the reader) comes from the list.
ALTER TABLE public.studio_sessions ADD COLUMN IF NOT EXISTS scenario_id SMALLINT;
ALTER TABLE public.studio_pairs ADD COLUMN IF NOT EXISTS scenario_id SMALLINT;
