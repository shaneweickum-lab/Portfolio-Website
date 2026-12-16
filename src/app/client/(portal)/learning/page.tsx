"use client";

import { Classroom } from "@/components/client/classroom";
import { Classrooms } from "@/components/client/classrooms";

// Read per module (not imported) so the build can drop hidden-Workshop code from the browser bundle.
const WORKSHOP = process.env.WORKSHOP_FLAG === "true";

/** With one school open this is the single classroom; with more it is the list of classrooms. */
export default function LearningPage() {
  return WORKSHOP ? <Classrooms /> : <Classroom school="all" />;
}
