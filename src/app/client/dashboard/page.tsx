'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface ClientInfo {
  id: string;
  name: string;
  email: string;
  timezone: string;
}

interface DashboardStats {
  upcomingAppointments: number;
  completedReadings: number;
  journalEntries: number;
}

export default function ClientDashboard() {
  const [client, setClient] = useState<ClientInfo | null>(null);
  const [stats, setStats] = useState<DashboardStats>({
    upcomingAppointments: 0,
    completedReadings: 0,
    journalEntries: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const response = await fetch('/api/auth/me');
        if (!response.ok) {
          throw new Error('Not authenticated');
        }
        const data = await response.json();
        setClient(data.client);

        // TODO: Fetch actual stats
        setStats({
          upcomingAppointments: 0,
          completedReadings: 0,
          journalEntries: 0,
        });
      } catch (err) {
        console.error('Failed to load dashboard:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gold mx-auto mb-4"></div>
          <p className="text-obsidian">Loading your sanctuary...</p>
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
        Failed to load dashboard. Please log in again.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-12">
        <h1 className="text-5xl font-serif text-obsidian mb-2">Welcome, {client.name}</h1>
        <p className="text-forest-green text-lg">Your Spiritual Sanctuary</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="bg-white rounded-lg shadow-md border border-forest-green/10 p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-forest-green mb-1">Upcoming Appointments</p>
              <p className="text-4xl font-serif text-gold">{stats.upcomingAppointments}</p>
            </div>
            <div className="text-3xl">📅</div>
          </div>
          <Link
            href="/client/appointments"
            className="text-sm text-gold hover:text-gold/80 mt-4 inline-block"
          >
            View All →
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-md border border-forest-green/10 p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-forest-green mb-1">Completed Readings</p>
              <p className="text-4xl font-serif text-gold">{stats.completedReadings}</p>
            </div>
            <div className="text-3xl">🔮</div>
          </div>
          <Link
            href="/client/readings"
            className="text-sm text-gold hover:text-gold/80 mt-4 inline-block"
          >
            View All →
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-md border border-forest-green/10 p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-forest-green mb-1">Journal Entries</p>
              <p className="text-4xl font-serif text-gold">{stats.journalEntries}</p>
            </div>
            <div className="text-3xl">📖</div>
          </div>
          <Link
            href="/client/journal"
            className="text-sm text-gold hover:text-gold/80 mt-4 inline-block"
          >
            View All →
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mb-12">
        <h2 className="text-2xl font-serif text-obsidian mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            href="/appointments"
            className="bg-obsidian text-parchment hover:bg-obsidian/90 rounded-lg p-4 text-center font-semibold transition-colors"
          >
            📅 Book a New Session
          </Link>
          <Link
            href="/client/journal/new"
            className="bg-forest-green text-parchment hover:bg-forest-green/90 rounded-lg p-4 text-center font-semibold transition-colors"
          >
            ✍️ Write in Journal
          </Link>
        </div>
      </div>

      {/* Account Info */}
      <div className="bg-parchment rounded-lg border border-gold/30 p-6">
        <h2 className="text-xl font-serif text-obsidian mb-4">Account Information</h2>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-forest-green font-medium">Name:</span>
            <span className="text-obsidian">{client.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-forest-green font-medium">Email:</span>
            <span className="text-obsidian">{client.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-forest-green font-medium">Timezone:</span>
            <span className="text-obsidian">{client.timezone}</span>
          </div>
          <div className="pt-3 border-t border-gold/30">
            <Link
              href="/client/settings"
              className="text-gold hover:text-gold/80 font-medium text-sm"
            >
              Manage Settings →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
