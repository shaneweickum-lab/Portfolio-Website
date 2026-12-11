import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createAdminSession, findAdminByEmail } from "@/lib/admin-auth";
import { rateLimit } from "@/lib/rate-limit";

// Real hash so a wrong email costs the same as a wrong password.
const DUMMY_HASH = bcrypt.hashSync("timing-equalizer", 12);

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "admin-login", 5, 15 * 60_000);
  if (limited) return limited;

  try {
    const { email, password } = await request.json();
    if (typeof email !== "string" || typeof password !== "string" || password.length > 200) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const admin = await findAdminByEmail(email);
    const passwordOk = await bcrypt.compare(password, admin ? admin.password_hash : DUMMY_HASH);
    if (!admin || !passwordOk) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    await createAdminSession(admin);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
