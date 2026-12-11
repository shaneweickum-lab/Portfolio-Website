'use client';

import Link from 'next/link';

export default function GrimoirePage() {
  return (
    <div className="min-h-screen bg-parchment">
      {/* Hero Section */}
      <section className="bg-obsidian text-parchment py-20">
        <div className="container mx-auto px-4 text-center">
          <div className="mb-6 text-6xl">📖</div>
          <h1 className="text-5xl font-serif mb-4">The Grimoire</h1>
          <p className="text-gold text-xl max-w-2xl mx-auto">
            A sacred archive of spiritual wisdom, divination systems, and esoteric knowledge
          </p>
        </div>
      </section>

      {/* Libraries Grid */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-serif text-obsidian mb-12 text-center">Explore Our Collections</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Tarot */}
            <Link href="/grimoire/tarot" className="group">
              <div className="bg-white rounded-lg shadow-md border border-forest-green/10 p-8 hover:border-gold/50 transition-all h-full">
                <div className="text-5xl mb-4">🔮</div>
                <h3 className="text-2xl font-serif text-obsidian mb-3">Tarot Library</h3>
                <p className="text-forest-green mb-6">
                  All 78 cards with detailed interpretations, symbolism, and meanings for upright and reversed positions.
                </p>
                <div className="text-sm text-gold font-semibold group-hover:translate-x-2 transition-transform">
                  Explore All 78 Cards →
                </div>
              </div>
            </Link>

            {/* Runes */}
            <Link href="/grimoire/runes" className="group">
              <div className="bg-white rounded-lg shadow-md border border-forest-green/10 p-8 hover:border-gold/50 transition-all h-full">
                <div className="text-5xl mb-4">ᚱ</div>
                <h3 className="text-2xl font-serif text-obsidian mb-3">Elder Futhark Runes</h3>
                <p className="text-forest-green mb-6">
                  The 24 ancient runes with their meanings, phonetic values, and divinatory interpretations.
                </p>
                <div className="text-sm text-gold font-semibold group-hover:translate-x-2 transition-transform">
                  Explore All 24 Runes →
                </div>
              </div>
            </Link>

            {/* I Ching */}
            <Link href="/grimoire/iching" className="group">
              <div className="bg-white rounded-lg shadow-md border border-forest-green/10 p-8 hover:border-gold/50 transition-all h-full">
                <div className="text-5xl mb-4">☯️</div>
                <h3 className="text-2xl font-serif text-obsidian mb-3">I Ching Oracle</h3>
                <p className="text-forest-green mb-6">
                  All 64 hexagrams with their meanings, interpretations, and philosophical guidance.
                </p>
                <div className="text-sm text-gold font-semibold group-hover:translate-x-2 transition-transform">
                  Explore All 64 Hexagrams →
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Published Entries */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-serif text-obsidian mb-12 text-center">Wisdom & Teachings</h2>
          <p className="text-center text-forest-green mb-8 max-w-2xl mx-auto">
            Explore published articles, interpretations, and spiritual teachings
          </p>
          <div className="text-center">
            <Link
              href="/grimoire/entries"
              className="inline-block px-8 py-3 bg-gold text-obsidian rounded-lg hover:bg-gold/90 font-semibold transition-colors"
            >
              Read Grimoire Entries
            </Link>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-3xl font-serif text-obsidian mb-6">About This Grimoire</h2>
          <div className="space-y-4 text-forest-green leading-relaxed">
            <p>
              The Grimoire is a living collection of spiritual knowledge and divination systems, 
              compiled to serve seekers on their path of self-discovery and spiritual growth.
            </p>
            <p>
              Each system—Tarot, Runes, and I Ching—offers unique perspectives on life's questions 
              and challenges. These ancient tools have guided humanity for centuries, and their wisdom 
              remains relevant and powerful today.
            </p>
            <p>
              Use these resources to deepen your understanding, support your personal readings, 
              and integrate their teachings into your spiritual practice.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
