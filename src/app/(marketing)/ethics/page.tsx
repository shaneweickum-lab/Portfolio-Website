import { Metadata } from "next";
import { Shield } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";

export const metadata: Metadata = {
  title: "Code of Ethics | ShaneWeickum.com",
  description: "My commitment to integrity, consent, and authentic spiritual practice.",
};

const PRINCIPLES = [
  {
    title: "Guidance Without Control",
    body: "I offer insight and reflection, never directives. The choices you make are yours alone. Spiritual guidance should illuminate possibilities, not dictate paths.",
  },
  {
    title: "Wisdom Without Fear",
    body: "I will never use fear, alleged curses, supernatural threats, or promised guarantees to encourage a purchase or deeper engagement. Authentic spiritual work is never built on fear.",
  },
  {
    title: "Spirituality Without Discrimination",
    body: "Spiritual practice welcomes all religions, belief systems, philosophical perspectives—and those with no religious beliefs. What matters is your authentic journey, not adherence to any doctrine.",
  },
  {
    title: "Knowledge Without Absolute Certainty",
    body: "I distinguish clearly between historical fact, scientific evidence, traditional spiritual teaching, personal belief, symbolic interpretation, and philosophical speculation. Uncertainty is honest; certainty about the unknowable is not.",
  },
  {
    title: "Service Without Dependency",
    body: "My goal is to empower your own wisdom and intuition, not to create ongoing dependency on my guidance. The best outcome is when you no longer need me—because you've discovered your own inner authority.",
  },
  {
    title: "Consent Before Everything",
    body: "Before any energy work, ritual, or energetic intervention, I obtain clear, informed consent. You have the right to know exactly what will happen and to decline without question.",
  },
  {
    title: "Respect for Personal Autonomy",
    body: "Your body, your choices, your beliefs, and your decisions are yours. I support your autonomy completely—even when you choose a different path than I might suggest.",
  },
  {
    title: "Transparency Between Domains",
    body: "I am clear about what divination is (reflection and insight), what energy work is (intentional spiritual practice), and what it is not (medical treatment, legal advice, or guaranteed outcomes). Spirituality never replaces professional medical or mental health care.",
  },
  {
    title: "Respect for Cultural Origins",
    body: "When I teach traditions rooted in specific cultures or spiritual lineages, I honor their origins, acknowledge their history, and practice them with respect. Cultural appropriation has no place in authentic spiritual work.",
  },
  {
    title: "Compassion Before Commercialization",
    body: "While spiritual work deserves fair compensation, I never commodify suffering, exploit vulnerability, or prioritize profit over people. Compassion is the foundation; commerce is secondary.",
  },
];

const PROMISES = [
  "All client information is strictly private and confidential",
  "No upselling or pressure to book additional sessions",
  "Your spiritual beliefs are welcomed and respected",
  "Energy work includes clear preparation and consent",
  "Sessions focus on your insight and empowerment",
  "Questions about methodology are always welcomed",
];

const LIMITS = [
  "Medical diagnosis or treatment",
  "Mental health or psychiatric care",
  "Legal counsel or financial advice",
  "Crisis intervention or emergency services",
  "Environmental remediation or safety measures",
];

export default function EthicsPage() {
  return (
    <article className="mx-auto max-w-3xl px-6 py-16 md:py-28">
      <header className="mb-14">
        <Reveal>
          <span className="eyebrow">
            <Shield size={14} /> Ethics & Integrity
          </span>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="mt-4 mb-6 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
            Code of <span className="text-gilded">Ethics</span>
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="text-xl text-muted">My commitment to integrity, transparency, and authentic practice.</p>
        </Reveal>
      </header>

      <section className="mb-14">
        <Reveal>
          <h2 className="mb-4 font-display text-3xl font-semibold text-foreground">Ten Principles</h2>
          <p className="mb-8 text-lg text-muted">
            These principles guide every interaction, session, and decision I make as a spiritual practitioner.
          </p>
        </Reveal>

        <ol className="space-y-5">
          {PRINCIPLES.map((p, i) => (
            <Reveal as="li" key={p.title} delay={0.03}>
              <div className="arcane-card flex gap-5 p-6 sm:p-7">
                <span
                  aria-hidden
                  className="font-display text-4xl font-semibold leading-none text-gilded sm:text-5xl"
                >
                  {["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][i]}
                </span>
                <div className="min-w-0">
                  <h3 className="mb-2 font-display text-xl font-semibold text-foreground sm:text-2xl">{p.title}</h3>
                  <p className="text-muted">{p.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      <Reveal className="mb-14">
        <div className="arcane-card static p-8">
          <h3 className="mb-5 font-display text-2xl font-semibold text-gilded">What This Means for You</h3>
          <ul className="space-y-3 text-lg text-muted">
            {PROMISES.map((p) => (
              <li key={p} className="flex gap-3">
                <span className="flex-shrink-0 text-signal">✓</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>

      <Reveal>
        <h3 className="mb-4 font-display text-3xl font-semibold text-foreground">A Note on Limitations</h3>
        <p className="text-lg text-muted">
          Spiritual guidance, divination, and energy work are powerful tools for reflection and growth—but they are <strong className="text-foreground">not</strong> replacements for:
        </p>
        <ul className="mt-4 space-y-2 text-lg text-muted">
          {LIMITS.map((l) => (
            <li key={l} className="flex gap-3">
              <span className="flex-shrink-0 text-signal">•</span>
              <span>{l}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-lg text-muted">
          If you&apos;re in crisis, experiencing mental health challenges, or need medical attention, please reach out to appropriate professionals immediately.
        </p>
      </Reveal>
    </article>
  );
}
