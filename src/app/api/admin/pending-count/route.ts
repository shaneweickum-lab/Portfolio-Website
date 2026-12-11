import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { pendingCount } from "@/lib/push";

/** Booking requests + course purchases awaiting payment: drives the app-icon badge. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return NextResponse.json({ count: await pendingCount() });
}
