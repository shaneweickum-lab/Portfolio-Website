import { Metadata } from "next";
import { Heart } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Energy Cleansing Services | ShaneWeickum.com",
  description: "Sacred ceremonies for personal cleansing, home blessings, and new beginnings.",
};

export default function CleansingPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-6 py-20 md:py-32">
        <div className="mb-12">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent-signal/30 bg-accent-signal/5 px-4 py-2">
            <Heart size={16} className="text-accent-signal" />
            <span className="text-sm text-accent-signal">Spiritual Services</span>
          </div>
          <h1 className="mb-6 font-display text-5xl font-bold text-foreground">
            Energy Cleansing
          </h1>
          <p className="text-xl text-muted max-w-2xl">
            Sacred ceremonies to clear, protect, and prepare spaces for transformation.
          </p>
        </div>

        <div className="prose prose-invert max-w-none mb-16">
          <p className="text-lg text-muted mb-8">
            Energy cleansing is a time-honored practice rooted in spiritual traditions across cultures. Through intentional ceremony—using elements, sacred geometry, and mindful intention—we can prepare spaces for new chapters, clear stagnant energy, and establish sacred sanctuary.
          </p>

          <p className="text-lg text-muted">
            Whether you&apos;re preparing a new home, blessing a business, marking a significant life transition, or simply seeking to restore balance in your environment, energy cleansing offers a profound ritual for intentional change.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-16">
          <div className="rounded-lg border border-accent-signal/20 bg-surface p-8">
            <Heart className="text-accent-signal mb-4" size={32} />
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              Personal Cleansing
            </h3>
            <p className="text-muted mb-4">
              A focused ceremony for clearing personal energy and grounding yourself in clarity and intention.
            </p>
            <Link
              href="/appointments"
              className="inline-block text-accent-signal hover:text-accent-signal/80 transition-colors font-medium"
            >
              Request a session →
            </Link>
          </div>

          <div className="rounded-lg border border-accent-signal/20 bg-surface p-8">
            <Heart className="text-accent-signal mb-4" size={32} />
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              Residential Cleansing
            </h3>
            <p className="text-muted mb-4">
              A comprehensive ceremony for your home, tailored to your space and spiritual preferences.
            </p>
            <Link
              href="/appointments"
              className="inline-block text-accent-signal hover:text-accent-signal/80 transition-colors font-medium"
            >
              Request a session →
            </Link>
          </div>

          <div className="rounded-lg border border-accent-signal/20 bg-surface p-8">
            <Heart className="text-accent-signal mb-4" size={32} />
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              Business Cleansing
            </h3>
            <p className="text-muted mb-4">
              A dedicated ceremony for businesses, offices, and commercial spaces.
            </p>
            <Link
              href="/appointments"
              className="inline-block text-accent-signal hover:text-accent-signal/80 transition-colors font-medium"
            >
              Request a session →
            </Link>
          </div>

          <div className="rounded-lg border border-accent-signal/20 bg-surface p-8">
            <Heart className="text-accent-signal mb-4" size={32} />
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              Ceremonial Services
            </h3>
            <p className="text-muted mb-4">
              Custom ceremonies for new chapters: homes, businesses, creative ventures, life transitions.
            </p>
            <Link
              href="/appointments"
              className="inline-block text-accent-signal hover:text-accent-signal/80 transition-colors font-medium"
            >
              Request a consultation →
            </Link>
          </div>
        </div>

        <div className="rounded-lg border border-accent-signal/20 bg-surface/40 p-8">
          <h3 className="font-display text-2xl font-bold text-foreground mb-4">
            The Five-Point Cleansing
          </h3>
          <p className="text-muted mb-6">
            A signature ceremonial practice incorporating directional alignment, crystal placement, elemental symbolism, sacred geometry, and intentional blessing.
          </p>
          <p className="text-muted mb-6">
            <strong>Customizable Options:</strong> Candle-based, smoke-based (incense), or flameless/smokeless alternatives for sensitivities.
          </p>
          <Link
            href="/appointments"
            className="inline-flex items-center gap-2 rounded-lg bg-accent-signal/10 px-6 py-3 font-medium text-accent-signal transition-colors hover:bg-accent-signal/20"
          >
            Learn more about Five-Point Cleansing
          </Link>
        </div>

        <div className="mt-16 pt-16 border-t border-border">
          <h3 className="font-display text-2xl font-bold text-foreground mb-4">
            Important Notes
          </h3>
          <p className="text-muted text-lg mb-6">
            Energy cleansing is a spiritual practice and ceremonial art. It is <strong>not</strong> a replacement for:
          </p>
          <ul className="space-y-2 text-muted text-lg mb-8">
            <li>• Professional pest control or structural repairs</li>
            <li>• Medical or mental health treatment</li>
            <li>• Professional environmental remediation</li>
          </ul>
          <p className="text-muted text-lg">
            If your space has actual physical or health concerns, please address those with appropriate professionals first. Energy work complements, never replaces, practical care.
          </p>
        </div>
      </div>
    </div>
  );
}
