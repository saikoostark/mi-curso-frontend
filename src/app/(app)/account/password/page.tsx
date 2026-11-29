"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import { Field, btn, cardCls, inputCls } from "@/lib/ui";

export default function PasswordPage() {
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    passwordConfirm: "",
  });
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (form.newPassword !== form.passwordConfirm) {
      toast.error("New passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const data = await api.changePassword(form);
      toast.success(data.message);
      setForm({ currentPassword: "", newPassword: "", passwordConfirm: "" });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Change failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        Change password
      </h1>
      <form onSubmit={submit} className={`${cardCls} mt-8 space-y-4 p-8`}>
        <Field label="Current password">
          <input
            className={inputCls}
            type="password"
            value={form.currentPassword}
            onChange={(e) => set("currentPassword")(e.target.value)}
            required
            autoComplete="current-password"
          />
        </Field>
        <Field label="New password">
          <input
            className={inputCls}
            type="password"
            value={form.newPassword}
            onChange={(e) => set("newPassword")(e.target.value)}
            required
            autoComplete="new-password"
          />
        </Field>
        <Field label="Confirm new password">
          <input
            className={inputCls}
            type="password"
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
