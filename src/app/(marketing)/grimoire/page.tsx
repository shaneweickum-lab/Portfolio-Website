import { Metadata } from "next";
import { BookOpen } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "The Grimoire | ShaneWeickum.com",
  description: "A collection of spiritual wisdom, divination guides, and reflections on consciousness and spirituality.",
};

export default function GrimoirePage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-6 py-20 md:py-32">
        <div className="mb-12">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent-signal/30 bg-accent-signal/5 px-4 py-2">
            <BookOpen size={16} className="text-accent-signal" />
            <span className="text-sm text-accent-signal">Wisdom & Learning</span>
          </div>
          <h1 className="mb-6 font-display text-5xl font-bold text-foreground">
            The Grimoire
          </h1>
          <p className="text-xl text-muted max-w-2xl">
            A collection of spiritual wisdom, divination guides, and reflections on consciousness and spirituality.
          </p>
        </div>

        <div className="prose prose-invert max-w-none mb-16">
          <p className="text-lg text-muted mb-8">
            The Grimoire is an evolving collection of articles, explorations, and reflections on spiritual practice, divination traditions, ritual, consciousness, and the intersection of ancient wisdom with modern understanding.
          </p>

          <p className="text-lg text-muted">
            Each entry is carefully researched, distinguishing clearly between historical fact, scientific evidence, traditional teaching, personal reflection, and philosophical speculation. Here, questions are as welcome as answers.
          </p>
        </div>

        <div className="rounded-lg border border-accent-signal/20 bg-surface/40 p-12 text-center">
          <BookOpen size={48} className="mx-auto mb-4 text-accent-signal/50" />
          <h3 className="font-display text-2xl font-bold text-foreground mb-4">
            Coming Soon
          </h3>
          <p className="text-muted text-lg mb-8 max-w-2xl mx-auto">
            The Grimoire is being populated with articles on tarot, runes, I Ching philosophy, crystal wisdom, ritual practices, and explorations of spirituality and science.
          </p>
          <p className="text-muted text-lg mb-8 max-w-2xl mx-auto">
            In the meantime, explore daily divinations:
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/grimoire/daily-tarot"
              className="inline-block rounded-lg bg-accent-signal/10 px-6 py-3 text-accent-signal hover:bg-accent-signal/20 transition-colors"
            >
              Daily Tarot
            </Link>
            <Link
              href="/grimoire/daily-rune"
              className="inline-block rounded-lg bg-accent-signal/10 px-6 py-3 text-accent-signal hover:bg-accent-signal/20 transition-colors"
            >
              Daily Rune
            </Link>
            <Link
              href="/grimoire/daily-iching"
              className="inline-block rounded-lg bg-accent-signal/10 px-6 py-3 text-accent-signal hover:bg-accent-signal/20 transition-colors"
            >
              Daily I Ching
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
