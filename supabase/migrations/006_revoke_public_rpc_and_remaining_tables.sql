-- Public roles must not call the auto-RLS helper or touch School private data.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON enrollments, student_progress, assessments, certificates FROM anon, authenticated;
