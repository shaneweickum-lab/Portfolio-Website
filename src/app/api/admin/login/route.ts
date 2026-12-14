import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createAdminSession, findAdminByEmail } from "@/lib/admin-auth";
import { rateLimit } from "@/lib/rate-limit";

// Real hash so a wrong email costs the same as a wrong password.
const DUMMY_HASH = bcrypt.hashSync("timing-equalizer", 12);

export async function POST(request: NextRequest) {
  const limited = await rateLimit(request, "admin-login", 5, 15 * 60_000);
  if (limited) return limited;

  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { email, password } = body;
  if (typeof email !== "string" || typeof password !== "string" || password.length > 200) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }

  try {
    const admin = await findAdminByEmail(email);
    const passwordOk = await bcrypt.compare(password, admin ? admin.password_hash : DUMMY_HASH);
    if (!admin || !passwordOk) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    await createAdminSession(admin);
    return NextResponse.json({ ok: true });
  } catch (error) {
    // Server-side problem (e.g. a missing ADMIN_JWT_SECRET or database setting), not a bad request.
    console.error("Admin login failed on the server:", error);
    return NextResponse.json(
      { error: "Sign-in is unavailable because the server isn't fully configured. Please check the deployment settings." },
      { status: 500 }
    );
  }
}
