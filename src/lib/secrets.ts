import crypto from "crypto";

const devSecrets = new Map<string, string>();

/** Returns a required secret. Never falls back to a guessable value:
 *  production throws if it is missing; dev gets a random per-process secret. */
export function requireSecret(name: string): string {
  const value = process.env[name];
  if (value && value.length >= 16) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error(`Missing or too-short secret: ${name} (min 16 chars)`);
  }
  let dev = devSecrets.get(name);
  if (!dev) {
    dev = crypto.randomBytes(32).toString("hex");
    devSecrets.set(name, dev);
    console.warn(`[secrets] ${name} not set; using a random dev secret (sessions reset on restart).`);
  }
  return dev;
}
