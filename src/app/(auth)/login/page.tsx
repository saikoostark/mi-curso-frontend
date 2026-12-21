"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ApiError } from "@/lib/api";
import { apiFieldErrors } from "@/lib/form-errors";
import { useSession } from "@/lib/auth/session";
import { loginSchema, type LoginValues } from "@/lib/auth/schemas";
import { FormAlert, FormField, PasswordField } from "@/components/form-field";
import { btn, cardCls, inputCls } from "@/lib/ui";

/**
 * Where to land after signing in: the `next` the visitor was redirected from,
 * but only when it is a local path (never an absolute URL, so this cannot be
 * used as an open redirect).
 */
function nextPath(): string {
  if (typeof window === "undefined") return "/";
  const raw = new URLSearchParams(window.location.search).get("next");
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

export default function LoginPage() {
  const { login } = useSession();
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    defaultValues: { identifier: "", password: "" },
  });

  async function submit(values: LoginValues) {
    setFormError(null);
    try {
      await login(values.identifier.trim(), values.password);
      router.replace(nextPath());
    } catch (err) {
      const fields = apiFieldErrors(err, { email: "identifier" });
      let inline = false;
      for (const field of ["identifier", "password"] as const) {
        if (fields[field]) {
          setError(field, { message: fields[field] });
          inline = true;
        }
      }
      if (!inline) {
        setFormError(
          err instanceof ApiError
            ? err.message
            : "Something went wrong. Try again.",
        );
      }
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
      <form
        onSubmit={handleSubmit(submit)}
        noValidate
        className="mt-6 space-y-4"
      >
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <FormField id="identifier" label="Email or username" error={errors.identifier?.message}>
          <input
            id="identifier"
            {...register("identifier")}
            className={`${inputCls} aria-invalid:border-red-500/70`}
            autoComplete="username"
            aria-invalid={errors.identifier ? true : undefined}
            aria-describedby={
              errors.identifier ? "identifier-error" : undefined
            }
          />
        </FormField>
        <PasswordField
          id="password"
          label="Password"
          error={errors.password?.message}
          field={register("password")}
          autoComplete="current-password"
        />
        <button
          className={btn("primary", "w-full")}
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? "Signing in…" : "Sign in"}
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
