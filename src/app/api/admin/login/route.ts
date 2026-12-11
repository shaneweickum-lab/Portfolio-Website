import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createAdminSession } from "@/lib/admin-auth";
import { rateLimit } from "@/lib/rate-limit";

// Real hash so a wrong email costs the same as a wrong password.
const DUMMY_HASH = bcrypt.hashSync("timing-equalizer", 10);

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "admin-login", 5, 15 * 60_000);
  if (limited) return limited;

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  // Stored base64-encoded: Next.js expands "$" in env files, which corrupts raw bcrypt hashes.
  const adminHashB64 = process.env.ADMIN_PASSWORD_HASH_B64;
  const adminHash = adminHashB64 ? Buffer.from(adminHashB64, "base64").toString("utf8") : null;
  if (!adminEmail || !adminHash) {
    return NextResponse.json({ error: "Admin login is not configured." }, { status: 503 });
  }

  try {
    const { email, password } = await request.json();
    if (typeof email !== "string" || typeof password !== "string") {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const emailOk = email.trim().toLowerCase() === adminEmail;
    const passwordOk = await bcrypt.compare(password, emailOk ? adminHash : DUMMY_HASH);
    if (!emailOk || !passwordOk) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    await createAdminSession(adminEmail);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
