"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";
import { Field, btn, cardCls, inputCls } from "@/lib/ui";

export function RecoverAccountForm({ token }: { token: string | null }) {
  const [email, setEmail] = useState("");
  const [requested, setRequested] = useState(false);
  const [approved, setApproved] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  async function requestRecovery(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim()) {
      setErrors({ email: "Enter the email of the deleted account." });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await api.recoverAccount(email);
      setRequested(true);
    } catch (err) {
      setErrors(reportApiError(err, "Could not process request."));
    } finally {
      setBusy(false);
    }
  }

  async function approve() {
    if (!token) {
      return;
    }
    setBusy(true);
    try {
      const data = await api.approveRecovery(token);
      toast.success(data.message);
      setApproved(true);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Recovery link is invalid.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${cardCls} p-8`}>
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
        Recover a deleted account
      </h1>

      {token ? (
        approved ? (
          <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
            Your account is restored. Sign in with your usual credentials —
            everything is back where you left it.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-[var(--muted)]">
              You were invited to restore your deleted account. Confirm below
              — this revives your profile, wallet and enrollments.
            </p>
            <button className={btn("primary", "w-full")} disabled={busy} onClick={approve}>
              {busy ? "Restoring…" : "Restore my account"}
            </button>
          </div>
        )
      ) : requested ? (
        <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
          If a deleted account matches that email, a recovery link has been
          sent. Check your inbox — the link expires shortly and can be used
          once.
        </p>
      ) : (
        <form onSubmit={requestRecovery} noValidate className="mt-6 space-y-4">
          <p className="text-sm leading-relaxed text-[var(--muted)]">
            Deleted your account? You can bring it back yourself — enter the
            email it was registered with.
          </p>
          <Field label="Email of the deleted account" error={errors.email}>
            <input
              className={inputCls}
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors((prev) => ({ ...prev, email: "" }));
              }}
              required
            />
          </Field>
          <button className={btn("primary", "w-full")} disabled={busy}>
            {busy ? "Sending…" : "Email me a recovery link"}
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
