import { NextResponse } from "next/server";
import { stripeEnabled } from "@/lib/stripe";

/** Which payment options the booking page may show. */
export async function GET() {
  return NextResponse.json({ card: stripeEnabled(), cashApp: true }, { headers: { "Cache-Control": "no-store" } });
}
