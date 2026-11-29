"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { useSession } from "@/lib/auth/session";
import { Field, btn, cardCls, inputCls } from "@/lib/ui";

export default function RegisterPage() {
  const { login } = useSession();
  const router = useRouter();
  const [form, setForm] = useState({
    email: "",
    username: "",
    password: "",
    passwordConfirm: "",
  });
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (form.password !== form.passwordConfirm) {
      toast.error("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const { api } = await import("@/lib/api");
      await api.register(form);
      toast.success("Account created — check your inbox to verify your email.");
      try {
        await login(form.email, form.password);
        router.replace("/");
      } catch {
        router.replace("/login");
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Registration failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${cardCls} p-8`}>
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
        Create your account
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        One account to learn, publish and pay — no gatekeeper.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="Email">
          <input
            className={inputCls}
            type="email"
            value={form.email}
            onChange={(e) => set("email")(e.target.value)}
            required
            autoComplete="email"
          />
        </Field>
        <Field label="Username">
          <input
            className={inputCls}
            value={form.username}
            onChange={(e) => set("username")(e.target.value)}
            required
            minLength={3}
            autoComplete="username"
          />
        </Field>
        <Field label="Password">
          <input
            className={inputCls}
            type="password"
            value={form.password}
            onChange={(e) => set("password")(e.target.value)}
            required
            autoComplete="new-password"
          />
        </Field>
        <Field label="Confirm password">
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
          {busy ? "Creating…" : "Create account"}
        </button>
      </form>
      <p className="mt-6 text-sm text-[var(--muted)]">
        Already registered?{" "}
        <Link href="/login" className="font-bold text-[var(--accent)]">
          Sign in
        </Link>
      </p>
    </div>
  );
}
