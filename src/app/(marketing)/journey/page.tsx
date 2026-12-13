import { Metadata } from "next";
import { Heart, Compass } from "lucide-react";
import { Reveal } from "@/components/magic/reveal";
import { PortraitFrame } from "@/components/magic/portrait-frame";

export const metadata: Metadata = {
  title: "My Journey",
  description: "How Shane Weickum came to spiritual practice, and the principles that guide the work.",
};

const LEARNED = [
  "The wisdom is already yours. A guide helps you reach it; a guide does not impose it.",
  "Spirituality is personal and evolving, and it belongs to no single tradition.",
  "Honesty matters as much as depth. Questions are welcome; dogma is not.",
  "Ritual has power when it matches your true intention.",
  "The deepest change comes not in dramatic moments but in steady, humble practice.",
];

export default function JourneyPage() {
  return (
    <article className="mx-auto max-w-3xl px-6 py-16 md:py-28">
      <header className="mb-14 grid items-center gap-10 sm:grid-cols-[1fr_12rem]">
          <div>
        <Reveal>
          <span className="eyebrow">
            <Compass size={14} /> About
          </span>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="mt-4 mb-6 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
            My <span className="text-gilded">Journey</span>
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="text-xl text-muted">
            How I came to this work, and what guides it.
          </p>
        </Reveal>
          </div>
          <Reveal delay={0.2} className="mx-auto w-48 sm:w-full"><PortraitFrame /></Reveal>
        </header>

      <div className="space-y-14">
        <Reveal as="section">
          <h2 className="mb-4 font-display text-3xl font-semibold text-foreground">A Path of Discovery</h2>
          <p className="mb-6 text-lg text-muted">
            My path into spiritual practice began not with revelation but with curiosity: a wish to understand the patterns that shape our lives, and the traditions that have guided people for thousands of years.
          </p>
          <p className="text-lg text-muted">
            After years of study and practice, I no longer see divination as fortune-telling. It is a mirror. The cards, runes and hexagrams are instruments of reflection that help us see ourselves, and the choices before us, more clearly.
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
            I bring reverence for the old traditions and an openness to modern understanding. I see no contradiction between science and spirituality; both are ways of asking what is true.
          </p>
          <p className="text-lg text-muted">
            Whether you come for a reading, a ceremony or a course of study, my role is the same: to help you walk your own path with intention and clarity.
          </p>
        </Reveal>

        <Reveal as="section">
          <div className="arcane-card static flex items-start gap-4 p-8">
            <Heart className="mt-1 flex-shrink-0 text-signal" size={24} />
            <div>
              <h3 className="mb-2 font-display text-2xl font-semibold text-foreground">Begin a conversation</h3>
              <p className="text-muted">
                If something here speaks to you, reserve a session or write to me. I would be glad to hear what you are looking for.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </article>
  );
}
