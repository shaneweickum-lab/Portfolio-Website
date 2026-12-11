'use client';

import Link from 'next/link';

export default function ReadingsPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-serif text-obsidian mb-2">Your Readings</h1>
        <p className="text-forest-green">Archive of past readings and interpretations</p>
      </div>

      <div className="bg-parchment border border-gold/20 rounded-lg p-12 text-center">
        <p className="text-obsidian mb-4 text-lg">No readings yet</p>
        <p className="text-forest-green mb-6">
          After your first appointment with Shane, your reading summaries will appear here.
        </p>
        <Link
          href="/appointments"
          className="inline-block px-6 py-3 bg-gold text-obsidian rounded-lg hover:bg-gold/90 font-semibold transition-colors"
        >
          Book Your First Reading
        </Link>
      </div>
    </div>
  );
}
