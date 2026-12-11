'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function NewJournalEntryPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    mood: 'reflective',
    tags: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const tags = formData.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);

      const response = await fetch('/api/client/journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title || null,
          content: formData.content,
          mood: formData.mood,
          tags,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        setError(data.error || 'Failed to save entry');
        return;
      }

      router.push('/client/journal');
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error('Journal error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <Link href="/client/journal" className="text-gold hover:text-gold/80 mb-4 inline-block">
          ← Back to Journal
        </Link>
        <h1 className="text-4xl font-serif text-obsidian mb-2">New Entry</h1>
        <p className="text-forest-green">Record your thoughts and reflections</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md border border-forest-green/10 p-8">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-obsidian mb-2">
              Title (optional)
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Give your entry a title..."
              className="w-full px-4 py-2 border border-forest-green/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-obsidian mb-2">
              How are you feeling?
            </label>
            <select
              name="mood"
              value={formData.mood}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-forest-green/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold"
            >
              <option value="grateful">🙏 Grateful</option>
              <option value="peaceful">🧘 Peaceful</option>
              <option value="energized">✨ Energized</option>
              <option value="reflective">🌙 Reflective</option>
              <option value="anxious">😟 Anxious</option>
              <option value="joyful">✨ Joyful</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-obsidian mb-2">
              Your Reflections *
            </label>
            <textarea
              name="content"
              value={formData.content}
              onChange={handleChange}
              required
              placeholder="Write your thoughts, insights, and reflections here..."
              rows={12}
              className="w-full px-4 py-3 border border-forest-green/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-obsidian mb-2">
              Tags (comma-separated, optional)
            </label>
            <input
              type="text"
              name="tags"
              value={formData.tags}
              onChange={handleChange}
              placeholder="e.g., gratitude, healing, transformation"
              className="w-full px-4 py-2 border border-forest-green/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold"
            />
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-gold text-obsidian rounded-lg hover:bg-gold/90 disabled:opacity-50 font-semibold transition-colors"
            >
              {loading ? 'Saving...' : 'Save Entry'}
            </button>
            <Link
              href="/client/journal"
              className="px-6 py-3 border border-forest-green/30 text-obsidian rounded-lg hover:bg-parchment transition-colors font-semibold"
            >
              Cancel
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}
