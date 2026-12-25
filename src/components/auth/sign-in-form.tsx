"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { flushSync } from "react-dom";

import { AuthField, AuthFormError } from "@/components/auth/auth-field";
import { useFieldValidation } from "@/components/auth/use-field-validation";
import {
  requestErrorMessage,
  validateCurrentPassword,
  validateEmail,
} from "@/components/auth/validation";
import { authClient } from "@/lib/auth-client";

const validators = { email: validateEmail, password: validateCurrentPassword };

// Posts through the auth client (/api/auth/sign-in/email), so Better Auth's rate limiter
// and origin check apply. `next` was already checked on the server (safeNext).
export function SignInForm({ next }: { next: string }) {
  const router = useRouter();
  const { field, validateAll } = useFieldValidation(validators);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setFormError(null);
    const values = validateAll(form);
    if (!values) return;

    setPending(true);
    const { error } = await authClient
      .signIn.email({ email: values.email.trim(), password: values.password })
      .catch(() => ({ error: { status: 0 } }));

    if (error) {
      // flushSync re-enables the fieldset now, so focus can go back (disabling it dropped focus).
      flushSync(() => {
        setPending(false);
        // One message for unknown email and wrong password: no hint about who has an account.
        setFormError(requestErrorMessage(error.status, "Incorrect email or password."));
      });
      (form.elements.namedItem("password") as HTMLInputElement).select();
      return;
    }

    // Stays pending while the account page loads.
    router.replace(next);
    router.refresh();
  }

  return (
    // method="post": if a submit lands before hydration, the password goes in a request
    // body, never in the URL. noValidate: the messages below replace the browser's bubbles.
    <form method="post" noValidate onSubmit={onSubmit} aria-busy={pending}>
      <fieldset disabled={pending} className="flex flex-col gap-6">
        <legend className="sr-only">Sign in with your email and password</legend>
        <AuthField
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          spellCheck={false}
          required
          {...field("email")}
        />
        <AuthField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          {...field("password")}
        />
        <AuthFormError message={formError} />
        <button type="submit" className="btn btn-primary btn-block">
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </fieldset>
      <p className="mt-6 text-center text-caption text-muted">
        New to Atelier?{" "}
        <Link href="/sign-up" className="link-underline text-ink">
          Create an account
        </Link>
      </p>
    </form>
  );
}
