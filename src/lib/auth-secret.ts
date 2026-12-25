// Strict validation for the Better Auth secret.
//
// The secret signs HS256 tokens (e.g. email verification), session cookies and OAuth
// state, and encrypts stored OAuth tokens. Anyone who can guess it can forge those.
// better-auth (1.7.x) only *warns* about short or low-entropy secrets and accepts them,
// so the app refuses them itself and fails closed at startup.
//
// No check can prove a string is random: these rules reject missing, default,
// placeholder, short and visibly low-entropy values. Always generate the secret:
//   openssl rand -base64 32

const MIN_LENGTH = 32;
/** Rough entropy floor from the character distribution. It underestimates short strings: a
 * random 24-byte secret (32 base64 chars, ~192 real bits) can score under 128 by chance. */
const MIN_ESTIMATED_BITS = 112;
/** Average bits per character; random base64 is ~4.5+, hex ~3.7+, repeated text far lower. */
const MIN_BITS_PER_CHAR = 3;

/** better-auth's built-in fallback, public in its source code. */
const KNOWN_DEFAULT = "better-auth-secret-12345678901234567890";
const PLACEHOLDER =
  /change[-_ ]?me|your[-_ ]?(auth[-_ ]?)?secret|placeholder|example|replace[-_ ]?(me|this)|secret[-_ ]?here|^x+$|^(.)\1+$/i;

/** Length of a run that random secrets practically never repeat (odds < 1e-6 for 64 hex chars). */
const REPEAT_RUN = 8;

/** True if some run of REPEAT_RUN characters appears twice: sequences, repeated words. */
function hasRepeatedRun(value: string) {
  const seen = new Set<string>();
  for (let i = 0; i + REPEAT_RUN <= value.length; i++) {
    const run = value.slice(i, i + REPEAT_RUN);
    if (seen.has(run)) return true;
    seen.add(run);
  }
  return false;
}

/** Shannon entropy of the string, in bits per character. */
function bitsPerChar(value: string) {
  const counts = new Map<string, number>();
  for (const char of value) counts.set(char, (counts.get(char) ?? 0) + 1);
  let bits = 0;
  for (const count of counts.values()) {
    const p = count / value.length;
    bits -= p * Math.log2(p);
  }
  return bits;
}

/** Returns the reason the secret is unacceptable, or null if it passes. */
export function authSecretProblem(value: string | undefined): string | null {
  const secret = value?.trim();
  if (!secret) return "is not set";
  if (secret === KNOWN_DEFAULT) return "is better-auth's public default value";
  if (PLACEHOLDER.test(secret)) return "looks like a placeholder";
  if (secret.length < MIN_LENGTH) return `is shorter than ${MIN_LENGTH} characters`;

  const perChar = bitsPerChar(secret);
  if (
    perChar < MIN_BITS_PER_CHAR ||
    perChar * secret.length < MIN_ESTIMATED_BITS ||
    hasRepeatedRun(secret)
  ) {
    return "has too little entropy (repeated or predictable characters)";
  }
  return null;
}

const FIX = "Generate one with `openssl rand -base64 32` and set it in .env.local or your host's secrets.";

/**
 * Returns a validated secret, or throws. Also validates every entry of BETTER_AUTH_SECRETS
 * (key rotation), because better-auth prefers that variable over `secret` when it is set.
 */
export function requireAuthSecret(env: NodeJS.ProcessEnv = process.env): string {
  const rotated = env.BETTER_AUTH_SECRETS?.trim();
  if (rotated) {
    rotated.split(",").forEach((entry, index) => {
      const value = entry.slice(entry.indexOf(":") + 1);
      const problem = authSecretProblem(value);
      if (problem) {
        throw new Error(`BETTER_AUTH_SECRETS entry ${index + 1} ${problem}. ${FIX}`);
      }
    });
  }

  const secret = env.BETTER_AUTH_SECRET;
  const problem = authSecretProblem(secret);
  if (problem) throw new Error(`BETTER_AUTH_SECRET ${problem}. ${FIX}`);
  return secret!.trim();
}
