'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface ClientInfo {
  id: string;
  name: string;
  email: string;
  timezone: string;
}

interface JournalSettings {
  id: string;
  retention_days: number | null;
  is_encrypted: boolean;
  password_protected: boolean;
}

export default function SettingsPage() {
  const [client, setClient] = useState<ClientInfo | null>(null);
  const [journalSettings, setJournalSettings] = useState<JournalSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [retentionDays, setRetentionDays] = useState<number | null>(365);

  useEffect(() => {
    async function loadSettings() {
      try {
        const response = await fetch('/api/auth/me');
        if (!response.ok) throw new Error('Not authenticated');
        const data = await response.json();
        setClient(data.client);

        // TODO: Fetch journal settings from API
        setJournalSettings({
          id: 'temp',
          retention_days: 365,
          is_encrypted: false,
          password_protected: false,
        });
        setRetentionDays(365);
      } catch (err) {
        console.error('Failed to load settings:', err);
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  const handleUpdateRetention = async () => {
    setUpdating(true);
    setSuccessMessage('');

    try {
      const response = await fetch('/api/client/journal/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          retention_days: retentionDays,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update settings');
      }

      setSuccessMessage('Journal settings updated successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      console.error('Update error:', err);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gold mx-auto mb-4"></div>
          <p className="text-obsidian">Loading settings...</p>
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
        Failed to load settings. Please log in again.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-12">
        <h1 className="text-4xl font-serif text-obsidian mb-2">Settings</h1>
        <p className="text-forest-green">Manage your account and preferences</p>
      </div>

      {successMessage && (
        <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
          {successMessage}
        </div>
      )}

      {/* Account Information */}
      <div className="bg-white rounded-lg shadow-md border border-forest-green/10 p-8 mb-8">
        <h2 className="text-2xl font-serif text-obsidian mb-6">Account Information</h2>
        <div className="space-y-6">
          <div>
            <label className="text-sm font-medium text-forest-green block mb-1">Name</label>
            <p className="text-lg text-obsidian font-semibold">{client.name}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-forest-green block mb-1">Email</label>
            <p className="text-lg text-obsidian font-semibold">{client.email}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-forest-green block mb-1">Timezone</label>
            <p className="text-lg text-obsidian font-semibold">{client.timezone}</p>
          </div>
          <div className="pt-4 border-t border-forest-green/10">
            <button className="text-gold hover:text-gold/80 font-medium">
              Edit Account Information →
            </button>
          </div>
        </div>
      </div>

      {/* Journal Settings */}
      <div className="bg-white rounded-lg shadow-md border border-forest-green/10 p-8 mb-8">
        <h2 className="text-2xl font-serif text-obsidian mb-6">Journal Settings</h2>
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-forest-green mb-3">
              Journal Retention
            </label>
            <p className="text-sm text-forest-green mb-4">
              How long should your journal entries be automatically retained?
            </p>
            <select
              value={retentionDays ?? 'forever'}
              onChange={(e) =>
                setRetentionDays(e.target.value === 'forever' ? null : parseInt(e.target.value))
              }
              className="w-full px-4 py-2 border border-forest-green/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold mb-4"
            >
              <option value={30}>30 days</option>
              <option value={90}>90 days</option>
              <option value={180}>6 months</option>
              <option value={365}>1 year (default)</option>
              <option value={'forever'}>Forever (never auto-delete)</option>
            </select>
            <p className="text-xs text-forest-green">
              You can manually delete entries at any time. This setting only controls automatic deletion.
            </p>
          </div>

          <div>
            <button
              onClick={handleUpdateRetention}
              disabled={updating}
              className="px-6 py-2 bg-gold text-obsidian rounded-lg hover:bg-gold/90 disabled:opacity-50 font-semibold transition-colors"
            >
              {updating ? 'Updating...' : 'Save Journal Settings'}
            </button>
          </div>
        </div>
      </div>

      {/* Privacy & Security */}
      <div className="bg-white rounded-lg shadow-md border border-forest-green/10 p-8 mb-8">
        <h2 className="text-2xl font-serif text-obsidian mb-6">Privacy & Security</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-parchment rounded">
            <div>
              <p className="font-medium text-obsidian">Change Password</p>
              <p className="text-sm text-forest-green">Update your login password</p>
            </div>
            <button className="text-gold hover:text-gold/80 font-medium">Change →</button>
          </div>
          <div className="flex items-center justify-between p-4 bg-parchment rounded">
            <div>
              <p className="font-medium text-obsidian">Export Journal</p>
              <p className="text-sm text-forest-green">Download all your journal entries as PDF</p>
            </div>
            <button className="text-gold hover:text-gold/80 font-medium">Export →</button>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-red-50 rounded-lg border border-red-200 p-8">
        <h2 className="text-2xl font-serif text-red-900 mb-4">Danger Zone</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-white rounded border border-red-200">
            <div>
              <p className="font-medium text-obsidian">Delete Account</p>
              <p className="text-sm text-red-700">
                Permanently delete your account and all associated data
              </p>
            </div>
            <button className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 font-medium transition-colors">
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
