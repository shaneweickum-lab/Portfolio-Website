-- Lesson content is for enrolled clients only. All course access goes through
-- server routes using the service-role key, so the public read policy on lessons
-- is removed (the anon key can no longer read lesson rows, content included).
-- Published COURSES stay publicly readable.
DROP POLICY IF EXISTS "lessons_read_published" ON public.lessons;
REVOKE ALL ON public.lessons FROM anon, authenticated;
REVOKE ALL ON public.assessments FROM anon, authenticated;

-- Integrity guarantees the progress logic relies on.
ALTER TABLE public.lessons
  ADD CONSTRAINT lessons_course_slug_key UNIQUE (course_id, slug);
ALTER TABLE public.student_progress
  ADD CONSTRAINT student_progress_enrollment_lesson_key UNIQUE (enrollment_id, lesson_id);
-- At most one certificate per enrollment (completion can be reported twice).
ALTER TABLE public.certificates
  ADD CONSTRAINT certificates_enrollment_key UNIQUE (enrollment_id);
