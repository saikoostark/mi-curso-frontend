"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { ApiError, api } from "@/lib/api";
import { useSession } from "@/lib/auth/session";
import { Dialog } from "@/components/dialog";
import { Field, btn, cardCls, inputCls } from "@/lib/ui";

export default function ProfilePage() {
  const { user, refreshUser, logout } = useSession();
  const router = useRouter();
  const [form, setForm] = useState({
    firstName: user?.firstName ?? "",
    lastName: user?.lastName ?? "",
    phone: user?.phone ?? "",
    bio: user?.bio ?? "",
    avatarUrl: user?.avatarUrl ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");

  if (!user) {
    return null;
  }

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await api.updateProfile({
        firstName: form.firstName || null,
        lastName: form.lastName || null,
        phone: form.phone || null,
        bio: form.bio || null,
        avatarUrl: form.avatarUrl || null,
      });
      await refreshUser();
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await api.deleteAccount(deletePassword);
      toast.success("Account deleted. You can recover it any time by email.");
      await logout();
      router.replace("/auth/recover-account");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Delete failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        Profile
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Signed in as{" "}
        <span className="font-bold text-[var(--text)]">{user.email}</span>
        {user.emailVerified ? "" : " (email not verified yet)"}
      </p>

      <form onSubmit={save} className={`${cardCls} mt-8 space-y-4 p-8`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name">
            <input
              className={inputCls}
              value={form.firstName}
              onChange={(e) => set("firstName")(e.target.value)}
            />
          </Field>
          <Field label="Last name">
            <input
              className={inputCls}
              value={form.lastName}
              onChange={(e) => set("lastName")(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Phone">
          <input
            className={inputCls}
            value={form.phone}
            onChange={(e) => set("phone")(e.target.value)}
          />
        </Field>
        <Field label="Avatar URL">
          <input
            className={inputCls}
            value={form.avatarUrl}
            onChange={(e) => set("avatarUrl")(e.target.value)}
            placeholder="https://…"
          />
        </Field>
        <Field label="Bio">
          <textarea
            className={`${inputCls} min-h-28`}
            value={form.bio}
            onChange={(e) => set("bio")(e.target.value)}
          />
        </Field>
        <button className={btn("primary")} disabled={busy}>
          {busy ? "Saving…" : "Save changes"}
        </button>
      </form>

      <div className="mt-8 rounded-2xl border border-red-500/30 p-6">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-red-500">
          Danger zone
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Deleting hides your account and content. Self-service recovery by
          email is always available afterwards.
        </p>
        <button
          className={btn("danger", "mt-4")}
          onClick={() => setDeleteOpen(true)}
        >
          Delete my account
        </button>
      </div>

      <Dialog
        open={deleteOpen}
        title="Confirm account deletion"
        onClose={() => setDeleteOpen(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void confirmDelete();
          }}
          className="space-y-4"
        >
          <Field label="Your password, to confirm">
            <input
              className={inputCls}
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              required
            />
          </Field>
          <button className={btn("danger", "w-full")} disabled={busy}>
            {busy ? "Deleting…" : "Delete account"}
          </button>
        </form>
      </Dialog>
    </div>
  );
}
