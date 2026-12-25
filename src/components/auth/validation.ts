// Client-side checks for the account forms. They give quick, specific feedback; the
// server (Better Auth) still enforces every rule.

export type Validator = (value: string) => string | null;

// Keep in step with emailAndPassword in src/lib/auth.ts.
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;
export const NAME_MAX = 100;

// Deliberately loose: something@something.tld. Better Auth validates it properly.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateEmail: Validator = (value) => {
  const email = value.trim();
  if (!email) return "Enter your email address.";
  if (!EMAIL_PATTERN.test(email)) return "Enter an email address like name@example.com.";
  return null;
};

/** Sign-in: any non-empty password, so the length rules don't hint at anything. */
export const validateCurrentPassword: Validator = (value) =>
  value ? null : "Enter your password.";

export const validateNewPassword: Validator = (value) => {
  if (!value) return "Create a password.";
  if (value.length < PASSWORD_MIN) {
    return `Use at least ${PASSWORD_MIN} characters (${value.length} so far).`;
  }
  if (value.length > PASSWORD_MAX) return `Use ${PASSWORD_MAX} characters or fewer.`;
  return null;
};

export const validateName: Validator = (value) => {
  const name = value.trim();
  if (!name) return "Enter your name.";
  if (name.length > NAME_MAX) return `Use ${NAME_MAX} characters or fewer.`;
  return null;
};

/** Message for an auth client error that isn't about a specific field. */
export function requestErrorMessage(status: number | undefined, fallback: string) {
  if (status === 429) return "Too many attempts. Please wait a minute and try again.";
  if (!status) return "We couldn't reach Atelier. Check your connection and try again.";
  if (status >= 500) return "Something went wrong on our side. Please try again.";
  return fallback;
}
