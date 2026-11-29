"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { useSession } from "@/lib/auth/session";
import { Field, btn, inputCls } from "@/lib/ui";
import { cardCls } from "@/lib/ui";

export default function LoginPage() {
  const { login } = useSession();
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await login(identifier, password);
      router.replace("/");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Something went wrong.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${cardCls} p-8`}>
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
        Welcome back
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Sign in to keep learning where you left off.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="Email or username">
          <input
            className={inputCls}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            autoComplete="username"
          />
        </Field>
        <Field label="Password">
          <input
            className={inputCls}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </Field>
        <button className={btn("primary", "w-full")} disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <div className="mt-6 space-y-1.5 text-sm text-[var(--muted)]">
        <p>
          New here?{" "}
          <Link href="/register" className="font-bold text-[var(--accent)]">
            Create an account
          </Link>
        </p>
        <p>
          Forgot your password?{" "}
          <Link href="/auth/forgot-password" className="text-[var(--accent)]">
            Reset it
          </Link>{" "}
          · Deleted account?{" "}
          <Link href="/auth/recover-account" className="text-[var(--accent)]">
            Recover it
          </Link>
        </p>
      </div>
    </div>
  );
}
