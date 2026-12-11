import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

interface AvailabilityRequest {
  service_id: string;
  date: string; // YYYY-MM-DD
  timezone: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: AvailabilityRequest = await request.json();

    if (!body.service_id || !body.date || !body.timezone) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const supabase = supabaseServer();

    // Get service duration
    const { data: service, error: serviceError } = await supabase
      .from("services")
      .select("duration_minutes")
      .eq("id", body.service_id)
      .single();

    if (serviceError || !service) {
      return NextResponse.json(
        { error: "Service not found" },
        { status: 404 }
      );
    }

    // Get booked appointments for this date
    const dateStart = new Date(`${body.date}T00:00:00`).toISOString();
    const dateEnd = new Date(`${body.date}T23:59:59`).toISOString();

    const { data: bookedAppointments, error: bookingError } = await supabase
      .from("appointments")
      .select("scheduled_at, duration_minutes")
      .eq("service_id", body.service_id)
      .gte("scheduled_at", dateStart)
      .lte("scheduled_at", dateEnd)
      .neq("status", "cancelled");

    if (bookingError) {
      console.error("Query error:", bookingError);
      return NextResponse.json(
        { error: "Failed to check availability" },
        { status: 500 }
      );
    }

    // Generate time slots (9 AM to 6 PM, hourly)
    const slots = [];
    for (let hour = 9; hour < 18; hour++) {
      const slotTime = new Date(`${body.date}T${String(hour).padStart(2, "0")}:00:00`);
      const slotEnd = new Date(slotTime.getTime() + service.duration_minutes * 60000);

      // Check if this slot conflicts with any booking
      const isBooked = bookedAppointments.some(({ scheduled_at, duration_minutes }: { scheduled_at: string; duration_minutes: number }) => {
        const appointmentStart = new Date(scheduled_at);
        const appointmentEnd = new Date(appointmentStart.getTime() + duration_minutes * 60000);

        // Check for overlap
        return slotTime < appointmentEnd && slotEnd > appointmentStart;
      });

      if (!isBooked) {
        slots.push({
          time: slotTime.toISOString(),
          display: slotTime.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            timeZone: body.timezone,
          }),
        });
      }
    }

    return NextResponse.json({ slots }, { status: 200 });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
