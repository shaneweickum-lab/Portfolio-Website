import { Metadata } from "next";
import { Shield } from "lucide-react";

export const metadata: Metadata = {
  title: "Code of Ethics | ShaneWeickum.com",
  description: "My commitment to integrity, consent, and authentic spiritual practice.",
};

export default function EthicsPage() {
  return (
    <div className="min-h-screen bg-background">
      <article className="mx-auto max-w-3xl px-6 py-20 md:py-32">
        <div className="mb-12">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent-signal/30 bg-accent-signal/5 px-4 py-2">
            <Shield size={16} className="text-accent-signal" />
            <span className="text-sm text-accent-signal">Ethics & Integrity</span>
          </div>
          <h1 className="mb-6 font-display text-5xl font-bold text-foreground">
            Code of Ethics
          </h1>
          <p className="text-xl text-muted">
            My commitment to integrity, transparency, and authentic practice.
          </p>
        </div>

        <div className="prose prose-invert max-w-none space-y-12">
          <div>
            <h2 className="font-display text-3xl font-bold text-foreground mb-4">
              Ten Principles
            </h2>
            <p className="text-muted text-lg mb-8">
              These principles guide every interaction, session, and decision I make as a spiritual practitioner.
            </p>

            <div className="space-y-8">
              <div className="border-l-4 border-accent-signal pl-6">
                <h3 className="font-display text-xl font-bold text-foreground mb-2">
                  1. Guidance Without Control
                </h3>
                <p className="text-muted">
                  I offer insight and reflection, never directives. The choices you make are yours alone. Spiritual guidance should illuminate possibilities, not dictate paths.
                </p>
              </div>

              <div className="border-l-4 border-accent-signal pl-6">
                <h3 className="font-display text-xl font-bold text-foreground mb-2">
                  2. Wisdom Without Fear
                </h3>
                <p className="text-muted">
                  I will never use fear, alleged curses, supernatural threats, or promised guarantees to encourage a purchase or deeper engagement. Authentic spiritual work is never built on fear.
                </p>
              </div>

              <div className="border-l-4 border-accent-signal pl-6">
                <h3 className="font-display text-xl font-bold text-foreground mb-2">
                  3. Spirituality Without Discrimination
                </h3>
                <p className="text-muted">
                  Spiritual practice welcomes all religions, belief systems, philosophical perspectives—and those with no religious beliefs. What matters is your authentic journey, not adherence to any doctrine.
                </p>
              </div>

              <div className="border-l-4 border-accent-signal pl-6">
                <h3 className="font-display text-xl font-bold text-foreground mb-2">
                  4. Knowledge Without Absolute Certainty
                </h3>
                <p className="text-muted">
                  I distinguish clearly between historical fact, scientific evidence, traditional spiritual teaching, personal belief, symbolic interpretation, and philosophical speculation. Uncertainty is honest; certainty about the unknowable is not.
                </p>
              </div>

              <div className="border-l-4 border-accent-signal pl-6">
                <h3 className="font-display text-xl font-bold text-foreground mb-2">
                  5. Service Without Dependency
                </h3>
                <p className="text-muted">
                  My goal is to empower your own wisdom and intuition, not to create ongoing dependency on my guidance. The best outcome is when you no longer need me—because you&apos;ve discovered your own inner authority.
                </p>
              </div>

              <div className="border-l-4 border-accent-signal pl-6">
                <h3 className="font-display text-xl font-bold text-foreground mb-2">
                  6. Consent Before Everything
                </h3>
                <p className="text-muted">
                  Before any energy work, ritual, or energetic intervention, I obtain clear, informed consent. You have the right to know exactly what will happen and to decline without question.
                </p>
              </div>

              <div className="border-l-4 border-accent-signal pl-6">
                <h3 className="font-display text-xl font-bold text-foreground mb-2">
                  7. Respect for Personal Autonomy
                </h3>
                <p className="text-muted">
                  Your body, your choices, your beliefs, and your decisions are yours. I support your autonomy completely—even when you choose a different path than I might suggest.
                </p>
              </div>

              <div className="border-l-4 border-accent-signal pl-6">
                <h3 className="font-display text-xl font-bold text-foreground mb-2">
                  8. Transparency Between Domains
                </h3>
                <p className="text-muted">
                  I am clear about what divination is (reflection and insight), what energy work is (intentional spiritual practice), and what it is not (medical treatment, legal advice, or guaranteed outcomes). Spirituality never replaces professional medical or mental health care.
                </p>
              </div>

              <div className="border-l-4 border-accent-signal pl-6">
                <h3 className="font-display text-xl font-bold text-foreground mb-2">
                  9. Respect for Cultural Origins
                </h3>
                <p className="text-muted">
                  When I teach traditions rooted in specific cultures or spiritual lineages, I honor their origins, acknowledge their history, and practice them with respect. Cultural appropriation has no place in authentic spiritual work.
                </p>
              </div>

              <div className="border-l-4 border-accent-signal pl-6">
                <h3 className="font-display text-xl font-bold text-foreground mb-2">
                  10. Compassion Before Commercialization
                </h3>
                <p className="text-muted">
                  While spiritual work deserves fair compensation, I never commodify suffering, exploit vulnerability, or prioritize profit over people. Compassion is the foundation; commerce is secondary.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-accent-signal/20 bg-surface/40 p-8">
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              What This Means for You
            </h3>
            <ul className="space-y-3 text-muted text-lg">
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">✓</span>
                <span>All client information is strictly private and confidential</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">✓</span>
                <span>No upselling or pressure to book additional sessions</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">✓</span>
                <span>Your spiritual beliefs are welcomed and respected</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">✓</span>
                <span>Energy work includes clear preparation and consent</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">✓</span>
                <span>Sessions focus on your insight and empowerment</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">✓</span>
                <span>Questions about methodology are always welcomed</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              A Note on Limitations
            </h3>
            <p className="text-muted text-lg">
              Spiritual guidance, divination, and energy work are powerful tools for reflection and growth—but they are <strong>not</strong> replacements for:
            </p>
            <ul className="mt-4 space-y-2 text-muted text-lg">
              <li>• Medical diagnosis or treatment</li>
              <li>• Mental health or psychiatric care</li>
              <li>• Legal counsel or financial advice</li>
              <li>• Crisis intervention or emergency services</li>
              <li>• Environmental remediation or safety measures</li>
            </ul>
            <p className="text-muted text-lg mt-4">
              If you&apos;re in crisis, experiencing mental health challenges, or need medical attention, please reach out to appropriate professionals immediately.
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
