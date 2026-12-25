"use server";

// Server Action for the newsletter form. Using an action (not onSubmit) makes React
// render the form as method="POST", so even a submission before hydration or without
// JavaScript sends the email in the request body, never in the URL (address bar,
// history, server logs, Referer).

export type NewsletterState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; message: string; email: string };

// Deliberately loose: real validation is the confirmation email a provider will send.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function subscribeToNewsletter(
  _prev: NewsletterState,
  formData: FormData,
): Promise<NewsletterState> {
  const email = String(formData.get("email") ?? "").trim();

  if (email.length > 254 || !EMAIL.test(email)) {
    return { status: "error", message: "Please enter a valid email address.", email };
  }

  // Not stored or sent anywhere yet: wire a newsletter provider in here. Don't log the
  // address; it is personal data.
  return { status: "success" };
}
