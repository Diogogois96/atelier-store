"use client";

import { useState, type ChangeEvent, type FocusEvent } from "react";

import type { Validator } from "@/components/auth/validation";

type Errors<F extends string> = Partial<Record<F, string>>;

/**
 * Per-field validation for an uncontrolled form:
 * - on blur, a field is checked once something is typed (tabbing past an empty field is fine);
 * - while typing, a field already showing an error is re-checked, so the error clears as it's fixed;
 * - on submit, every field is checked and the first invalid one gets focus.
 */
export function useFieldValidation<F extends string>(validators: Record<F, Validator>) {
  const [errors, setErrors] = useState<Errors<F>>({});
  const names = Object.keys(validators) as F[];

  function setError(name: F, message: string | null) {
    setErrors((current) => ({ ...current, [name]: message ?? undefined }));
  }

  function field(name: F) {
    return {
      name,
      error: errors[name] ?? null,
      onBlur: (event: FocusEvent<HTMLInputElement>) => {
        if (event.currentTarget.value || errors[name]) {
          setError(name, validators[name](event.currentTarget.value));
        }
      },
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        if (errors[name]) setError(name, validators[name](event.currentTarget.value));
      },
    };
  }

  /** Checks every field; returns the values, or null after focusing the first invalid field. */
  function validateAll(form: HTMLFormElement): Record<F, string> | null {
    const values = {} as Record<F, string>;
    const next: Errors<F> = {};
    let firstInvalid: HTMLInputElement | null = null;

    for (const name of names) {
      const input = form.elements.namedItem(name) as HTMLInputElement | null;
      const value = input?.value ?? "";
      values[name] = value;
      const message = validators[name](value);
      if (message) {
        next[name] = message;
        firstInvalid ??= input;
      }
    }

    setErrors(next);
    if (firstInvalid) {
      firstInvalid.focus();
      return null;
    }
    return values;
  }

  return { field, validateAll, setError };
}
