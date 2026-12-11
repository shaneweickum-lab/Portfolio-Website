"use client";

import { useState } from "react";
import { PageHeader } from "@/components/admin/ui";
import { EnrolmentsPanel } from "@/components/admin/enrolments-panel";
import { CourseEditor } from "@/components/admin/course-editor";

const TABS = [
  { id: "enrolments", label: "Enrolments" },
  { id: "editor", label: "Course editor" },
] as const;

export function CoursesView() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("enrolments");

  return (
    <>
      <PageHeader eyebrow="DreamWell School" title="Courses" />
      <div role="tablist" aria-label="Courses sections" className="mb-8 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`courses-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`courses-panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${
              tab === t.id ? "border-signal bg-signal/15 text-bright" : "border-border text-muted hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`courses-panel-${tab}`} aria-labelledby={`courses-tab-${tab}`}>
        {tab === "enrolments" ? <EnrolmentsPanel /> : <CourseEditor />}
      </div>
    </>
  );
}
