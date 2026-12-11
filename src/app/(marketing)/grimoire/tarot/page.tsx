'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface TarotCard {
  id: string;
  arcana: string;
  suit: string | null;
  number: number;
  name: string;
  keywords: string[];
  meaning_upright: string;
  meaning_reversed: string | null;
  description: string | null;
}

export default function TarotLibraryPage() {
  const [cards, setCards] = useState<TarotCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'major' | 'minor'>('all');

  useEffect(() => {
    async function fetchCards() {
      try {
        const response = await fetch('/api/grimoire/tarot');
        if (!response.ok) throw new Error('Failed to fetch');
        const data = await response.json();
        setCards(data);
      } catch (err) {
        console.error('Fetch error:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchCards();
  }, []);

  const filtered = cards.filter(card =>
    filter === 'all' ? true : card.arcana === filter
  );

  return (
    <div className="min-h-screen bg-parchment">
      {/* Header */}
      <section className="bg-obsidian text-parchment py-16">
        <div className="container mx-auto px-4">
          <Link href="/grimoire" className="text-gold hover:text-gold/80 mb-4 inline-block">
            ← Back to Grimoire
          </Link>
          <div className="text-5xl mb-4">🔮</div>
          <h1 className="text-5xl font-serif mb-4">Tarot Library</h1>
          <p className="text-gold text-lg">
            Explore all 78 cards with their meanings, symbolism, and interpretations
          </p>
        </div>
      </section>

      {/* Filter */}
      <section className="bg-white border-b border-forest-green/10 py-6">
        <div className="container mx-auto px-4">
          <div className="flex gap-4">
            {(['all', 'major', 'minor'] as const).map(type => (
              <button
                key={type}
                onClick={() => setFilter(type)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === type
                    ? 'bg-gold text-obsidian'
                    : 'bg-parchment text-obsidian hover:bg-parchment/80'
                }`}
              >
                {type === 'all' ? 'All Cards' : type === 'major' ? 'Major Arcana' : 'Minor Arcana'}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Cards Grid */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          {loading ? (
            <div className="text-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gold mx-auto mb-4"></div>
              <p className="text-obsidian">Loading cards...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map(card => (
                <div
                  key={card.id}
                  className="bg-white rounded-lg shadow-md border border-forest-green/10 p-6 hover:border-gold/50 transition-all"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="text-xs font-medium text-forest-green uppercase">
                        {card.arcana === 'major' ? 'Major Arcana' : `${card.suit} (${card.arcana})`}
                      </p>
                      <h3 className="text-2xl font-serif text-obsidian">
                        {card.number}. {card.name}
                      </h3>
                    </div>
                  </div>

                  {card.keywords && card.keywords.length > 0 && (
                    <div className="mb-4 flex flex-wrap gap-2">
                      {card.keywords.slice(0, 3).map(keyword => (
                        <span
                          key={keyword}
                          className="px-2 py-1 bg-parchment text-obsidian text-xs rounded"
                        >
                          {keyword}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="font-medium text-forest-green">Upright</p>
                      <p className="text-obsidian">{card.meaning_upright}</p>
                    </div>
                    {card.meaning_reversed && (
                      <div>
                        <p className="font-medium text-forest-green">Reversed</p>
                        <p className="text-obsidian">{card.meaning_reversed}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
