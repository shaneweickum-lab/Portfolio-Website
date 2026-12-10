import { Metadata } from "next";
import { Moon, Sparkles } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Divination Services | ShaneWeickum.com",
  description: "Tarot, runes, I Ching, and oracle readings for reflection and spiritual insight.",
};

export default function DivinationPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-6 py-20 md:py-32">
        <div className="mb-12">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent-signal/30 bg-accent-signal/5 px-4 py-2">
            <Moon size={16} className="text-accent-signal" />
            <span className="text-sm text-accent-signal">Spiritual Services</span>
          </div>
          <h1 className="mb-6 font-display text-5xl font-bold text-foreground">
            Divination Services
          </h1>
          <p className="text-xl text-muted max-w-2xl">
            Reflection, insight, and clarity through ancient traditions of divination.
          </p>
        </div>

        <div className="prose prose-invert max-w-none mb-16">
          <p className="text-lg text-muted mb-8">
            Divination is not about predicting a fixed future. Rather, it&apos;s a tool for self-reflection—a mirror that helps you understand your current situation, see the possibilities before you, and recognize your own wisdom.
          </p>

          <p className="text-lg text-muted">
            Each tradition offers a unique symbolic language and framework for inquiry. Whether you&apos;re seeking clarity on a specific question or simply exploring your path, divination can illuminate what you already know but haven&apos;t yet seen.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-16">
          <div className="rounded-lg border border-accent-signal/20 bg-surface p-8">
            <Sparkles className="text-accent-signal mb-4" size={32} />
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              Tarot Reading
            </h3>
            <p className="text-muted mb-4">
              A 78-card system exploring the full spectrum of human experience, from daily challenges to profound spiritual questions.
            </p>
            <p className="text-sm text-muted mb-6">
              <strong>Duration:</strong> 30-60 minutes<br />
              <strong>Format:</strong> Virtual or in-person
            </p>
            <Link
              href="/appointments"
              className="inline-block text-accent-signal hover:text-accent-signal/80 transition-colors font-medium"
            >
              Book a reading →
            </Link>
          </div>

          <div className="rounded-lg border border-accent-signal/20 bg-surface p-8">
            <Moon className="text-accent-signal mb-4" size={32} />
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              Elder Futhark Runes
            </h3>
            <p className="text-muted mb-4">
              Twenty-four ancient runes, each carrying profound wisdom rooted in Norse tradition and modern spiritual practice.
            </p>
            <p className="text-sm text-muted mb-6">
              <strong>Duration:</strong> 30-45 minutes<br />
              <strong>Format:</strong> Virtual or in-person
            </p>
            <Link
              href="/appointments"
              className="inline-block text-accent-signal hover:text-accent-signal/80 transition-colors font-medium"
            >
              Book a reading →
            </Link>
          </div>

          <div className="rounded-lg border border-accent-signal/20 bg-surface p-8">
            <Sparkles className="text-accent-signal mb-4" size={32} />
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              I Ching Inquiry
            </h3>
            <p className="text-muted mb-4">
              The 64 hexagrams of the Book of Changes, offering philosophical guidance on natural cycles and transformation.
            </p>
            <p className="text-sm text-muted mb-6">
              <strong>Duration:</strong> 45-60 minutes<br />
              <strong>Format:</strong> Virtual or in-person
            </p>
            <Link
              href="/appointments"
              className="inline-block text-accent-signal hover:text-accent-signal/80 transition-colors font-medium"
            >
              Book a reading →
            </Link>
          </div>

          <div className="rounded-lg border border-accent-signal/20 bg-surface p-8">
            <Moon className="text-accent-signal mb-4" size={32} />
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              Oracle Reading
            </h3>
            <p className="text-muted mb-4">
              Contemporary oracle decks offering intuitive guidance, symbolic interpretation, and spiritual affirmation.
            </p>
            <p className="text-sm text-muted mb-6">
              <strong>Duration:</strong> 30-45 minutes<br />
              <strong>Format:</strong> Virtual or in-person
            </p>
            <Link
              href="/appointments"
              className="inline-block text-accent-signal hover:text-accent-signal/80 transition-colors font-medium"
            >
              Book a reading →
            </Link>
          </div>
        </div>

        <div className="rounded-lg border border-accent-signal/20 bg-surface/40 p-8">
          <h3 className="font-display text-2xl font-bold text-foreground mb-4">
            The Three Paths
          </h3>
          <p className="text-muted mb-6">
            A signature experience combining three divination traditions in one session—each offering a distinct perspective on your question or area of reflection.
          </p>
          <p className="text-muted mb-6">
            <strong>Includes:</strong> Tarot + Elder Futhark + I Ching<br />
            <strong>Duration:</strong> 90 minutes<br />
            <strong>Format:</strong> Virtual or in-person
          </p>
          <Link
            href="/appointments"
            className="inline-flex items-center gap-2 rounded-lg bg-accent-signal/10 px-6 py-3 font-medium text-accent-signal transition-colors hover:bg-accent-signal/20"
          >
            Explore Three Paths
          </Link>
        </div>

        <div className="mt-16 pt-16 border-t border-border">
          <h3 className="font-display text-2xl font-bold text-foreground mb-4">
            Preparation
          </h3>
          <p className="text-muted text-lg mb-6">
            For the most meaningful reading, come with:
          </p>
          <ul className="space-y-3 text-muted text-lg">
            <li className="flex gap-3">
              <span className="text-accent-signal flex-shrink-0">✦</span>
              <span>An open mind and genuine curiosity</span>
            </li>
            <li className="flex gap-3">
              <span className="text-accent-signal flex-shrink-0">✦</span>
              <span>A specific question or area of reflection (optional but helpful)</span>
            </li>
            <li className="flex gap-3">
              <span className="text-accent-signal flex-shrink-0">✦</span>
              <span>Willingness to explore symbolism and metaphor</span>
            </li>
            <li className="flex gap-3">
              <span className="text-accent-signal flex-shrink-0">✦</span>
              <span>Trust in your own intuition and wisdom</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
