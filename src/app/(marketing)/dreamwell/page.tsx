import { Metadata } from "next";
import { Users, BookOpen } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "The DreamWell School of Magick | ShaneWeickum.com",
  description: "An immersive spiritual academy exploring divination, ritual, consciousness, and ancient wisdom traditions.",
};

export default function DreamwellPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-6 py-20 md:py-32">
        <div className="mb-12">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent-signal/30 bg-accent-signal/5 px-4 py-2">
            <Users size={16} className="text-accent-signal" />
            <span className="text-sm text-accent-signal">Academy & Learning</span>
          </div>
          <h1 className="mb-6 font-display text-5xl font-bold text-foreground">
            The DreamWell School of Magick
          </h1>
          <p className="text-xl text-muted max-w-2xl">
            An immersive spiritual academy for learning ancient traditions and developing your own practice.
          </p>
        </div>

        <div className="prose prose-invert max-w-none mb-16">
          <p className="text-lg text-muted mb-8">
            The DreamWell School of Magick is an educational platform inspired by historical schools of wisdom, ancient libraries, and academies of spiritual learning. We explore divination traditions, ritual practices, crystal wisdom, botanical knowledge, consciousness studies, and the ethical foundations of spiritual work.
          </p>

          <p className="text-lg text-muted">
            Learning at DreamWell is not about claims of supernatural power or initiation into secret societies. It&apos;s about honest study, genuine practice, intellectual curiosity, and personal spiritual development—grounded in research and respect for the traditions we explore.
          </p>
        </div>

        <div className="rounded-lg border border-accent-signal/20 bg-surface/40 p-12 text-center mb-16">
          <BookOpen size={48} className="mx-auto mb-4 text-accent-signal/50" />
          <h3 className="font-display text-2xl font-bold text-foreground mb-4">
            Coming Soon
          </h3>
          <p className="text-muted text-lg mb-8 max-w-2xl mx-auto">
            The DreamWell School is launching with our first course. Watch this space for announcements.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="rounded-lg border border-accent-signal/20 bg-surface p-8">
            <h3 className="font-display text-xl font-bold text-foreground mb-4">
              Planned Departments
            </h3>
            <ul className="space-y-3 text-muted">
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">◆</span>
                <span>Department of Divination</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">◆</span>
                <span>Department of Energy & Ritual</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">◆</span>
                <span>Department of Crystal Studies</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">◆</span>
                <span>Department of Botanical Magick</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">◆</span>
                <span>Department of Ancient Wisdom</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">◆</span>
                <span>Department of Consciousness Studies</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">◆</span>
                <span>Department of Magickal Ethics</span>
              </li>
            </ul>
          </div>

          <div className="rounded-lg border border-accent-signal/20 bg-surface p-8">
            <h3 className="font-display text-xl font-bold text-foreground mb-4">
              Learning Path
            </h3>
            <div className="space-y-4 text-muted">
              <div>
                <p className="font-medium text-foreground mb-1">Seeker</p>
                <p className="text-sm">Introductory courses and explorations</p>
              </div>
              <div>
                <p className="font-medium text-foreground mb-1">Apprentice</p>
                <p className="text-sm">Foundational courses with assignments</p>
              </div>
              <div>
                <p className="font-medium text-foreground mb-1">Adept</p>
                <p className="text-sm">Advanced coursework and practice</p>
              </div>
              <div>
                <p className="font-medium text-foreground mb-1">Practitioner</p>
                <p className="text-sm">Mastery and teaching (future)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
