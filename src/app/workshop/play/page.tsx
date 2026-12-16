import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Gamepad2 } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { WorkshopHeader } from "@/components/workshop/articles/workshop-header";
import { PLAY_ACTIVITIES } from "@/data/play";

export const metadata: Metadata = {
  title: "Play & Learn",
  description: "Beginner activities that teach prompting and chatting with an LLM through games you already enjoy, like Kerbal Space Program.",
};

export default function PlayPage() {
  return (
    <div>
      <WorkshopHeader
        icon={<Gamepad2 size={44} />}
        eyebrow="DreamWell Technology · Play & Learn"
        title="Play & Learn"
        blurb="A beginner path for learning to prompt and chat with an LLM by playing games you already enjoy. Each activity is short, hands-on and honest about where AI gets things wrong."
        count={PLAY_ACTIVITIES.length}
        countLabel="activities"
      />
      <section className="px-6 pb-20">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <div className="arcane-card static mb-8 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div>
                <p className="eyebrow mb-1">Take it as a course</p>
                <p className="font-display text-2xl text-foreground">Prompting by Playing</p>
                <p className="mt-1 text-sm text-muted">The same activities as a free, self-paced course with progress tracking and a certificate.</p>
              </div>
              <Link href="/workshop/courses" className="btn-gold shrink-0">See the course <ArrowRight size={16} aria-hidden /></Link>
            </div>
          </Reveal>
          <Reveal>
            <div className="arcane-card static mb-8 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div>
                <p className="eyebrow mb-1">New · robotics game</p>
                <p className="font-display text-2xl text-foreground">The Proving Ground</p>
                <p className="mt-1 text-sm text-muted">Engineer a robot and program it for a map you never see in advance. Design by hand or paste in a plan from an AI.</p>
              </div>
              <Link href="/workshop/play/robotics" className="btn-gold shrink-0">Play <ArrowRight size={16} aria-hidden /></Link>
            </div>
          </Reveal>
          <ol className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {PLAY_ACTIVITIES.map((a, i) => (
              <li key={a.slug} className={a.order === 1 ? "md:col-span-2" : undefined}>
                <Reveal delay={(i % 4) * 0.06}>
                  <Link href={`/workshop/play/${a.slug}`} className="arcane-card block h-full p-6">
                    <p className="eyebrow mb-2">{a.order}. {a.level} · {a.minutes} min</p>
                    <h2 className="font-display text-2xl font-semibold text-foreground">{a.title}</h2>
                    <p className="mt-1 text-xs text-faint">{a.game}</p>
                    <p className="mt-3 text-sm leading-relaxed text-muted">{a.summary}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {a.skills.map((s) => <span key={s} className="rounded-full border border-signal/25 px-2.5 py-0.5 text-xs text-ember">{s}</span>)}
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm text-ember">Start <ArrowRight size={14} aria-hidden /></span>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ol>
          <p className="mx-auto mt-12 max-w-2xl text-center text-sm text-faint">
            Games change and AI makes mistakes, so treat every answer as something to test. Never share passwords or account details in a chat.
          </p>
        </div>
      </section>
    </div>
  );
}
