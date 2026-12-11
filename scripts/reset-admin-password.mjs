// Emergency admin access: creates the admin account or resets its password directly in the database.
// Use if you are ever locked out. Run from the project root:
//   set -a; . ./.env.local; set +a; node scripts/reset-admin-password.mjs you@example.com 'a new password'
import bcrypt from "bcryptjs";
import { createClient } from "@supabase/supabase-js";

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.error("Usage: node scripts/reset-admin-password.mjs <email> <new password (12-72 chars)>");
  process.exit(1);
}
if (password.length < 12 || password.length > 72) {
  console.error("Password must be 12-72 characters.");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { error } = await supabase.from("admin_users").upsert(
  {
    email: email.trim().toLowerCase(),
    password_hash: await bcrypt.hash(password, 12),
    password_changed_at: new Date().toISOString(), // signs out every existing session
  },
  { onConflict: "email" }
);
if (error) {
  console.error("Failed:", error.message);
  process.exit(1);
}
console.log(`Admin password set for ${email.trim().toLowerCase()}. All existing admin sessions are now signed out.`);
