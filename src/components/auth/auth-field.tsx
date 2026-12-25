"use client";

import { useState, type InputHTMLAttributes } from "react";

type AuthFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "name"> & {
  name: string;
  label: string;
  hint?: string;
  error?: string | null;
};

// Labelled underline field for the account forms. The hint stays visible; the error sits
// under it and is announced through aria-describedby. Password fields get a Show/Hide toggle.
export function AuthField({ label, hint, error, id, name, type, ...input }: AuthFieldProps) {
  const [revealed, setRevealed] = useState(false);
  const fieldId = id ?? `auth-${name}`;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const isPassword = type === "password";

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={fieldId} className="text-micro text-muted uppercase">
        {label}
      </label>
      <div className="relative">
        <input
          id={fieldId}
          name={name}
          type={isPassword && revealed ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
          className={`field disabled:text-muted ${isPassword ? "pr-16" : ""}`}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-controls={fieldId}
            aria-pressed={revealed}
            aria-label={revealed ? "Hide password" : "Show password"}
            disabled={input.disabled}
            className="text-ui absolute inset-y-0 right-0 px-1 text-muted hover:text-ink disabled:opacity-40"
          >
            {revealed ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {hint && (
        <p id={hintId} className="text-micro text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Form-level error (not tied to one field), announced when it appears. */
export function AuthFormError({ message }: { message: string | null }) {
  return (
    // Always mounted so screen readers pick up the message; `empty:hidden` drops the gap.
    <div role="alert" className="empty:hidden">
      {message && <p className="border-l-2 border-danger pl-3 text-caption text-danger">{message}</p>}
    </div>
  );
}
