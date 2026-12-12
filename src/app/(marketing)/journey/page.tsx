import { Metadata } from "next";
import { Heart, Compass } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { PortraitFrame } from "@/components/magic/portrait-frame";

export const metadata: Metadata = {
  title: "My Spiritual Journey",
  description: "Learn about Shane Weickum's path to spiritual practice and divination.",
};

const LEARNED = [
  "Wisdom lives within all of us; a guide's role is to help you access it, not impose it.",
  "Spirituality transcends any single religion or tradition—it's personal, evolving, and deeply individual.",
  "Intellectual honesty matters as much as spiritual depth. Questions are welcome; dogma is not.",
  "Rituals and ceremonies have power when they align with your authentic intentions.",
  "The most transformative work happens not in dramatic moments, but in sustained, humble practice.",
];

export default function JourneyPage() {
  return (
    <article className="mx-auto max-w-3xl px-6 py-16 md:py-28">
      <header className="mb-14 grid items-center gap-10 sm:grid-cols-[1fr_12rem]">
          <div>
        <Reveal>
          <span className="eyebrow">
            <Compass size={14} /> Personal Reflection
          </span>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="mt-4 mb-6 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
            My Spiritual <span className="text-gilded">Journey</span>
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="text-xl text-muted">
            How I came to spiritual practice and what guides my work today.
          </p>
        </Reveal>
          </div>
          <Reveal delay={0.2} className="mx-auto w-48 sm:w-full"><PortraitFrame /></Reveal>
        </header>

      <div className="space-y-14">
        <Reveal as="section">
          <h2 className="mb-4 font-display text-3xl font-semibold text-foreground">A Path of Discovery</h2>
          <p className="mb-6 text-lg text-muted">
            My journey into spiritual practice began not with mystical revelation, but with curiosity—a desire to understand the patterns that shape our lives and the wisdom traditions that have guided human understanding for millennia.
          </p>
          <p className="text-lg text-muted">
            Over years of study, practice, and reflection, I&apos;ve come to see divination not as fortune-telling, but as a mirror. The cards, runes, and hexagrams we draw are tools for self-reflection—mirrors that help us see ourselves more clearly and understand the choices before us.
          </p>
        </Reveal>

        <div className="divider-ornate" aria-hidden>
          <span>✦</span>
        </div>

        <Reveal as="section">
          <h2 className="mb-6 font-display text-3xl font-semibold text-foreground">What I&apos;ve Learned</h2>
          <ul className="space-y-4 text-lg text-muted">
            {LEARNED.map((l, i) => (
              <Reveal as="li" key={l} delay={i * 0.07} className="flex gap-4">
                <span className="flex-shrink-0 text-signal">✦</span>
                <span>{l}</span>
              </Reveal>
            ))}
          </ul>
        </Reveal>

        <div className="divider-ornate" aria-hidden>
          <span>✦</span>
        </div>

        <Reveal as="section">
          <h2 className="mb-4 font-display text-3xl font-semibold text-foreground">My Approach</h2>
          <p className="mb-6 text-lg text-muted">
            I approach spiritual practice with both reverence for ancient traditions and openness to modern understanding. I see no contradiction between science and spirituality—both seek to understand the nature of existence.
          </p>
          <p className="text-lg text-muted">
            Whether you&apos;re seeking clarity through divination, preparing a space with energy cleansing, or exploring spiritual philosophy, my role is simple: to help you walk your own path with intention, wisdom, and authenticity.
          </p>
        </Reveal>

        <Reveal as="section">
          <div className="arcane-card static flex items-start gap-4 p-8">
            <Heart className="mt-1 flex-shrink-0 text-signal" size={24} />
            <div>
              <h3 className="mb-2 font-display text-2xl font-semibold text-foreground">Let&apos;s Connect</h3>
              <p className="text-muted">
                Whether you&apos;re curious about divination, seeking guidance, or interested in energy work, I&apos;d love to explore your path with you.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </article>
  );
}
