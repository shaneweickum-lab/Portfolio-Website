-- Hardening for databases that already ran the earlier 001/002 (which created
-- permissive policies). Safe to run on a fresh database too.

-- 1. Drop every policy on private tables. RLS stays enabled => deny by default.
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT policyname, tablename FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('clients','appointments','auth_users','journal_settings',
                        'journal_entries','enrollments','student_progress',
                        'assessments','certificates')
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END $$;

-- 2. Remove public write policies on content tables if they exist.
DROP POLICY IF EXISTS tarot_write_admin ON tarot_cards;
DROP POLICY IF EXISTS runes_write_admin ON runes;
DROP POLICY IF EXISTS iching_write_admin ON iching_hexagrams;
DROP POLICY IF EXISTS grimoire_write_admin ON grimoire_entries;

-- 3. Make sure RLS is on everywhere.
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE auth_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;

-- 4. Defense in depth: public roles get no table privileges on private data.
REVOKE ALL ON clients, appointments, auth_users, journal_settings, journal_entries
  FROM anon, authenticated;

-- 5. Email-ownership flag so a stranger cannot claim someone else's bookings.
ALTER TABLE auth_users ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT false;
