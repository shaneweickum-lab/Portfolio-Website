import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ExternalLink, GraduationCap } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { Prose } from "@/components/prose";
import { getProjectBySlug, getPublishedProjects, safeUrl } from "@/components/workshop/projects/data";
import { StatusBadge, TechChips } from "@/components/workshop/projects/project-ui";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: "Project not found" };
  return { title: project.title, description: project.summary };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [project, all] = await Promise.all([getProjectBySlug(slug), getPublishedProjects()]);
  if (!project) notFound();

  const link = safeUrl(project.url);
  const repo = safeUrl(project.repo_url);
  const list = all ?? [];
  const index = list.findIndex((p) => p.slug === project.slug);
  const prev = index > 0 ? list[index - 1] : null;
  const next = index >= 0 && index < list.length - 1 ? list[index + 1] : null;

  return (
    <article className="px-6 pb-20 pt-12 md:pt-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/workshop/projects" className="eyebrow mb-8 transition-colors hover:text-bright">
          <ArrowLeft size={14} /> Projects
        </Link>

        <Reveal>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <StatusBadge status={project.status} />
          </div>
          <h1 className="text-gilded mb-5 break-words text-4xl font-semibold leading-[1.1] sm:text-5xl">{project.title}</h1>
          <p className="mb-5 text-xl leading-relaxed text-muted">{project.summary}</p>
          <TechChips tech={project.tech} />
          {(link || repo) && (
            <div className="mt-6 flex flex-wrap gap-3">
              {link && (
                <a href={link} target="_blank" rel="noopener noreferrer" className="btn-gold">
                  Visit <ExternalLink size={15} />
                </a>
              )}
              {repo && (
                <a href={repo} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                  Source <ExternalLink size={15} />
                </a>
              )}
            </div>
          )}
        </Reveal>

        <div className="divider-ornate my-10" aria-hidden>
          <span>✦</span>
        </div>

        {project.description && <Prose content={project.description} className="text-[1.05rem]" />}

        <Reveal className="mt-16">
          <div className="arcane-card static p-8 text-center">
            <GraduationCap size={28} className="mx-auto mb-3 text-signal" />
            <h2 className="mb-2 font-display text-2xl font-semibold text-foreground">Want to build something like this?</h2>
            <p className="mx-auto mb-6 max-w-md text-muted">
              Small projects are the fastest way to learn. Tutoring is built around making one together.
            </p>
            <Link href="/workshop/tutoring" className="btn-gold">
              About tutoring <ArrowRight size={16} />
            </Link>
          </div>
        </Reveal>

        {(prev || next) && (
          <nav aria-label="More projects" className="mt-10 grid gap-4 sm:grid-cols-2">
            {prev && (
              <Link href={`/workshop/projects/${prev.slug}`} className="arcane-card block p-5">
                <p className="eyebrow mb-1">
                  <ArrowLeft size={12} /> Previous
                </p>
                <p className="font-display text-lg font-semibold text-foreground">{prev.title}</p>
              </Link>
            )}
            {next && (
              <Link href={`/workshop/projects/${next.slug}`} className="arcane-card block p-5 sm:col-start-2 sm:text-right">
                <p className="eyebrow mb-1 sm:justify-end">
                  Next <ArrowRight size={12} />
                </p>
                <p className="font-display text-lg font-semibold text-foreground">{next.title}</p>
              </Link>
            )}
          </nav>
        )}
      </div>
    </article>
  );
}
