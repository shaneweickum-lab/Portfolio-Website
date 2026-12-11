import { Metadata } from "next";
import Link from "next/link";
import { Sparkles, BookOpen, Users, Heart, Moon, Compass } from "lucide-react";

export const metadata: Metadata = {
  title: "ShaneWeickum.com | Spiritual Guidance & Divination",
  description:
    "Discover your inner wisdom through divination, energy cleansing, and spiritual guidance. Ancient wisdom. Modern understanding.",
};

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative px-6 py-20 md:py-32 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-accent-signal/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent-wonder/10 rounded-full blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-3xl text-center">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-accent-signal/30 bg-accent-signal/5 px-4 py-2">
            <Sparkles size={16} className="text-accent-signal" />
            <span className="text-sm text-accent-signal">Welcome to your spiritual journey</span>
          </div>

          <h1 className="mb-6 font-display text-4xl sm:text-5xl md:text-7xl font-bold text-foreground break-words">
            Ancient Wisdom<br />Modern Understanding
          </h1>

          <p className="mb-12 text-xl text-muted max-w-2xl mx-auto leading-relaxed">
            I am here to help you discover the wisdom within yourself, illuminate the possibilities before you, and empower you to walk your own path.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/divination"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent-signal px-8 py-3 font-medium text-onaccent transition-opacity hover:opacity-90"
            >
              <Moon size={18} />
              Divination Services
            </Link>
            <Link
              href="/cleansing"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-accent-signal/50 px-8 py-3 font-medium text-foreground transition-colors hover:border-accent-signal hover:bg-accent-signal/10"
            >
              <Heart size={18} />
              Energy Cleansing
            </Link>
          </div>
        </div>
      </section>

      {/* Three Core Pillars */}
      <section className="px-6 py-20 md:py-28">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-16 font-display text-4xl font-bold text-center text-foreground">
            Three Pillars of Practice
          </h2>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Divination */}
            <div className="rounded-lg border border-accent-signal/20 bg-surface p-8 hover:border-accent-signal/40 transition-colors">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-accent-signal/10">
                <Compass className="text-accent-signal" size={24} />
              </div>
              <h3 className="mb-3 font-display text-xl font-bold text-foreground">
                Divination
              </h3>
              <p className="text-muted mb-4">
                Tarot, Elder Futhark runes, I Ching, and oracle readings to reflect on your path and gain clarity.
              </p>
              <Link
                href="/divination"
                className="text-accent-signal hover:text-accent-signal/80 transition-colors"
              >
                Learn more →
              </Link>
            </div>

            {/* Energy Cleansing */}
            <div className="rounded-lg border border-accent-signal/20 bg-surface p-8 hover:border-accent-signal/40 transition-colors">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-accent-signal/10">
                <Heart className="text-accent-signal" size={24} />
              </div>
              <h3 className="mb-3 font-display text-xl font-bold text-foreground">
                Energy Cleansing
              </h3>
              <p className="text-muted mb-4">
                Sacred ceremonies to clear, protect, and prepare spaces for new chapters of your life.
              </p>
              <Link
                href="/cleansing"
                className="text-accent-signal hover:text-accent-signal/80 transition-colors"
              >
                Learn more →
              </Link>
            </div>

            {/* Learning */}
            <div className="rounded-lg border border-accent-signal/20 bg-surface p-8 hover:border-accent-signal/40 transition-colors">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-accent-signal/10">
                <BookOpen className="text-accent-signal" size={24} />
              </div>
              <h3 className="mb-3 font-display text-xl font-bold text-foreground">
                The DreamWell School
              </h3>
              <p className="text-muted mb-4">
                Immersive courses in divination, ritual, crystal studies, and spiritual philosophy.
              </p>
              <Link
                href="/dreamwell"
                className="text-accent-signal hover:text-accent-signal/80 transition-colors"
              >
                Learn more →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Daily Draw Section */}
      <section className="px-6 py-20 md:py-28 bg-surface/40">
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-6 font-display text-4xl font-bold text-center text-foreground">
            Daily Reflection
          </h2>
          <p className="text-center text-muted mb-12 max-w-2xl mx-auto">
            Begin each day with wisdom. Draw a tarot card, rune, or I Ching hexagram for reflection and guidance.
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            <Link
              href="/grimoire/daily-tarot"
              className="p-8 rounded-lg border border-accent-signal/20 bg-surface hover:border-accent-signal/40 transition-all text-center group"
            >
              <Moon size={32} className="mx-auto mb-4 text-accent-signal group-hover:scale-110 transition-transform" />
              <h3 className="font-display text-lg font-bold text-foreground mb-2">Today&apos;s Tarot</h3>
              <p className="text-sm text-muted">Draw a card for reflection</p>
            </Link>

            <Link
              href="/grimoire/daily-rune"
              className="p-8 rounded-lg border border-accent-signal/20 bg-surface hover:border-accent-signal/40 transition-all text-center group"
            >
              <Sparkles size={32} className="mx-auto mb-4 text-accent-signal group-hover:scale-110 transition-transform" />
              <h3 className="font-display text-lg font-bold text-foreground mb-2">Today&apos;s Rune</h3>
              <p className="text-sm text-muted">Wisdom from the Elder Futhark</p>
            </Link>

            <Link
              href="/grimoire/daily-iching"
              className="p-8 rounded-lg border border-accent-signal/20 bg-surface hover:border-accent-signal/40 transition-all text-center group"
            >
              <Compass size={32} className="mx-auto mb-4 text-accent-signal group-hover:scale-110 transition-transform" />
              <h3 className="font-display text-lg font-bold text-foreground mb-2">Today&apos;s I Ching</h3>
              <p className="text-sm text-muted">Cast the coins for guidance</p>
            </Link>
          </div>
        </div>
      </section>

      {/* Grimoire Preview */}
      <section className="px-6 py-20 md:py-28">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-6 font-display text-4xl font-bold text-center text-foreground">
            The Grimoire
          </h2>
          <p className="text-center text-muted mb-12 max-w-2xl mx-auto">
            A collection of spiritual wisdom, divination guides, ritual practices, and reflections on consciousness and spirituality.
          </p>

          <div className="rounded-lg border border-accent-signal/20 bg-surface p-12 text-center">
            <BookOpen size={48} className="mx-auto mb-4 text-accent-signal/50" />
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              Explore Ancient & Modern Wisdom
            </h3>
            <p className="text-muted mb-8 max-w-2xl mx-auto">
              Read articles on tarot symbolism, rune meanings, I Ching philosophy, crystal wisdom, ritual practices, and the intersection of spirituality and science.
            </p>
            <Link
              href="/grimoire"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent-signal/10 px-6 py-3 font-medium text-accent-signal transition-colors hover:bg-accent-signal/20"
            >
              Enter the Grimoire
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-20 md:py-28 bg-gradient-to-b from-surface/40 to-background">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="mb-6 font-display text-4xl font-bold text-foreground">
            Ready for Your Journey?
          </h2>
          <p className="text-muted mb-12 max-w-2xl mx-auto text-lg">
            Book a session, explore the Grimoire, or learn more about my approach to spiritual guidance.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/appointments"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent-signal px-8 py-3 font-medium text-onaccent transition-opacity hover:opacity-90"
            >
              <Sparkles size={18} />
              Book a Session
            </Link>
            <Link
              href="/journey"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-accent-signal/50 px-8 py-3 font-medium text-foreground transition-colors hover:border-accent-signal hover:bg-accent-signal/10"
            >
              <Compass size={18} />
              My Journey
            </Link>
          </div>

          <div className="mt-16 pt-16 border-t border-border">
            <p className="text-sm text-muted mb-4">
              A note on ethics and authenticity
            </p>
            <Link
              href="/ethics"
              className="inline-block text-accent-signal hover:text-accent-signal/80 transition-colors font-medium"
            >
              Read my Code of Ethics →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
