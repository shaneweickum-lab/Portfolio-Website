import { Metadata } from "next";
import { Heart, Compass } from "lucide-react";

export const metadata: Metadata = {
  title: "My Spiritual Journey | ShaneWeickum.com",
  description: "Learn about Shane Weickum&apos;s path to spiritual practice and divination.",
};

export default function JourneyPage() {
  return (
    <div className="min-h-screen bg-background">
      <article className="mx-auto max-w-3xl px-6 py-20 md:py-32">
        <div className="mb-12">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent-signal/30 bg-accent-signal/5 px-4 py-2">
            <Compass size={16} className="text-accent-signal" />
            <span className="text-sm text-accent-signal">Personal Reflection</span>
          </div>
          <h1 className="mb-6 font-display text-5xl font-bold text-foreground">
            My Spiritual Journey
          </h1>
          <p className="text-xl text-muted">
            How I came to spiritual practice and what guides my work today.
          </p>
        </div>

        <div className="prose prose-invert max-w-none">
          <section className="mb-12">
            <h2 className="font-display text-3xl font-bold text-foreground mb-4">
              A Path of Discovery
            </h2>
            <p className="text-muted text-lg mb-6">
              My journey into spiritual practice began not with mystical revelation, but with curiosity—a desire to understand the patterns that shape our lives and the wisdom traditions that have guided human understanding for millennia.
            </p>
            <p className="text-muted text-lg">
              Over years of study, practice, and reflection, I&apos;ve come to see divination not as fortune-telling, but as a mirror. The cards, runes, and hexagrams we draw are tools for self-reflection—mirrors that help us see ourselves more clearly and understand the choices before us.
            </p>
          </section>

          <section className="mb-12">
            <h2 className="font-display text-3xl font-bold text-foreground mb-4">
              What I&apos;ve Learned
            </h2>
            <ul className="space-y-4 text-muted text-lg">
              <li className="flex gap-4">
                <span className="text-accent-signal flex-shrink-0">✦</span>
                <span>Wisdom lives within all of us; a guide&apos;s role is to help you access it, not impose it.</span>
              </li>
              <li className="flex gap-4">
                <span className="text-accent-signal flex-shrink-0">✦</span>
                <span>Spirituality transcends any single religion or tradition—it&apos;s personal, evolving, and deeply individual.</span>
              </li>
              <li className="flex gap-4">
                <span className="text-accent-signal flex-shrink-0">✦</span>
                <span>Intellectual honesty matters as much as spiritual depth. Questions are welcome; dogma is not.</span>
              </li>
              <li className="flex gap-4">
                <span className="text-accent-signal flex-shrink-0">✦</span>
                <span>Rituals and ceremonies have power when they align with your authentic intentions.</span>
              </li>
              <li className="flex gap-4">
                <span className="text-accent-signal flex-shrink-0">✦</span>
                <span>The most transformative work happens not in dramatic moments, but in sustained, humble practice.</span>
              </li>
            </ul>
          </section>

          <section className="mb-12">
            <h2 className="font-display text-3xl font-bold text-foreground mb-4">
              My Approach
            </h2>
            <p className="text-muted text-lg mb-6">
              I approach spiritual practice with both reverence for ancient traditions and openness to modern understanding. I see no contradiction between science and spirituality—both seek to understand the nature of existence.
            </p>
            <p className="text-muted text-lg">
              Whether you&apos;re seeking clarity through divination, preparing a space with energy cleansing, or exploring spiritual philosophy, my role is simple: to help you walk your own path with intention, wisdom, and authenticity.
            </p>
          </section>

          <section className="rounded-lg border border-accent-signal/20 bg-surface/40 p-8 mt-16">
            <div className="flex gap-4 items-start">
              <Heart className="text-accent-signal flex-shrink-0 mt-1" size={24} />
              <div>
                <h3 className="font-display text-xl font-bold text-foreground mb-2">
                  Let&apos;s Connect
                </h3>
                <p className="text-muted">
                  Whether you&apos;re curious about divination, seeking guidance, or interested in energy work, I&apos;d love to explore your path with you.
                </p>
              </div>
            </div>
          </section>
        </div>
      </article>
    </div>
  );
}
