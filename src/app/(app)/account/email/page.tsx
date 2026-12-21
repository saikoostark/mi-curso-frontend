"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";
import type { PendingEmailChange } from "@/lib/types";
import { useSession } from "@/lib/auth/session";
import { PasswordInput } from "@/components/form-field";
import { Field, btn, cardCls, inputCls } from "@/lib/ui";

export default function EmailPage() {
  const { user } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<PendingEmailChange | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.getPendingEmail();
        if (!cancelled) {
          setPending(data);
        }
      } catch {
        /* no pending change is the normal case */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function requestChange(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await api.changeEmail({ email, password });
      toast.success(data.message);
      setEmail("");
      setPassword("");
      const fresh = await api.getPendingEmail().catch(() => null);
      setPending(fresh);
    } catch (err) {
      setErrors(reportApiError(err, "Request failed."));
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    try {
      const data = await api.cancelEmailChange();
      toast.success(data.message);
      setPending(null);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Cancel failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        Email address
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Current:{" "}
        <span className="font-bold text-[var(--text)]">{user?.email}</span>
      </p>

      {pending ? (
        <div className={`${cardCls} mt-6 border-[var(--accent)]/50 p-6`}>
          <p className="text-sm">
            Change to{" "}
            <span className="font-bold text-[var(--accent)]">
              {pending.newEmail}
            </span>{" "}
            is awaiting confirmation — we emailed a link to the new address.
          </p>
          <button
            className={btn("secondary", "mt-4")}
            disabled={busy}
            onClick={() => void cancel()}
          >
            Cancel change
          </button>
        </div>
      ) : (
        <form onSubmit={requestChange} noValidate className={`${cardCls} mt-8 space-y-4 p-8`}>
          <Field label="New email" error={errors.email}>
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
          <Field label="Your password, to confirm" error={errors.password}>
            <PasswordInput
              id="password"
              error={errors.password}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors((prev) => ({ ...prev, password: "" }));
              }}
              required
              autoComplete="current-password"
            />
          </Field>
          <button className={btn("primary", "w-full")} disabled={busy}>
            {busy ? "Sending…" : "Request email change"}
          </button>
        </form>
      )}
    </div>
  );
}
