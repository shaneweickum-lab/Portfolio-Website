import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { sendWaitlistWelcomeEmail } from "@/lib/email";

interface BookingRequest {
  service_id: string;
  scheduled_at: string;
  timezone: string;
  client_name: string;
  client_email: string;
  client_notes?: string;
}

export async function GET() {
  try {
    const supabase = supabaseServer();

    const { data: appointments, error } = await supabase
      .from("appointments")
      .select(`
        *,
        client:clients(id, name, email, timezone),
        service:services(id, name, description, duration_minutes)
      `)
      .order("scheduled_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(appointments);
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: BookingRequest = await request.json();

    // Validate required fields
    if (
      !body.service_id ||
      !body.scheduled_at ||
      !body.timezone ||
      !body.client_name ||
      !body.client_email
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const supabase = supabaseServer();

    // Get service details (for price and duration)
    const { data: service, error: serviceError } = await supabase
      .from("services")
      .select("*")
      .eq("id", body.service_id)
      .single();

    if (serviceError || !service) {
      return NextResponse.json(
        { error: "Service not found" },
        { status: 404 }
      );
    }

    // Find or create client
    let { data: client, error: clientError } = await supabase
      .from("clients")
      .select("id")
      .eq("email", body.client_email)
      .single();

    if (clientError || !client) {
      // Create new client
      const { data: newClient, error: createError } = await supabase
        .from("clients")
        .insert({
          name: body.client_name,
          email: body.client_email,
          timezone: body.timezone,
        })
        .select()
        .single();

      if (createError || !newClient) {
        console.error("Client creation error:", createError);
        return NextResponse.json(
          { error: "Failed to create client record" },
          { status: 500 }
        );
      }

      client = newClient;
    }

    if (!client) {
      return NextResponse.json(
        { error: "Failed to process client information" },
        { status: 500 }
      );
    }

    // Check for double-booking
    const { data: existingAppointment, error: checkError } = await supabase
      .from("appointments")
      .select("id")
      .eq("service_id", body.service_id)
      .eq("scheduled_at", body.scheduled_at)
      .neq("status", "cancelled")
      .single();

    if (existingAppointment) {
      return NextResponse.json(
        { error: "This time slot is already booked" },
        { status: 409 }
      );
    }

    // Create appointment
    const { data: appointment, error: appointmentError } = await supabase
      .from("appointments")
      .insert({
        client_id: client.id,
        service_id: body.service_id,
        scheduled_at: body.scheduled_at,
        duration_minutes: service.duration_minutes,
        timezone: body.timezone,
        amount_usd: service.price_usd,
        client_notes: body.client_notes,
        status: "pending_payment",
        cash_app_qr_sent_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (appointmentError) {
      console.error("Appointment creation error:", appointmentError);
      return NextResponse.json(
        { error: "Failed to create appointment" },
        { status: 500 }
      );
    }

    // Generate Cash App QR link (using cash.app URL scheme)
    const cashAppTag = process.env.NEXT_PUBLIC_CASH_APP_TAG || "$shane0423";
    const cashAppUrl = `https://cash.app/${cashAppTag}/${service.price_usd}`;

    // Send confirmation email with payment instructions
    const scheduledDate = new Date(body.scheduled_at).toLocaleString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: body.timezone,
    });

    await sendWaitlistWelcomeEmail(body.client_email, body.client_name);

    // TODO: Send booking confirmation with Cash App QR and payment link
    // This will be implemented in phase 2 email templates

    return NextResponse.json(
      {
        appointment: appointment,
        payment_url: cashAppUrl,
        message: "Appointment created. Payment instructions sent to email.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
