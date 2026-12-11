'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Hexagram {
  id: string;
  number: number;
  name: string;
  trigram_above: string | null;
  trigram_below: string | null;
  meaning: string | null;
  description: string | null;
  keywords: string[];
  judgement: string | null;
}

export default function IChinPage() {
  const [hexagrams, setHexagrams] = useState<Hexagram[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHexagrams() {
      try {
        const response = await fetch('/api/grimoire/iching');
        if (!response.ok) throw new Error('Failed to fetch');
        const data = await response.json();
        setHexagrams(data);
      } catch (err) {
        console.error('Fetch error:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchHexagrams();
  }, []);

  return (
    <div className="min-h-screen bg-parchment">
      <section className="bg-obsidian text-parchment py-16">
        <div className="container mx-auto px-4">
          <Link href="/grimoire" className="text-gold hover:text-gold/80 mb-4 inline-block">
            ← Back to Grimoire
          </Link>
          <div className="text-5xl mb-4">☯️</div>
          <h1 className="text-5xl font-serif mb-4">I Ching Oracle</h1>
          <p className="text-gold text-lg">
            All 64 hexagrams with meanings, interpretations, and philosophical guidance
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4">
          {loading ? (
            <div className="text-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gold mx-auto mb-4"></div>
              <p className="text-obsidian">Loading hexagrams...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {hexagrams.map(hex => (
                <div
                  key={hex.id}
                  className="bg-white rounded-lg shadow-md border border-forest-green/10 p-6 hover:border-gold/50 transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-sm font-medium text-forest-green">Hexagram {hex.number}</p>
                      <h3 className="text-2xl font-serif text-obsidian">{hex.name}</h3>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {hex.meaning && (
                      <div>
                        <p className="font-medium text-forest-green">Meaning</p>
                        <p className="text-obsidian">{hex.meaning}</p>
                      </div>
                    )}
                    {hex.judgement && (
                      <div>
                        <p className="font-medium text-forest-green">Judgement</p>
                        <p className="text-obsidian italic">{hex.judgement}</p>
                      </div>
                    )}
                    {hex.keywords && hex.keywords.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {hex.keywords.slice(0, 3).map(keyword => (
                          <span
                            key={keyword}
                            className="px-2 py-1 bg-parchment text-obsidian text-xs rounded"
                          >
                            {keyword}
                          </span>
                        ))}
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
