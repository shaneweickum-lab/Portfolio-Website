import { Metadata } from "next";
import { Calendar } from "lucide-react";
import { BookingForm } from "@/components/booking-form";

export const metadata: Metadata = {
  title: "Book a Session | ShaneWeickum.com",
  description: "Schedule a divination reading, energy cleansing, or spiritual guidance session.",
};

export default function AppointmentsPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-6 py-20 md:py-32">
        <div className="mb-16">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent-signal/30 bg-accent-signal/5 px-4 py-2">
            <Calendar size={16} className="text-accent-signal" />
            <span className="text-sm text-accent-signal">Schedule Your Session</span>
          </div>
          <h1 className="mb-6 font-display text-5xl font-bold text-foreground">
            Book an Appointment
          </h1>
          <p className="text-xl text-muted max-w-2xl">
            Choose a service, select your preferred date and time, and proceed to payment via Cash App.
          </p>
        </div>

        <BookingForm />

        <div className="mt-20 pt-20 border-t border-border space-y-12">
          <div>
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              How It Works
            </h3>
            <div className="space-y-4 text-muted">
              <div className="flex gap-4">
                <div className="flex-shrink-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-signal/10 text-accent-signal font-bold">
                    1
                  </div>
                </div>
                <div>
                  <p className="font-medium text-foreground mb-1">Select a Service</p>
                  <p>Choose from divination, energy cleansing, or our signature combined experiences.</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-signal/10 text-accent-signal font-bold">
                    2
                  </div>
                </div>
                <div>
                  <p className="font-medium text-foreground mb-1">Choose Date & Time</p>
                  <p>Browse available slots and select a time that works for you in your timezone.</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-signal/10 text-accent-signal font-bold">
                    3
                  </div>
                </div>
                <div>
                  <p className="font-medium text-foreground mb-1">Enter Your Information</p>
                  <p>Provide your name, email, and any notes relevant to your session.</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-signal/10 text-accent-signal font-bold">
                    4
                  </div>
                </div>
                <div>
                  <p className="font-medium text-foreground mb-1">Pay via Cash App</p>
                  <p>Receive a confirmation email with a QR code to send payment directly.</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-signal/10 text-accent-signal font-bold">
                    5
                  </div>
                </div>
                <div>
                  <p className="font-medium text-foreground mb-1">Session Confirmed</p>
                  <p>Once payment is verified, you&apos;ll receive a final confirmation with session details.</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              Preparation
            </h3>
            <p className="text-muted mb-4">
              To get the most from your session, please come with:
            </p>
            <ul className="space-y-3 text-muted">
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">✦</span>
                <span>An open mind and genuine curiosity</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">✦</span>
                <span>A specific question or area of reflection (optional but helpful)</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">✦</span>
                <span>Willingness to explore symbolism and metaphor</span>
              </li>
              <li className="flex gap-3">
                <span className="text-accent-signal flex-shrink-0">✦</span>
                <span>Trust in your own intuition and wisdom</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              Cancellation & Rescheduling
            </h3>
            <p className="text-muted">
              You can reschedule up to 24 hours before your appointment. For cancellations, please email Shane directly with at least 24 hours notice for a full refund.
            </p>
          </div>

          <div>
            <h3 className="font-display text-2xl font-bold text-foreground mb-4">
              Questions?
            </h3>
            <p className="text-muted">
              If you have any questions about booking or would prefer to discuss your session needs before confirming, feel free to email Shane directly.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
