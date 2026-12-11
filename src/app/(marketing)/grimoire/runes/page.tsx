'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Rune {
  id: string;
  name: string;
  letter: string;
  transliteration: string;
  meaning: string;
  description: string | null;
  keywords: string[];
  sound: string | null;
}

export default function RunesLibraryPage() {
  const [runes, setRunes] = useState<Rune[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRunes() {
      try {
        const response = await fetch('/api/grimoire/runes');
        if (!response.ok) throw new Error('Failed to fetch');
        const data = await response.json();
        setRunes(data);
      } catch (err) {
        console.error('Fetch error:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchRunes();
  }, []);

  return (
    <div className="min-h-screen bg-parchment">
      <section className="bg-obsidian text-parchment py-16">
        <div className="container mx-auto px-4">
          <Link href="/grimoire" className="text-gold hover:text-gold/80 mb-4 inline-block">
            ← Back to Grimoire
          </Link>
          <div className="text-5xl mb-4">ᚱ</div>
          <h1 className="text-5xl font-serif mb-4">Elder Futhark Runes</h1>
          <p className="text-gold text-lg">
            24 ancient runes with meanings, phonetic values, and divinatory interpretations
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4">
          {loading ? (
            <div className="text-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gold mx-auto mb-4"></div>
              <p className="text-obsidian">Loading runes...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {runes.map(rune => (
                <div
                  key={rune.id}
                  className="bg-white rounded-lg shadow-md border border-forest-green/10 p-6 hover:border-gold/50 transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-4xl font-serif mb-2">{rune.letter}</p>
                      <h3 className="text-xl font-serif text-obsidian">{rune.name}</h3>
                      <p className="text-sm text-forest-green">{rune.transliteration}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="font-medium text-forest-green">Meaning</p>
                      <p className="text-obsidian">{rune.meaning}</p>
                    </div>
                    {rune.sound && (
                      <div>
                        <p className="font-medium text-forest-green">Sound</p>
                        <p className="text-obsidian font-semibold">{rune.sound}</p>
                      </div>
                    )}
                    {rune.keywords && rune.keywords.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {rune.keywords.slice(0, 2).map(keyword => (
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
