'use client';

import Link from 'next/link';

export default function AcademyPage() {
  return (
    <div className="min-h-screen bg-parchment">
      <section className="bg-obsidian text-parchment py-20">
        <div className="container mx-auto px-4 text-center">
          <div className="mb-6 text-6xl">🎓</div>
          <h1 className="text-5xl font-serif mb-4">DreamWell School</h1>
          <p className="text-gold text-xl max-w-2xl mx-auto">
            Learn the sacred arts of spiritual practice and divination
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4 text-center">
          <p className="text-forest-green text-lg mb-8">Coming Soon</p>
          <p className="text-obsidian mb-6">
            Comprehensive courses in Tarot, Energy Work, and Spiritual Philosophy
          </p>
          <Link
            href="/grimoire"
            className="inline-block px-8 py-3 bg-gold text-obsidian rounded-lg hover:bg-gold/90 font-semibold"
          >
            Explore Grimoire in the Meantime
          </Link>
        </div>
      </section>
    </div>
  );
}
