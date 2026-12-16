import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Boxes } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/home/library-ui";
import { Reveal } from "@/components/magic/reveal";
import { WorkshopHeader } from "@/components/workshop/articles/workshop-header";
import { getPublishedProjects } from "@/components/workshop/projects/data";
import { StatusBadge, TechChips } from "@/components/workshop/projects/project-ui";

export const metadata: Metadata = {
  title: "Projects",
  description: "Things built in the School of Technology: browser tools, a chatbot studio, Claude skills and a family-learning app.",
};

// Re-check the database every few minutes so edits appear without a redeploy.
export const revalidate = 300;

export default async function ProjectsPage() {
  const projects = await getPublishedProjects();

  return (
    <div>
      <WorkshopHeader
        icon={<Boxes size={44} />}
        eyebrow="DreamWell Technology · Projects"
        title="Projects"
        blurb="Things I've built while learning, teaching and tinkering, with notes on how they work and, where it matters, what hasn't been verified."
        count={projects?.length ?? null}
        countLabel="projects"
      />

      <section className="px-6 pb-20">
        <div className="mx-auto max-w-5xl">
          {projects === null && <ErrorState what="projects" />}
          {projects && projects.length === 0 && (
            <EmptyState title="Projects are on the bench" icon={<Boxes size={32} className="mx-auto mb-4 text-signal" />}>
              Nothing has been published yet. Check back soon.
            </EmptyState>
          )}
          {projects && projects.length > 0 && (
            <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {projects.map((p, i) => (
                <li key={p.id} className={p.featured ? "md:col-span-2" : undefined}>
                  <Reveal delay={(i % 4) * 0.06}>
                    <Link href={`/workshop/projects/${p.slug}`} className="block h-full focus:outline-none">
                      <article className="arcane-card h-full p-6 md:p-8">
                        <div className="mb-3 flex flex-wrap items-center gap-3">
                          <StatusBadge status={p.status} />
                          {p.featured && <span className="eyebrow">Featured</span>}
                        </div>
                        <h2 className="mb-3 break-words text-2xl font-semibold text-foreground">{p.title}</h2>
                        <p className="mb-5 text-muted">{p.summary}</p>
                        <div className="flex flex-wrap items-end justify-between gap-3">
                          <TechChips tech={p.tech} max={p.featured ? 6 : 4} />
                          <span className="inline-flex items-center gap-1.5 text-sm text-signal">
                            Details <ArrowRight size={14} />
                          </span>
                        </div>
                      </article>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
