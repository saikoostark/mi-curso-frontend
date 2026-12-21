"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";
import { PasswordInput } from "@/components/form-field";
import { Field, btn, cardCls } from "@/lib/ui";

export default function PasswordPage() {
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    passwordConfirm: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) {
        return prev;
      }
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const nextErrors: FieldErrors = {};
    if (!form.currentPassword) {
      nextErrors.currentPassword = "Enter your current password.";
    }
    if (!form.newPassword) {
      nextErrors.newPassword = "Enter a new password.";
    }
    if (!form.passwordConfirm) {
      nextErrors.passwordConfirm = "Confirm your new password.";
    } else if (form.newPassword !== form.passwordConfirm) {
      nextErrors.passwordConfirm = "New passwords do not match.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const data = await api.changePassword(form);
      toast.success(data.message);
      setForm({ currentPassword: "", newPassword: "", passwordConfirm: "" });
    } catch (err) {
      setErrors(reportApiError(err, "Change failed."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        Change password
      </h1>
      <form onSubmit={submit} noValidate className={`${cardCls} mt-8 space-y-4 p-8`}>
        <Field label="Current password" error={errors.currentPassword}>
          <PasswordInput
            id="currentPassword"
            error={errors.currentPassword}
            value={form.currentPassword}
            onChange={(e) => set("currentPassword")(e.target.value)}
            required
            autoComplete="current-password"
          />
        </Field>
        <Field label="New password" error={errors.newPassword}>
          <PasswordInput
            id="newPassword"
            error={errors.newPassword}
            value={form.newPassword}
            onChange={(e) => set("newPassword")(e.target.value)}
            required
            autoComplete="new-password"
          />
        </Field>
        <Field label="Confirm new password" error={errors.passwordConfirm}>
          <PasswordInput
            id="passwordConfirm"
            error={errors.passwordConfirm}
            value={form.passwordConfirm}
            onChange={(e) => set("passwordConfirm")(e.target.value)}
            required
            autoComplete="new-password"
          />
        </Field>
        <button className={btn("primary", "w-full")} disabled={busy}>
          {busy ? "Updating…" : "Update password"}
        </button>
      </form>
    </div>
  );
}
