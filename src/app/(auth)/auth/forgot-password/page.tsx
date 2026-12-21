"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";
import { Field, btn, cardCls, inputCls } from "@/lib/ui";

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!identifier.trim()) {
      setErrors({ identifier: "Enter your email or username." });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await api.forgotPassword(identifier);
      setSent(true);
    } catch (err) {
      setErrors(
        reportApiError(err, "Could not process request.", {
          email: "identifier",
        }),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${cardCls} p-8`}>
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
        Reset your password
      </h1>
      {sent ? (
        <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
          If an account matches that identifier, a reset link is on its way.
          Check your inbox — the link expires in 60 minutes.
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          <Field label="Email or username" error={errors.identifier}>
            <input
              className={inputCls}
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                setErrors((prev) => ({ ...prev, identifier: "" }));
              }}
              required
            />
          </Field>
          <button className={btn("primary", "w-full")} disabled={busy}>
            {busy ? "Sending…" : "Email me a reset link"}
          </button>
        </form>
      )}
      <p className="mt-6 text-sm text-[var(--muted)]">
        <Link href="/login" className="font-bold text-[var(--accent)]">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
