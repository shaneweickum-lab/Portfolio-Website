'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface JournalEntry {
  id: string;
  title: string | null;
  content: string;
  mood: string | null;
  created_at: string;
  tags: string[];
}

export default function JournalPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // TODO: Fetch journal entries from API
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gold mx-auto mb-4"></div>
          <p className="text-obsidian">Loading your journal...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif text-obsidian mb-2">Your Journal</h1>
          <p className="text-forest-green">Private reflections and spiritual insights</p>
        </div>
        <Link
          href="/client/journal/new"
          className="px-6 py-3 bg-gold text-obsidian rounded-lg hover:bg-gold/90 font-semibold transition-colors"
        >
          + New Entry
        </Link>
      </div>

      {entries.length === 0 ? (
        <div className="bg-parchment border border-gold/20 rounded-lg p-12 text-center">
          <p className="text-obsidian mb-4 text-lg">Your journal is empty</p>
          <p className="text-forest-green mb-6">
            Create your first entry to begin recording your spiritual journey.
          </p>
          <Link
            href="/client/journal/new"
            className="inline-block px-6 py-3 bg-gold text-obsidian rounded-lg hover:bg-gold/90 font-semibold transition-colors"
          >
            Create First Entry
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <Link
              key={entry.id}
              href={`/client/journal/${entry.id}`}
              className="block bg-white rounded-lg shadow-md border border-forest-green/10 p-6 hover:border-gold/50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-serif text-obsidian mb-2">
                    {entry.title || 'Untitled Entry'}
                  </h3>
                  <p className="text-forest-green text-sm line-clamp-2">{entry.content}</p>
                  {entry.tags.length > 0 && (
                    <div className="mt-3 flex gap-2">
                      {entry.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-1 bg-parchment text-obsidian text-xs rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-right ml-4">
                  {entry.mood && (
                    <div className="text-2xl mb-2">
                      {entry.mood === 'grateful' && '🙏'}
                      {entry.mood === 'peaceful' && '🧘'}
                      {entry.mood === 'energized' && '✨'}
                      {entry.mood === 'reflective' && '🌙'}
                      {entry.mood === 'anxious' && '😟'}
                      {entry.mood === 'joyful' && '✨'}
                    </div>
                  )}
                  <p className="text-xs text-forest-green">
                    {new Date(entry.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
