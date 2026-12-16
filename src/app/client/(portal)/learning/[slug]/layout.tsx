import { findPublishedCourse, isSlug } from "@/lib/learning";

/** A technology course (overview, lessons, certificate) wears the Technology school's colours. */
export default async function CourseLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = isSlug(slug) ? await findPublishedCourse(slug) : null;
  return <div data-wing={course?.wing === "tech" ? "workshop" : undefined}>{children}</div>;
}
