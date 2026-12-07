"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";
import { Field, btn, cardCls, inputCls } from "@/lib/ui";

export function ResetPasswordForm({ token }: { token: string | null }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!token) {
      toast.error("Missing reset token — open the link from your email.");
      return;
    }
    if (password !== confirm) {
      setErrors({ confirm: "Passwords do not match." });
      return;
    }
    setBusy(true);
    try {
      await api.resetPassword({
        token,
        newPassword: password,
        passwordConfirm: confirm,
      });
      toast.success("Password updated — sign in with your new password.");
      router.replace("/login");
    } catch (err) {
      setErrors(
        reportApiError(err, "Reset failed.", {
          newPassword: "password",
          passwordConfirm: "confirm",
        }),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${cardCls} p-8`}>
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
        Choose a new password
      </h1>
      {!token ? (
        <p className="mt-4 text-sm text-[var(--muted)]">
          No reset token in this link. Request a new one from the{" "}
          <Link
            href="/auth/forgot-password"
            className="font-bold text-[var(--accent)]"
          >
            forgot-password page
          </Link>
          .
        </p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="New password" error={errors.password}>
            <input
              className={inputCls}
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors((prev) => ({ ...prev, password: "" }));
              }}
              required
              autoComplete="new-password"
            />
          </Field>
          <Field label="Confirm new password" error={errors.confirm}>
            <input
              className={inputCls}
              type="password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                setErrors((prev) => ({ ...prev, confirm: "" }));
              }}
              required
              autoComplete="new-password"
            />
          </Field>
          <button className={btn("primary", "w-full")} disabled={busy}>
            {busy ? "Updating…" : "Update password"}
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
