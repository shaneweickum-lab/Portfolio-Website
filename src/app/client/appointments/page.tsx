'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Appointment {
  id: string;
  scheduled_at: string;
  status: string;
  amount_usd: number;
  duration_minutes: number;
  timezone: string;
  service?: {
    name: string;
  };
}

export default function ClientAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAppointments() {
      try {
        // This will be populated once we add the client appointments API
        setAppointments([]);
      } catch (err) {
        setError('Failed to load appointments');
      } finally {
        setLoading(false);
      }
    }

    fetchAppointments();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gold mx-auto mb-4"></div>
          <p className="text-obsidian">Loading appointments...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-serif text-obsidian mb-2">Your Appointments</h1>
        <p className="text-forest-green">Manage your sessions with Shane</p>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {appointments.length === 0 ? (
        <div className="bg-parchment border border-gold/20 rounded-lg p-12 text-center">
          <p className="text-obsidian mb-4 text-lg">You don't have any appointments yet</p>
          <Link
            href="/appointments"
            className="inline-block px-6 py-3 bg-gold text-obsidian rounded-lg hover:bg-gold/90 font-semibold transition-colors"
          >
            Book Your First Session
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appointment) => (
            <div
              key={appointment.id}
              className="bg-white rounded-lg shadow-md border border-forest-green/10 p-6 hover:border-gold/50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xl font-serif text-obsidian mb-2">
                    {appointment.service?.name}
                  </h3>
                  <div className="space-y-1 text-sm text-forest-green">
                    <p>
                      📅{' '}
                      {new Date(appointment.scheduled_at).toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                    <p>
                      ⏰{' '}
                      {new Date(appointment.scheduled_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      ({appointment.timezone})
                    </p>
                    <p>⏱️ {appointment.duration_minutes} minutes</p>
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-medium mb-3 ${
                      appointment.status === 'pending_payment'
                        ? 'bg-yellow-100 text-yellow-800'
                        : appointment.status === 'confirmed'
                          ? 'bg-green-100 text-green-800'
                          : appointment.status === 'completed'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {appointment.status.replace('_', ' ')}
                  </span>
                  <p className="text-gold font-semibold">${appointment.amount_usd.toFixed(2)}</p>
                </div>
              </div>
              <div className="mt-4 flex gap-3">
                <button className="text-sm text-gold hover:text-gold/80 font-medium">
                  View Details
                </button>
                <button className="text-sm text-gold hover:text-gold/80 font-medium">
                  Reschedule
                </button>
                <button className="text-sm text-red-600 hover:text-red-700 font-medium">
                  Cancel
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
