// Usage: node scripts/hash-password.mjs "your new admin password"
// Prints the ADMIN_PASSWORD_HASH_B64 value to put in your environment variables
// (base64 so Next.js doesn't mangle the $ characters in a bcrypt hash).
import bcrypt from "bcryptjs";

const pw = process.argv[2];
if (!pw || pw.length < 12) {
  console.error('Usage: node scripts/hash-password.mjs "<password, 12+ characters>"');
  process.exit(1);
}
console.log(`ADMIN_PASSWORD_HASH_B64=${Buffer.from(bcrypt.hashSync(pw, 12)).toString("base64")}`);
