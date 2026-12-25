"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { flushSync } from "react-dom";

import { AuthField, AuthFormError } from "@/components/auth/auth-field";
import { useFieldValidation } from "@/components/auth/use-field-validation";
import {
  NAME_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  requestErrorMessage,
  validateEmail,
  validateName,
  validateNewPassword,
} from "@/components/auth/validation";
import { authClient } from "@/lib/auth-client";

const validators = { name: validateName, email: validateEmail, password: validateNewPassword };

// Posts through the auth client (/api/auth/sign-up/email) for the rate limiter. With
// autoSignIn off, sign-up never starts a session and answers the same for new and known
// emails, so both go on to sign in.
export function SignUpForm() {
  const router = useRouter();
  const { field, validateAll, setError } = useFieldValidation(validators);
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
      .signUp.email({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      })
      .catch(() => ({ error: { status: 0, code: undefined } }));

    if (error) {
      // Field-level answers only for rules the form already states; anything else stays
      // generic so it never reveals whether an email has an account.
      const fieldError =
        error.code === "PASSWORD_TOO_SHORT" || error.code === "PASSWORD_TOO_LONG"
          ? (["password", `Use ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`] as const)
          : error.code === "INVALID_EMAIL"
            ? (["email", "Enter an email address like name@example.com."] as const)
            : null;

      // flushSync re-enables the fieldset now, so focus can go back (disabling it dropped
      // focus): to the field at fault, or to the button that was pressed.
      flushSync(() => {
        setPending(false);
        if (fieldError) setError(fieldError[0], fieldError[1]);
        else {
          setFormError(
            requestErrorMessage(
              error.status,
              "We couldn't create your account. Check your details and try again.",
            ),
          );
        }
      });
      const target = fieldError
        ? (form.elements.namedItem(fieldError[0]) as HTMLInputElement)
        : form.querySelector<HTMLButtonElement>('[type="submit"]');
      target?.focus();
      return;
    }

    // Stays pending while the sign-in page loads.
    router.push("/sign-in?registered=1");
  }

  return (
    <form method="post" noValidate onSubmit={onSubmit} aria-busy={pending}>
      <fieldset disabled={pending} className="flex flex-col gap-6">
        <legend className="sr-only">Create an account with your name, email and a password</legend>
        <AuthField
          label="Name"
          autoComplete="name"
          maxLength={NAME_MAX}
          required
          {...field("name")}
        />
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
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          required
          hint={`At least ${PASSWORD_MIN} characters. A short phrase is easy to remember.`}
          {...field("password")}
        />
        <AuthFormError message={formError} />
        <button type="submit" className="btn btn-primary btn-block">
          {pending ? "Creating account…" : "Create account"}
        </button>
      </fieldset>
      <p className="mt-6 text-center text-caption text-muted">
        Already have an account?{" "}
        <Link href="/sign-in" className="link-underline text-ink">
          Sign in
        </Link>
      </p>
    </form>
  );
}
