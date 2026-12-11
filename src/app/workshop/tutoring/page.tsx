import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Briefcase, Clock, Cpu, Languages, Lightbulb, ShieldCheck, Wrench } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { CircuitSigil } from "@/components/magic/circuit-sigil";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "AI Tutoring",
  description:
    "One-to-one AI tutoring in plain English: understand how AI works, use it well, decode the jargon, or build something small.",
};

// Offerings come from the database; refresh every few minutes so admin changes appear without a redeploy.
export const revalidate = 300;

interface Offering {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price_usd: number | string;
}

async function loadOfferings(): Promise<Offering[]> {
  try {
    const { data, error } = await supabaseServer()
      .from("services")
      .select("id, name, description, duration_minutes, price_usd")
      .eq("category", "tech")
      .eq("active", true)
      .order("duration_minutes", { ascending: true })
      .order("name", { ascending: true });
    if (error) throw error;
    return data ?? [];
  } catch (err) {
    console.error("Could not load tutoring offerings:", err);
    return [];
  }
}

const AUDIENCES = [
  {
    icon: Lightbulb,
    title: "Curious beginners",
    text: "You keep hearing about AI and want to understand what it is, what it isn't, and where to start, without feeling talked down to.",
  },
  {
    icon: Briefcase,
    title: "Professionals at work",
    text: "AI is showing up in your job and you want to use it sensibly, judge the claims around it, and speak the language in meetings.",
  },
  {
    icon: Wrench,
    title: "People learning to build",
    text: "You'd like to make something with AI, from a first script to a small working project, and want a patient guide beside you.",
  },
];

const TOPICS = [
  "How AI and language models work, in concepts you can actually picture",
  "Using AI tools well: asking clearly, checking the answers, knowing their limits",
  "The lingo: tokens, embeddings, agents, fine-tuning and the rest, decoded",
  "Building with APIs: calling an AI service from your own code",
  "Judging AI claims: what to believe, what to question, what to test yourself",
  "Choosing tools and planning a small project before you spend time on it",
];

const STEPS = [
  { title: "Choose a session", body: "Pick the format that fits, then a date and time in your own timezone." },
  { title: "Pay via Cash App", body: "After you book, open the Cash App link and send the exact amount to hold your time." },
  { title: "Confirmation", body: "Once Shane has seen your payment, your session is confirmed. Sessions are held online, and Shane will share how to join." },
  { title: "Learn together", body: "Bring questions or a goal. Sessions follow what you need rather than a fixed script." },
];

const FAQ = [
  {
    q: "Do I need a technical background?",
    a: "No. Sessions start from wherever you are. If you've never written a line of code, we'll use plain language and examples. If you have, we can go deeper.",
  },
  {
    q: "Which AI tools will we use?",
    a: "Tools change quickly, so sessions focus on ideas that stay useful: how these systems work, how to check their output, and how to learn any new tool fast. If you have a tool you use at work, bring it.",
  },
  {
    q: "What do I need for a session?",
    a: "A computer with a modern browser and an internet connection. For a build-along, bring the project or idea you'd like to work on.",
  },
  {
    q: "Can you do my work or homework for me?",
    a: "No, tutoring is about helping you understand and do it yourself. We can absolutely work on your own project together.",
  },
  {
    q: "Is this professional, legal or financial advice?",
    a: "No. Sessions are for learning and understanding. They aren't a substitute for qualified advice in those areas.",
  },
  {
    q: "Can I reschedule or cancel?",
    a: "You can reschedule up to 24 hours before your session. For a cancellation, email Shane directly with at least 24 hours' notice.",
  },
];

function money(value: number | string) {
  return Number(value).toFixed(2).replace(/\.00$/, "");
}

export default async function TutoringPage() {
  const offerings = await loadOfferings();

  return (
    <div>
      <section className="relative overflow-hidden px-6 pb-20 pt-16 md:pb-28 md:pt-28">
        <CircuitSigil className="absolute left-1/2 top-1/2 aspect-square w-[min(110vw,640px)] -translate-x-1/2 -translate-y-1/2 text-signal opacity-30" />
        <div className="relative mx-auto max-w-3xl text-center">
          <Reveal>
            <span className="eyebrow justify-center">
              <Cpu size={14} /> AI tutoring
            </span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="mt-4 mb-6 break-words font-display text-4xl font-semibold leading-[1.05] sm:text-5xl md:text-6xl">
              Learn AI in <span className="text-gilded">plain English</span>
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="mx-auto max-w-2xl text-lg leading-relaxed text-muted md:text-xl">
              Patient, one-to-one sessions to help you understand how AI works, use it with confidence, and, if you
              like, build something of your own.
            </p>
          </Reveal>
          <Reveal delay={0.24}>
            <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
              <Link href="/appointments?wing=tech" className="btn-gold">
                Book a session <ArrowRight size={16} aria-hidden />
              </Link>
              <Link href="/workshop/glossary" className="btn-ghost">
                <Languages size={16} aria-hidden /> Browse the glossary
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-20 px-6 pb-12 md:space-y-24">
        {/* Who it's for */}
        <section aria-labelledby="who">
          <Reveal>
            <p className="eyebrow">Who it&apos;s for</p>
            <h2 id="who" className="mt-2 mb-8 text-3xl font-semibold text-foreground md:text-4xl">
              Wherever you&apos;re starting from
            </h2>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-3">
            {AUDIENCES.map((a, i) => (
              <Reveal key={a.title} delay={i * 0.08}>
                <div className="arcane-card static h-full p-6">
                  <a.icon size={24} className="mb-4 text-signal" aria-hidden />
                  <h3 className="mb-2 text-xl font-semibold text-foreground">{a.title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{a.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* What you can learn */}
        <section aria-labelledby="learn">
          <Reveal>
            <p className="eyebrow">What we can cover</p>
            <h2 id="learn" className="mt-2 mb-6 text-3xl font-semibold text-foreground md:text-4xl">
              Ideas that stay useful
            </h2>
            <p className="mb-8 max-w-2xl text-muted">
              Tools and product names change every few months. Sessions focus on the concepts underneath, so what you
              learn keeps working.
            </p>
          </Reveal>
          <Reveal>
            <ul className="grid gap-4 md:grid-cols-2">
              {TOPICS.map((t) => (
                <li key={t} className="flex gap-3 text-muted">
                  <span className="mt-0.5 flex-shrink-0 text-signal" aria-hidden>
                    ⌬
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        {/* Offerings */}
        <section aria-labelledby="offerings">
          <Reveal>
            <p className="eyebrow">Sessions</p>
            <h2 id="offerings" className="mt-2 mb-8 text-3xl font-semibold text-foreground md:text-4xl">
              Choose a format
            </h2>
          </Reveal>
          {offerings.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2">
              {offerings.map((o, i) => (
                <Reveal key={o.id} delay={(i % 2) * 0.08}>
                  <article className="arcane-card static flex h-full flex-col p-6">
                    <div className="mb-3 flex items-start justify-between gap-4">
                      <h3 className="text-2xl font-semibold text-foreground">{o.name}</h3>
                      <span className="font-display text-3xl font-semibold text-bright">${money(o.price_usd)}</span>
                    </div>
                    {o.description ? <p className="mb-4 flex-1 text-sm leading-relaxed text-muted">{o.description}</p> : null}
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-signal">
                        <Clock size={13} aria-hidden /> {o.duration_minutes} min
                      </span>
                      <Link href="/appointments?wing=tech" className="btn-ghost btn-sm">
                        Book <ArrowRight size={14} aria-hidden />
                      </Link>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal>
              <div className="arcane-card static p-8 text-center">
                <p className="eyebrow mb-3 justify-center">Booking opens soon</p>
                <p className="mx-auto max-w-xl text-muted">
                  Tutoring sessions aren&apos;t open for booking just yet. In the meantime, you can start learning right
                  away.
                </p>
                <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                  <Link href="/workshop/glossary" className="btn-gold">
                    <Languages size={16} aria-hidden /> Explore the glossary
                  </Link>
                  <Link href="/workshop/courses" className="btn-ghost">
                    See the courses <ArrowRight size={16} aria-hidden />
                  </Link>
                </div>
              </div>
            </Reveal>
          )}
        </section>

        {/* How it works */}
        <section aria-labelledby="how">
          <Reveal>
            <p className="eyebrow">How it works</p>
            <h2 id="how" className="mt-2 mb-8 text-3xl font-semibold text-foreground md:text-4xl">
              From booking to your first session
            </h2>
          </Reveal>
          <Reveal>
            <ol className="space-y-5 text-muted">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-signal/40 bg-signal/10 font-display text-lg font-semibold text-bright shadow-[0_0_18px_-4px_rgb(var(--signal-rgb)/0.6)]">
                    {i + 1}
                  </span>
                  <div>
                    <p className="mb-1 font-medium text-foreground">{s.title}</p>
                    <p>{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq">
          <Reveal>
            <p className="eyebrow">Questions</p>
            <h2 id="faq" className="mt-2 mb-8 text-3xl font-semibold text-foreground md:text-4xl">
              Good to know
            </h2>
          </Reveal>
          <Reveal>
            <div className="space-y-3">
              {FAQ.map((item) => (
                <details key={item.q} className="arcane-card static group p-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 font-medium text-foreground">
                    {item.q}
                    <span aria-hidden className="text-signal transition-transform duration-300 group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </section>

        {/* Closing CTA */}
        <Reveal>
          <div className="arcane-card static relative overflow-hidden p-10 text-center md:p-14">
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-48 w-72 -translate-x-1/2 rounded-full bg-signal/20 blur-3xl glow-orb" />
            <ShieldCheck size={30} className="relative mx-auto mb-4 text-signal" aria-hidden />
            <h2 className="relative mb-3 text-3xl font-semibold text-gilded md:text-4xl">Ready when you are</h2>
            <p className="relative mx-auto mb-8 max-w-xl text-muted">
              Pick a time, bring your questions, and we&apos;ll take it from there.
            </p>
            <Link href="/appointments?wing=tech" className="btn-gold relative">
              Book a session <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
