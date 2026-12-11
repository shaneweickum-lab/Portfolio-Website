import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Appointment ID required" },
        { status: 400 }
      );
    }

    const supabase = supabaseServer();

    const { data: appointment, error } = await supabase
      .from("appointments")
      .select(`
        id,
        status,
        scheduled_at,
        duration_minutes,
        timezone,
        amount_usd,
        payment_received_at,
        reading_summary,
        client_notes,
        created_at,
        updated_at,
        client:clients(id, name, email, timezone),
        service:services(id, name, description)
      `)
      .eq("id", id)
      .single();

    if (error || !appointment) {
      return NextResponse.json(
        { error: "Appointment not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(appointment, { status: 200 });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const supabase = supabaseServer();

    // Build update object dynamically
    const updateData: any = {};

    if (body.status === "confirmed") {
      updateData.status = "confirmed";
      updateData.payment_received_at = new Date().toISOString();
    }

    if (body.reading_summary !== undefined) {
      updateData.reading_summary = body.reading_summary;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: "No fields to update" },
        { status: 400 }
      );
    }

    // Update appointment
    const { data: appointment, error } = await supabase
      .from("appointments")
      .update(updateData)
      .eq("id", id)
      .select(`
        id,
        status,
        scheduled_at,
        duration_minutes,
        timezone,
        amount_usd,
        payment_received_at,
        reading_summary,
        client_notes,
        created_at,
        updated_at,
        client:clients(id, name, email, timezone),
        service:services(id, name, description)
      `)
      .single();

    if (error) {
      console.error("Update error:", error);
      return NextResponse.json(
        { error: "Failed to update appointment" },
        { status: 500 }
      );
    }

    return NextResponse.json(appointment, { status: 200 });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
